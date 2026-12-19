"""REST API routers for SupportMemory AI."""

from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.agents.support_agent import generate_customer_briefing, run_support_agent
from app.config import get_settings
from app.database.session import check_db_health, get_db
from app.hindsight.service import hindsight_service
from app.models.entities import (
    AuditLog,
    Customer,
    CustomerProfile,
    IssueCategory,
    SupportInteraction,
    Ticket,
    TicketMessage,
    TroubleshootingAttempt,
    User,
)
from app.schemas.api import (
    AgentChatRequest,
    AgentResponsePayload,
    AnalyticsResponse,
    AuthResponse,
    BriefingRequest,
    BriefingResponse,
    CategoryResponse,
    CompareRequest,
    CompareResponse,
    CustomerCreate,
    CustomerResponse,
    CustomerUpdate,
    InteractionResponse,
    LoginRequest,
    ManualMemoryRetainRequest,
    MemoryDeleteResponse,
    MemoryRecallRequest,
    MessageCreate,
    MessageResponse,
    RegisterRequest,
    TicketCreate,
    TicketDetailResponse,
    TicketResponse,
    TicketUpdate,
    TroubleshootingAttemptCreate,
    TroubleshootingAttemptResponse,
    UserResponse,
)
from app.security.core import (
    SlidingWindowRateLimiter,
    create_access_token,
    get_current_user,
    hash_password,
    redact_sensitive_info,
    sanitize_untrusted_text,
    verify_password,
)
from app.services.analytics import compute_analytics
from app.services.seed_service import seed_database


router = APIRouter()
rate_limiter = SlidingWindowRateLimiter(max_requests=get_settings().rate_limit_per_minute, window_seconds=60)


def _serialize_customer(db: Session, c: Customer) -> dict:
    total = db.query(Ticket).filter(Ticket.customer_id == c.id).count()
    open_cnt = (
        db.query(Ticket)
        .filter(
            Ticket.customer_id == c.id,
            Ticket.status.in_(["open", "in_progress", "waiting_for_customer"]),
        )
        .count()
    )
    return {
        "id": c.id,
        "customer_code": c.customer_code,
        "name": c.name,
        "email": c.email,
        "company": c.company,
        "account_type": c.account_type,
        "product_environment": c.product_environment,
        "hindsight_bank_id": c.hindsight_bank_id,
        "is_synthetic": c.is_synthetic,
        "created_at": c.created_at,
        "updated_at": c.updated_at,
        "profile": c.profile,
        "ticket_count": total,
        "open_ticket_count": open_cnt,
    }


def _serialize_ticket(db: Session, t: Ticket) -> dict:
    cust = t.customer
    msg_cnt = db.query(TicketMessage).filter(TicketMessage.ticket_id == t.id).count()
    return {
        "id": t.id,
        "ticket_code": t.ticket_code,
        "customer_id": t.customer_id,
        "customer_name": cust.name if cust else "",
        "customer_email": cust.email if cust else "",
        "category_slug": t.category_slug,
        "title": t.title,
        "description": t.description,
        "priority": t.priority,
        "status": t.status,
        "requires_human_handoff": t.requires_human_handoff,
        "handoff_reason": t.handoff_reason,
        "assigned_agent_id": t.assigned_agent_id,
        "resolved_at": t.resolved_at,
        "created_at": t.created_at,
        "updated_at": t.updated_at,
        "message_count": msg_cnt,
    }


def _get_customer_or_404(db: Session, customer_id: str) -> Customer:
    cust = db.query(Customer).filter(Customer.id == customer_id).first()
    if not cust:
        raise HTTPException(status_code=404, detail="Customer not found.")
    return cust


def _get_ticket_or_404(db: Session, ticket_id: str) -> Ticket:
    tkt = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not tkt:
        raise HTTPException(status_code=404, detail="Ticket not found.")
    return tkt


# ---------------------------------------------------------------------------
# Health & Config Status (public, zero secrets leaked)
# ---------------------------------------------------------------------------

