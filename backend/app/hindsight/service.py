"""Official Hindsight SDK integration with strict per-customer bank isolation.

Uses `hindsight_client.Hindsight` async methods (`aretain`, `arecall`, `areflect`,
`adelete_bank`) inside a dedicated event-loop call that cleanly opens and closes
the underlying aiohttp session via `aclose()` on every operation. This avoids
cross-loop `aiohttp` timeout errors and unclosed-connector warnings.

IMPORTANT:
- Default mode is `live`. If credentials are missing or unreachable in `live` mode,
  this service reports `unconfigured` or `error` honestly and NEVER returns fake memories.
- An explicit `HINDSIGHT_MODE=mock` option exists strictly for isolated local UI/unit
  testing and is always flagged as `memory_mode="mock"` in API responses and the UI.
"""

from __future__ import annotations

import asyncio
import inspect
import logging
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from typing import Any

from app.config import get_settings
from app.security.core import redact_sensitive_info, sanitize_bank_id

logger = logging.getLogger(__name__)


def _utc_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _extract_attr(obj: Any, *names: str, default: Any = None) -> Any:
    for name in names:
        if isinstance(obj, dict) and name in obj:
            return obj[name]
        if hasattr(obj, name):
            val = getattr(obj, name)
            if val is not None:
                return val
    return default


def _build_filtered_kwargs(fn: Any, candidates: dict[str, Any]) -> dict[str, Any]:
    """Pass only kwargs supported by the installed hindsight-client SDK version."""
    try:
        sig = inspect.signature(fn)
        params = sig.parameters
        if any(p.kind == inspect.Parameter.VAR_KEYWORD for p in params.values()):
            return {k: v for k, v in candidates.items() if v is not None}
        return {k: v for k, v in candidates.items() if k in params and v is not None}
    except Exception:
        return {k: v for k, v in candidates.items() if k in ("bank_id", "content", "query") and v is not None}


