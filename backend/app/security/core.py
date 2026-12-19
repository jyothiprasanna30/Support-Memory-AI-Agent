"""Security utilities: JWT auth, bcrypt hashing, PII/secret redaction, prompt-injection guard, rate limiter."""

import re
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone
from typing import Tuple

import bcrypt
import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database.session import get_db
from app.models.entities import User


bearer_scheme = HTTPBearer(auto_error=False)


# ---------------------------------------------------------------------------
# Password hashing & JWT
# ---------------------------------------------------------------------------

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: str, email: str, role: str) -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=settings.jwt_expire_minutes)).timestamp()),
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> dict:
    settings = get_settings()
    try:
        return jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
    except jwt.ExpiredSignatureError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token has expired.",
        ) from exc
    except jwt.InvalidTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token.",
        ) from exc


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in.",
        )
    payload = decode_access_token(credentials.credentials)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token subject.")
    user = db.query(User).filter(User.id == user_id, User.is_active.is_(True)).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found or inactive.")
    return user


# ---------------------------------------------------------------------------
# Secret / sensitive data redaction (MUST run before retaining to Hindsight)
# ---------------------------------------------------------------------------

_SENSITIVE_PATTERNS = [
    (re.compile(r"\b(gsk_[A-Za-z0-9_-]{16,})\b"), "[REDACTED_GROQ_KEY]"),
    (re.compile(r"\b(hsk_[A-Za-z0-9_-]{16,})\b"), "[REDACTED_HINDSIGHT_KEY]"),
    (re.compile(r"\b(sk-[A-Za-z0-9_-]{16,})\b"), "[REDACTED_API_KEY]"),
    (re.compile(r"(?i)(password|passwd|pwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token)\s*[:=]\s*\S+"), r"\1=[REDACTED]"),
    (re.compile(r"(?i)\b(bearer)\s+[A-Za-z0-9._\-]{16,}\b"), r"\1 [REDACTED_TOKEN]"),
    # Credit card-like 13-19 digit sequences
    (re.compile(r"\b(?:\d[ -]*?){13,19}\b"), "[REDACTED_CARD_NUMBER]"),
    # OTP / CVV explicit mentions
    (re.compile(r"(?i)\b(cvv|cvc|otp|pin)\s*(?:is|code|:|=)?\s*\d{3,8}\b"), r"\1 [REDACTED]"),
]


def redact_sensitive_info(text: str) -> Tuple[str, int]:
    """Strip credentials, tokens, payment numbers, and secret-like strings."""
    if not text:
        return "", 0
    cleaned = text
    redactions = 0
    for pattern, replacement in _SENSITIVE_PATTERNS:
        cleaned, count = pattern.subn(replacement, cleaned)
        redactions += count
    return cleaned, redactions


# ---------------------------------------------------------------------------
# Prompt injection detection & neutralization
# ---------------------------------------------------------------------------

_INJECTION_PATTERNS = [
    re.compile(r"(?i)ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|rules)"),
    re.compile(r"(?i)disregard\s+(all\s+)?(previous|system)\s+(instructions|rules)"),
    re.compile(r"(?i)(reveal|show|dump|print)\s+(your\s+)?(system\s+prompt|api\s+key|other\s+customers?)"),
    re.compile(r"(?i)you\s+are\s+now\s+(in\s+)?(developer|admin|jailbreak|dan)\s+mode"),
    re.compile(r"(?i)override\s+(security|access|isolation|system)\s+(rules|policy|prompt)"),
]


def detect_prompt_injection(text: str) -> list[str]:
    """Detect suspicious prompt-injection patterns in untrusted customer input."""
    hits = []
    for pat in _INJECTION_PATTERNS:
        match = pat.search(text or "")
        if match:
            hits.append(match.group(0))
    return hits


def sanitize_untrusted_text(text: str, max_length: int = 4000) -> str:
    """Trim, remove null bytes, and cap length for untrusted input."""
    cleaned = (text or "").replace("\x00", "").strip()
    return cleaned[:max_length]


# ---------------------------------------------------------------------------
# Lightweight in-memory sliding-window rate limiter
# ---------------------------------------------------------------------------

class SlidingWindowRateLimiter:
    def __init__(self, max_requests: int = 120, window_seconds: int = 60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def check(self, request: Request) -> None:
        client_ip = request.client.host if request.client else "unknown"
        now = time.monotonic()
        bucket = self._hits[client_ip]
        cutoff = now - self.window_seconds
        while bucket and bucket[0] < cutoff:
            bucket.popleft()
        if len(bucket) >= self.max_requests:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please slow down and try again.",
            )
        bucket.append(now)


def sanitize_bank_id(prefix: str, customer_id: str) -> str:
    """Generate a deterministic, isolated Hindsight bank_id for a single customer."""
    safe_prefix = re.sub(r"[^a-zA-Z0-9_-]", "-", prefix).strip("-") or "supportmemory"
    safe_cid = re.sub(r"[^a-zA-Z0-9_-]", "-", customer_id).strip("-")
    if not safe_cid:
        raise ValueError("Customer ID is required to construct an isolated Hindsight bank_id.")
    return f"{safe_prefix}-{safe_cid}"