@router.get("/health", tags=["System"])
def health_check():
    settings = get_settings()
    return {
        "service": "SupportMemory AI Backend",
        "status": "ok",
        "environment": settings.environment,
        "database": check_db_health(),
        "hindsight": hindsight_service.health_check(),
        "groq": {
            "configured": bool(settings.groq_api_key.strip()),
            "model": settings.groq_model,
            "fallback_model": settings.groq_fallback_model or None,
        },
        "band_ai_status": "not_verified_locally — participant must install/use Band AI desktop per event PDF",
    }


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------

@router.post("/api/auth/register", response_model=AuthResponse, tags=["Auth"])
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=409, detail="Email is already registered.")
    user = User(
        email=email,
        full_name=payload.full_name.strip(),
        hashed_password=hash_password(payload.password),
        role="agent",
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(user.id, user.email, user.role)
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.post("/api/auth/login", response_model=AuthResponse, tags=["Auth"])
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    user = db.query(User).filter(User.email == email, User.is_active.is_(True)).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    token = create_access_token(user.id, user.email, user.role)
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.get("/api/auth/me", response_model=UserResponse, tags=["Auth"])
def me(current_user: User = Depends(get_current_user)):
    return current_user


# ---------------------------------------------------------------------------
# Categories & Admin Seed Sync
# ---------------------------------------------------------------------------

@router.get("/api/categories", response_model=list[CategoryResponse], tags=["Categories"])
def list_categories(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return db.query(IssueCategory).order_by(IssueCategory.name.asc()).all()


@router.post("/api/demo/seed", tags=["Demo"])
def run_demo_seed(
    sync_hindsight: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = seed_database(db, sync_hindsight=sync_hindsight)
    db.add(
        AuditLog(
            actor_email=current_user.email,
            action="demo_seed",
            resource_type="system",
            details_json=json.dumps(result),
        )
    )
    db.commit()
    return result


# ---------------------------------------------------------------------------
# Customers
# ---------------------------------------------------------------------------

@router.get("/api/customers", response_model=list[CustomerResponse], tags=["Customers"])
def list_customers(
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    q = db.query(Customer)
    if search and search.strip():
        like = f"%{search.strip()}%"
        q = q.filter(
            or_(
                Customer.name.ilike(like),
                Customer.email.ilike(like),
                Customer.company.ilike(like),
                Customer.customer_code.ilike(like),
            )
        )
    customers = q.order_by(Customer.created_at.desc()).all()
    return [_serialize_customer(db, c) for c in customers]


@router.post("/api/customers", response_model=CustomerResponse, status_code=status.HTTP_201_CREATED, tags=["Customers"])
def create_customer(
    payload: CustomerCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    email = payload.email.lower().strip()
    if db.query(Customer).filter(Customer.email == email).first():
        raise HTTPException(status_code=409, detail="Customer with this email already exists.")

    cid = str(uuid.uuid4())
    code = f"CUST-{uuid.uuid4().hex[:6].upper()}"
    bank_id = hindsight_service.bank_id_for_customer(cid)
    cust = Customer(
        id=cid,
        customer_code=code,
        name=sanitize_untrusted_text(payload.name, 140),
        email=email,
        company=sanitize_untrusted_text(payload.company, 140),
        account_type=sanitize_untrusted_text(payload.account_type, 64),
        product_environment=sanitize_untrusted_text(payload.product_environment, 255),
        hindsight_bank_id=bank_id,
        is_synthetic=payload.is_synthetic,
    )
    db.add(cust)
    db.flush()
    db.add(CustomerProfile(customer_id=cust.id, **payload.profile.model_dump()))
    db.add(
        AuditLog(
            actor_email=current_user.email,
            action="create_customer",
            resource_type="customer",
            resource_id=cust.id,
            customer_id=cust.id,
            details_json=json.dumps({"bank_id": bank_id}),
        )
    )
    db.commit()
    db.refresh(cust)
    return _serialize_customer(db, cust)


@router.get("/api/customers/{customer_id}", response_model=CustomerResponse, tags=["Customers"])
def get_customer(
    customer_id: str,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    cust = _get_customer_or_404(db, customer_id)
    return _serialize_customer(db, cust)


@router.patch("/api/customers/{customer_id}", response_model=CustomerResponse, tags=["Customers"])
def update_customer(
    customer_id: str,
    payload: CustomerUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cust = _get_customer_or_404(db, customer_id)
    if payload.name is not None:
        cust.name = sanitize_untrusted_text(payload.name, 140)
    if payload.company is not None:
        cust.company = sanitize_untrusted_text(payload.company, 140)
    if payload.account_type is not None:
        cust.account_type = sanitize_untrusted_text(payload.account_type, 64)
    if payload.product_environment is not None:
        cust.product_environment = sanitize_untrusted_text(payload.product_environment, 255)
    if payload.profile is not None:
        if not cust.profile:
            db.add(CustomerProfile(customer_id=cust.id, **payload.profile.model_dump()))
        else:
            for k, v in payload.profile.model_dump().items():
                setattr(cust.profile, k, v)
    db.add(
        AuditLog(
            actor_email=current_user.email,
            action="update_customer",
            resource_type="customer",
            resource_id=cust.id,
            customer_id=cust.id,
        )
    )
    db.commit()
    db.refresh(cust)
    return _serialize_customer(db, cust)


@router.get("/api/customers/{customer_id}/history", tags=["Customers"])
def get_customer_history(
    customer_id: str,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    cust = _get_customer_or_404(db, customer_id)
    tickets = (
        db.query(Ticket)
        .filter(Ticket.customer_id == cust.id)
        .order_by(Ticket.created_at.desc())
        .all()
    )
    interactions = (
        db.query(SupportInteraction)
        .filter(SupportInteraction.customer_id == cust.id)
        .order_by(SupportInteraction.created_at.desc())
        .all()
    )
    attempts = (
        db.query(TroubleshootingAttempt)
        .filter(TroubleshootingAttempt.customer_id == cust.id)
        .order_by(TroubleshootingAttempt.created_at.desc())
        .all()
    )
    timeline = []
    for t in tickets:
        timeline.append(
            {
                "type": "ticket",
                "timestamp": t.created_at.isoformat(),
                "title": f"{t.ticket_code}: {t.title}",
                "status": t.status,
                "priority": t.priority,
                "category": t.category_slug,
                "description": t.description,
                "resolved_at": t.resolved_at.isoformat() if t.resolved_at else None,
                "ticket_id": t.id,
            }
        )
    for a in attempts:
        timeline.append(
            {
                "type": "troubleshooting_attempt",
                "timestamp": a.created_at.isoformat(),
                "title": f"Troubleshooting ({a.outcome.upper()})",
                "status": a.outcome,
                "evidence_type": a.evidence_type,
                "description": a.step_description,
                "notes": a.notes,
                "ticket_id": a.ticket_id,
            }
        )
    for i in interactions:
        timeline.append(
            {
                "type": "interaction",
                "timestamp": i.created_at.isoformat(),
                "title": i.interaction_type.replace("_", " ").title(),
                "status": i.hindsight_status,
                "description": i.summary,
                "escalated": i.escalated,
                "ticket_id": i.ticket_id,
            }
        )
    timeline.sort(key=lambda item: item["timestamp"], reverse=True)
    return {
        "customer_id": cust.id,
        "customer_name": cust.name,
        "hindsight_bank_id": cust.hindsight_bank_id,
        "timeline": timeline,
    }


# ---------------------------------------------------------------------------
# Tickets & Messages
# ---------------------------------------------------------------------------

@router.get("/api/tickets", response_model=list[TicketResponse], tags=["Tickets"])
def list_tickets(
    customer_id: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    priority: str | None = Query(default=None),
    category: str | None = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    q = db.query(Ticket)
    if customer_id:
        q = q.filter(Ticket.customer_id == customer_id)
    if status_filter:
        q = q.filter(Ticket.status == status_filter)
    if priority:
        q = q.filter(Ticket.priority == priority)
    if category:
        q = q.filter(Ticket.category_slug == category)
    tickets = q.order_by(Ticket.created_at.desc()).all()
    return [_serialize_ticket(db, t) for t in tickets]


@router.post("/api/tickets", response_model=TicketResponse, status_code=status.HTTP_201_CREATED, tags=["Tickets"])
def create_ticket(
    payload: TicketCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cust = _get_customer_or_404(db, payload.customer_id)
    if not db.query(IssueCategory).filter(IssueCategory.slug == payload.category_slug).first():
        raise HTTPException(status_code=400, detail=f"Invalid category_slug: {payload.category_slug}")

    clean_desc, _ = redact_sensitive_info(sanitize_untrusted_text(payload.description, 4000))
    tkt = Ticket(
        ticket_code=f"TKT-{uuid.uuid4().hex[:6].upper()}",
        customer_id=cust.id,
        category_slug=payload.category_slug,
        title=sanitize_untrusted_text(payload.title, 200),
        description=clean_desc,
        priority=payload.priority,
        status="open",
        assigned_agent_id=current_user.id,
    )
    db.add(tkt)
    db.flush()
    db.add(
        TicketMessage(
            ticket_id=tkt.id,
            customer_id=cust.id,
            sender_role="customer",
            sender_name=cust.name,
            content=clean_desc,
        )
    )
    db.add(
        AuditLog(
            actor_email=current_user.email,
            action="create_ticket",
            resource_type="ticket",
            resource_id=tkt.id,
            customer_id=cust.id,
        )
    )
    db.commit()
    db.refresh(tkt)
    return _serialize_ticket(db, tkt)


@router.get("/api/tickets/{ticket_id}", response_model=TicketDetailResponse, tags=["Tickets"])
def get_ticket(
    ticket_id: str,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    tkt = _get_ticket_or_404(db, ticket_id)
    base = _serialize_ticket(db, tkt)
    base["messages"] = tkt.messages
    base["attempts"] = sorted(tkt.attempts, key=lambda a: a.created_at, reverse=True)
    base["recommendations"] = sorted(tkt.recommendations, key=lambda r: r.created_at, reverse=True)
    return base


@router.patch("/api/tickets/{ticket_id}", response_model=TicketResponse, tags=["Tickets"])
def update_ticket(
    ticket_id: str,
    payload: TicketUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    tkt = _get_ticket_or_404(db, ticket_id)
    if payload.category_slug is not None:
        if not db.query(IssueCategory).filter(IssueCategory.slug == payload.category_slug).first():
            raise HTTPException(status_code=400, detail="Invalid category_slug.")
        tkt.category_slug = payload.category_slug
    if payload.title is not None:
        tkt.title = sanitize_untrusted_text(payload.title, 200)
    if payload.priority is not None:
        tkt.priority = payload.priority
    if payload.status is not None:
        tkt.status = payload.status
        if payload.status in ("resolved", "closed") and tkt.resolved_at is None:
            tkt.resolved_at = datetime.now(timezone.utc)
        elif payload.status in ("open", "in_progress", "waiting_for_customer"):
            tkt.resolved_at = None
    if payload.requires_human_handoff is not None:
        tkt.requires_human_handoff = payload.requires_human_handoff
    if payload.handoff_reason is not None:
        tkt.handoff_reason = sanitize_untrusted_text(payload.handoff_reason, 1000)
    db.add(
        AuditLog(
            actor_email=current_user.email,
            action="update_ticket",
            resource_type="ticket",
            resource_id=tkt.id,
            customer_id=tkt.customer_id,
            details_json=json.dumps(payload.model_dump(exclude_none=True)),
        )
    )
    db.commit()
    db.refresh(tkt)
    return _serialize_ticket(db, tkt)


@router.post("/api/tickets/{ticket_id}/messages", response_model=MessageResponse, status_code=status.HTTP_201_CREATED, tags=["Tickets"])
def add_ticket_message(
    ticket_id: str,
    payload: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    tkt = _get_ticket_or_404(db, ticket_id)
    cleaned, redactions = redact_sensitive_info(sanitize_untrusted_text(payload.content, 4000))
    msg = TicketMessage(
        ticket_id=tkt.id,
        customer_id=tkt.customer_id,
        sender_role=payload.sender_role,
        sender_name=payload.sender_name or current_user.full_name,
        content=cleaned,
        metadata_json=json.dumps({"redactions_applied": redactions}),
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return msg


@router.post(
    "/api/tickets/{ticket_id}/attempts",
    response_model=TroubleshootingAttemptResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Tickets"],
)
def add_troubleshooting_attempt(
    ticket_id: str,
    payload: TroubleshootingAttemptCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    tkt = _get_ticket_or_404(db, ticket_id)
    step, _ = redact_sensitive_info(sanitize_untrusted_text(payload.step_description, 1000))
    notes, _ = redact_sensitive_info(sanitize_untrusted_text(payload.notes, 1000))

    attempt = TroubleshootingAttempt(
        ticket_id=tkt.id,
        customer_id=tkt.customer_id,
        step_description=step,
        outcome=payload.outcome,
        evidence_type=payload.evidence_type,
        notes=notes,
    )
    db.add(attempt)
    db.flush()

    if payload.retain_to_memory:
        hindsight_service.retain(
            customer_id=tkt.customer_id,
            ticket_id=tkt.ticket_code,
            category=tkt.category_slug,
            outcome=payload.outcome,
            source=payload.evidence_type,
            content=f"Troubleshooting step ({payload.outcome.upper()}): {step}. Notes: {notes}",
        )

    db.add(
        AuditLog(
            actor_email=current_user.email,
            action="add_troubleshooting_attempt",
            resource_type="ticket",
            resource_id=tkt.id,
            customer_id=tkt.customer_id,
        )
    )
    db.commit()
    db.refresh(attempt)
    return attempt


# ---------------------------------------------------------------------------
# AI Support Agent & Before/After Memory Comparison
# ---------------------------------------------------------------------------

@router.post("/api/agent/chat", response_model=AgentResponsePayload, tags=["AI Agent"])
def agent_chat(
    request: Request,
    payload: AgentChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rate_limiter.check(request)
    cust = _get_customer_or_404(db, payload.customer_id)
    tkt = _get_ticket_or_404(db, payload.ticket_id) if payload.ticket_id else None
    if tkt and tkt.customer_id != cust.id:
        raise HTTPException(
            status_code=403,
            detail="Ticket does not belong to the specified customer (isolation enforced).",
        )
    return run_support_agent(
        db,
        customer=cust,
        ticket=tkt,
        message=payload.message,
        use_memory=payload.use_memory,
        retain_interaction=payload.retain_interaction,
        save_to_ticket=payload.save_to_ticket,
        actor_email=current_user.email,
    )


@router.post("/api/agent/compare", response_model=CompareResponse, tags=["AI Agent"])
def agent_compare_before_after(
    request: Request,
    payload: CompareRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Run live BEFORE MEMORY (stateless) vs AFTER MEMORY (Hindsight) side-by-side."""
    rate_limiter.check(request)
    cust = _get_customer_or_404(db, payload.customer_id)
    tkt = _get_ticket_or_404(db, payload.ticket_id) if payload.ticket_id else None
    if tkt and tkt.customer_id != cust.id:
        raise HTTPException(status_code=403, detail="Ticket/customer mismatch.")

    before = run_support_agent(
        db,
        customer=cust,
        ticket=tkt,
        message=payload.message,
        use_memory=False,
        retain_interaction=False,
        save_to_ticket=False,
        actor_email=current_user.email,
    )
    after = run_support_agent(
        db,
        customer=cust,
        ticket=tkt,
        message=payload.message,
        use_memory=True,
        retain_interaction=False,
        save_to_ticket=False,
        actor_email=current_user.email,
    )
    return {
        "customer_id": cust.id,
        "customer_name": cust.name,
        "bank_id": hindsight_service.bank_id_for_customer(cust.id),
        "message": payload.message,
        "before_memory": before,
        "after_memory": after,
    }


@router.post("/api/agent/briefing", response_model=BriefingResponse, tags=["AI Agent"])
def agent_briefing(
    request: Request,
    payload: BriefingRequest,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    rate_limiter.check(request)
    cust = _get_customer_or_404(db, payload.customer_id)
    return generate_customer_briefing(db, customer=cust, query=payload.query)


# ---------------------------------------------------------------------------
# Hindsight Memory Inspector & Controls
# ---------------------------------------------------------------------------

@router.get("/api/memory/status", tags=["Memory Inspector"])
def memory_status(_: User = Depends(get_current_user)):
    return hindsight_service.health_check()


@router.post("/api/memory/recall", tags=["Memory Inspector"])
def memory_recall(
    payload: MemoryRecallRequest,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    cust = _get_customer_or_404(db, payload.customer_id)
    resp = hindsight_service.recall(customer_id=cust.id, query=payload.query, max_results=12)
    resp["customer_id"] = cust.id
    resp["customer_name"] = cust.name
    return resp


@router.post("/api/memory/retain", tags=["Memory Inspector"])
def memory_retain(
    payload: ManualMemoryRetainRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cust = _get_customer_or_404(db, payload.customer_id)
    ticket_code = None
    if payload.ticket_id:
        tkt = _get_ticket_or_404(db, payload.ticket_id)
        if tkt.customer_id != cust.id:
            raise HTTPException(status_code=403, detail="Ticket does not belong to this customer.")
        ticket_code = tkt.ticket_code

    resp = hindsight_service.retain(
        customer_id=cust.id,
        ticket_id=ticket_code,
        category=payload.category,
        content=payload.content,
        outcome=payload.outcome,
        source=payload.source,
    )
    db.add(
        SupportInteraction(
            customer_id=cust.id,
            ticket_id=payload.ticket_id,
            interaction_type="manual_memory_retain",
            summary=payload.content[:220],
            source=payload.source,
            hindsight_status=resp.get("status", "error"),
            recalled_count="0",
        )
    )
    db.add(
        AuditLog(
            actor_email=current_user.email,
            action="manual_memory_retain",
            resource_type="hindsight_bank",
            resource_id=resp.get("bank_id", ""),
            customer_id=cust.id,
        )
    )
    db.commit()
    return resp


@router.get("/api/memory/interactions/{customer_id}", response_model=list[InteractionResponse], tags=["Memory Inspector"])
def list_memory_interactions(
    customer_id: str,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    _get_customer_or_404(db, customer_id)
    return (
        db.query(SupportInteraction)
        .filter(SupportInteraction.customer_id == customer_id)
        .order_by(SupportInteraction.created_at.desc())
        .limit(50)
        .all()
    )


@router.delete("/api/memory/customer/{customer_id}", response_model=MemoryDeleteResponse, tags=["Memory Inspector"])
def delete_customer_memories(
    customer_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cust = _get_customer_or_404(db, customer_id)
    resp = hindsight_service.delete_customer_bank(cust.id)
    db.add(
        AuditLog(
            actor_email=current_user.email,
            action="delete_customer_memory_bank",
            resource_type="hindsight_bank",
            resource_id=resp.get("bank_id", ""),
            customer_id=cust.id,
            details_json=json.dumps(resp),
        )
    )
    db.commit()
    return {
        "customer_id": cust.id,
        "bank_id": resp.get("bank_id", cust.hindsight_bank_id),
        "deleted": bool(resp.get("deleted")),
        "status": resp.get("status", "unknown"),
        "detail": resp.get("detail", ""),
    }


# ---------------------------------------------------------------------------
# Analytics & Audit Logs
# ---------------------------------------------------------------------------

@router.get("/api/analytics", response_model=AnalyticsResponse, tags=["Analytics"])
def get_analytics(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return compute_analytics(db)


@router.get("/api/audit-logs", tags=["Security"])
def get_audit_logs(
    limit: int = Query(default=40, ge=1, le=200),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit).all()
    return [
        {
            "id": l.id,
            "actor_email": l.actor_email,
            "action": l.action,
            "resource_type": l.resource_type,
            "resource_id": l.resource_id,
            "customer_id": l.customer_id,
            "details_json": l.details_json,
            "created_at": l.created_at.isoformat(),
        }
        for l in logs
    ]