class HindsightMemoryService:
    """Wrapper around Vectorize Hindsight SDK with isolation, redaction, and clean async lifecycle."""

    def __init__(self) -> None:
        self._mock_store: dict[str, list[dict[str, Any]]] = {}

    @property
    def mode(self) -> str:
        raw = (get_settings().hindsight_mode or "live").strip().lower()
        return "mock" if raw == "mock" else "live"

    def bank_id_for_customer(self, customer_id: str) -> str:
        return sanitize_bank_id(get_settings().hindsight_bank_prefix, customer_id)

    def _validate_live_config(self) -> tuple[str | None, str | None, str | None]:
        settings = get_settings()
        base_url = (settings.hindsight_api_url or "").strip()
        api_key = (settings.hindsight_api_key or "").strip()
        is_local = "localhost" in base_url or "127.0.0.1" in base_url
        if not base_url:
            return None, None, "HINDSIGHT_API_URL is not configured."
        if not api_key and not is_local:
            return None, None, "HINDSIGHT_API_KEY is not configured for Hindsight Cloud."
        return base_url, api_key or None, None

    def _execute_live(self, method_name: str, candidate_kwargs: dict[str, Any]) -> Any:
        """Open a fresh Hindsight client on a clean event loop, run with timeout, and always aclose()."""
        base_url, api_key, err = self._validate_live_config()
        if err or not base_url:
            raise RuntimeError(err or "Hindsight is not configured.")

        from hindsight_client import Hindsight

        timeout = max(5.0, float(get_settings().hindsight_timeout_seconds))

        async def _runner() -> Any:
            init_kwargs: dict[str, Any] = {"base_url": base_url, "timeout": timeout}
            if api_key:
                init_kwargs["api_key"] = api_key
            client = Hindsight(**init_kwargs)
            try:
                method = getattr(client, method_name, None)
                if not callable(method):
                    raise AttributeError(f"Hindsight client does not implement `{method_name}`.")
                kwargs = _build_filtered_kwargs(method, candidate_kwargs)
                return await asyncio.wait_for(method(**kwargs), timeout=timeout)
            finally:
                aclose = getattr(client, "aclose", None)
                if callable(aclose):
                    await aclose()

        # Run inside an isolated event loop whether called from sync CLI or inside an active loop
        try:
            asyncio.get_running_loop()
            in_running_loop = True
        except RuntimeError:
            in_running_loop = False

        if in_running_loop:
            with ThreadPoolExecutor(max_workers=1) as pool:
                return pool.submit(asyncio.run, _runner()).result(timeout=timeout + 5.0)
        return asyncio.run(_runner())

    def health_check(self) -> dict[str, Any]:
        settings = get_settings()
        if self.mode == "mock":
            return {
                "status": "mock",
                "mode": "mock",
                "api_url": settings.hindsight_api_url,
                "warning": "Mock mode is enabled for local testing only. NOT real Hindsight.",
            }

        base_url, _, err = self._validate_live_config()
        if err:
            return {
                "status": "unconfigured",
                "mode": "live",
                "api_url": settings.hindsight_api_url,
                "detail": err,
            }

        try:
            import hindsight_client  # noqa: F401
            return {
                "status": "configured",
                "mode": "live",
                "api_url": base_url,
                "sdk_loaded": True,
                "bank_prefix": settings.hindsight_bank_prefix,
            }
        except ImportError as exc:
            return {
                "status": "error",
                "mode": "live",
                "api_url": base_url,
                "detail": f"hindsight-client package not installed: {exc}",
            }

    def retain(
        self,
        *,
        customer_id: str,
        content: str,
        ticket_id: str | None = None,
        category: str = "general",
        outcome: str = "observed",
        source: str = "support_interaction",
        document_id: str | None = None,
        extra_metadata: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """Retain a sanitized, customer-isolated memory entry in Hindsight."""
        bank_id = self.bank_id_for_customer(customer_id)
        cleaned_content, redaction_count = redact_sensitive_info(content.strip())
        doc_id = document_id or f"sm-{ticket_id or 'general'}-{uuid.uuid4().hex[:10]}"
        timestamp = _utc_iso()

        metadata = {
            "customer_id": customer_id,
            "ticket_id": ticket_id or "none",
            "category": category,
            "outcome": outcome,
            "source": source,
            "recorded_at": timestamp,
            "redactions_applied": str(redaction_count),
        }
        if extra_metadata:
            for k, v in extra_metadata.items():
                metadata[str(k)] = str(v)

        tags = [f"customer:{customer_id}", f"category:{category}", f"outcome:{outcome}", f"source:{source}"]
        if ticket_id:
            tags.append(f"ticket:{ticket_id}")

        structured_content = (
            f"[CustomerID={customer_id}] [TicketID={ticket_id or 'N/A'}] "
            f"[Category={category}] [Outcome={outcome}] [Source={source}] [Date={timestamp}]\n"
            f"{cleaned_content}"
        )

        if self.mode == "mock":
            entry = {
                "document_id": doc_id,
                "bank_id": bank_id,
                "text": structured_content,
                "raw_text": cleaned_content,
                "memory_type": "mock_experience",
                "metadata": metadata,
                "tags": tags,
                "occurred_at": timestamp,
            }
            bank_items = self._mock_store.setdefault(bank_id, [])
            bank_items = [item for item in bank_items if item["document_id"] != doc_id]
            bank_items.append(entry)
            self._mock_store[bank_id] = bank_items
            return {
                "retained": True,
                "status": "mock_retained",
                "mode": "mock",
                "bank_id": bank_id,
                "document_id": doc_id,
                "redactions_applied": redaction_count,
                "content_preview": cleaned_content[:240],
            }

        _, _, err = self._validate_live_config()
        if err:
            return {
                "retained": False,
                "status": "unconfigured",
                "mode": "live",
                "bank_id": bank_id,
                "document_id": None,
                "redactions_applied": redaction_count,
                "error": err,
            }

        try:
            self._execute_live(
                "aretain",
                {
                    "bank_id": bank_id,
                    "content": structured_content,
                    "document_id": doc_id,
                    "tags": tags,
                    "metadata": metadata,
                },
            )
            return {
                "retained": True,
                "status": "retained",
                "mode": "live",
                "bank_id": bank_id,
                "document_id": doc_id,
                "redactions_applied": redaction_count,
                "content_preview": cleaned_content[:240],
            }
        except (TimeoutError, asyncio.TimeoutError):
            logger.warning("Hindsight retain timed out for bank=%s", bank_id)
            return {
                "retained": False,
                "status": "timeout",
                "mode": "live",
                "bank_id": bank_id,
                "document_id": None,
                "error": "Hindsight retain request timed out.",
            }
        except Exception as exc:
            logger.exception("Hindsight retain failed for bank=%s", bank_id)
            return {
                "retained": False,
                "status": "error",
                "mode": "live",
                "bank_id": bank_id,
                "document_id": None,
                "error": str(exc),
            }

    def recall(self, *, customer_id: str, query: str, max_results: int = 8) -> dict[str, Any]:
        """Recall relevant memories strictly from this customer's isolated Hindsight bank."""
        bank_id = self.bank_id_for_customer(customer_id)
        safe_query, _ = redact_sensitive_info(query.strip())

        if self.mode == "mock":
            items = self._mock_store.get(bank_id, [])
            query_terms = {t.lower() for t in safe_query.split() if len(t) > 2}
            scored: list[tuple[int, dict[str, Any]]] = []
            for item in items:
                haystack = item["text"].lower()
                overlap = sum(1 for term in query_terms if term in haystack)
                if overlap > 0 or not query_terms:
                    scored.append((overlap, item))
            scored.sort(key=lambda pair: (pair[0], pair[1]["occurred_at"]), reverse=True)
            chosen = [pair[1] for pair in scored[:max_results]] if scored else items[-max_results:]
            results = [
                {
                    "text": item["raw_text"],
                    "memory_type": item["memory_type"],
                    "relevance_reason": "Matched local mock store keywords (mock mode only — not real Hindsight).",
                    "metadata": item["metadata"],
                    "occurred_at": item["occurred_at"],
                }
                for item in chosen
            ]
            return {
                "status": "mock_ok",
                "mode": "mock",
                "bank_id": bank_id,
                "results": results,
            }

        _, _, err = self._validate_live_config()
        if err:
            return {
                "status": "unconfigured",
                "mode": "live",
                "bank_id": bank_id,
                "results": [],
                "error": err,
            }

        try:
            response = self._execute_live(
                "arecall",
                {
                    "bank_id": bank_id,
                    "query": safe_query,
                    "max_tokens": 2048,
                    "budget": "mid",
                },
            )
            raw_results = _extract_attr(response, "results", default=[]) or []
            if isinstance(response, list) and not raw_results:
                raw_results = response

            normalized: list[dict[str, Any]] = []
            for item in raw_results[:max_results]:
                text_val = _extract_attr(item, "text", "content", "fact", default=str(item))
                mtype = str(_extract_attr(item, "type", "memory_type", default="observation"))
                meta = _extract_attr(item, "metadata", default={}) or {}
                occurred = _extract_attr(item, "occurred_start", "occurred_at", "timestamp", default=None)
                if occurred is not None:
                    occurred = str(occurred)
                # Defense-in-depth customer isolation check
                if isinstance(meta, dict) and meta.get("customer_id") and meta.get("customer_id") != customer_id:
                    continue
                normalized.append(
                    {
                        "text": str(text_val),
                        "memory_type": mtype,
                        "relevance_reason": f"Retrieved via Hindsight multi-strategy recall from bank `{bank_id}`.",
                        "metadata": meta if isinstance(meta, dict) else {},
                        "occurred_at": occurred,
                    }
                )

            return {
                "status": "ok",
                "mode": "live",
                "bank_id": bank_id,
                "results": normalized,
            }
        except (TimeoutError, asyncio.TimeoutError):
            return {
                "status": "timeout",
                "mode": "live",
                "bank_id": bank_id,
                "results": [],
                "error": "Hindsight recall request timed out.",
            }
        except Exception as exc:
            logger.exception("Hindsight recall failed for bank=%s", bank_id)
            return {
                "status": "error",
                "mode": "live",
                "bank_id": bank_id,
                "results": [],
                "error": str(exc),
            }

    def reflect(self, *, customer_id: str, query: str) -> dict[str, Any]:
        """Synthesize reasoning over accumulated customer memories using Hindsight reflect."""
        bank_id = self.bank_id_for_customer(customer_id)
        safe_query, _ = redact_sensitive_info(query.strip())

        if self.mode == "mock":
            items = self._mock_store.get(bank_id, [])
            if not items:
                return {
                    "status": "mock_ok",
                    "mode": "mock",
                    "bank_id": bank_id,
                    "text": "No mock memories recorded for this customer yet.",
                }
            lines = [f"- [{i['occurred_at']}] {i['raw_text']}" for i in items[-12:]]
            return {
                "status": "mock_ok",
                "mode": "mock",
                "bank_id": bank_id,
                "text": "MOCK MODE SYNTHESIS (not real Hindsight reflect):\n" + "\n".join(lines),
            }

        _, _, err = self._validate_live_config()
        if err:
            return {
                "status": "unconfigured",
                "mode": "live",
                "bank_id": bank_id,
                "text": "",
                "error": err,
            }

        try:
            response = self._execute_live(
                "areflect",
                {
                    "bank_id": bank_id,
                    "query": safe_query,
                    "budget": "low",
                },
            )
            text_val = _extract_attr(response, "text", "response", "answer", default=str(response))
            return {
                "status": "ok",
                "mode": "live",
                "bank_id": bank_id,
                "text": str(text_val),
            }
        except (TimeoutError, asyncio.TimeoutError):
            return {
                "status": "timeout",
                "mode": "live",
                "bank_id": bank_id,
                "text": "",
                "error": "Hindsight reflect request timed out.",
            }
        except Exception as exc:
            logger.exception("Hindsight reflect failed for bank=%s", bank_id)
            return {
                "status": "error",
                "mode": "live",
                "bank_id": bank_id,
                "text": "",
                "error": str(exc),
            }

    def delete_customer_bank(self, customer_id: str) -> dict[str, Any]:
        """Support retention/deletion controls for a customer's isolated Hindsight bank."""
        bank_id = self.bank_id_for_customer(customer_id)
        if self.mode == "mock":
            existed = bank_id in self._mock_store
            self._mock_store.pop(bank_id, None)
            return {
                "deleted": True,
                "status": "mock_deleted" if existed else "mock_empty",
                "bank_id": bank_id,
                "detail": "Cleared local mock memory bank (mock mode only).",
            }

        _, _, err = self._validate_live_config()
        if err:
            return {
                "deleted": False,
                "status": "unconfigured",
                "bank_id": bank_id,
                "detail": err,
            }

        try:
            self._execute_live("adelete_bank", {"bank_id": bank_id})
            return {
                "deleted": True,
                "status": "deleted",
                "bank_id": bank_id,
                "detail": f"Deleted isolated Hindsight bank `{bank_id}`.",
            }
        except Exception as exc:
            logger.exception("Hindsight delete_bank failed for bank=%s", bank_id)
            return {
                "deleted": False,
                "status": "error",
                "bank_id": bank_id,
                "detail": str(exc),
            }


# Singleton service instance
hindsight_service = HindsightMemoryService()
