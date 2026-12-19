"""Pydantic v2 request and response schemas for SupportMemory AI."""

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


PriorityLiteral = Literal["low", "medium", "high", "critical"]
TicketStatusLiteral = Literal["open", "in_progress", "waiting_for_customer", "resolved", "closed"]
SenderRoleLiteral = Literal["customer", "ai_agent", "human_agent", "system"]
AttemptOutcomeLiteral = Literal["worked", "failed", "partial", "pending"]
EvidenceTypeLiteral = Literal["confirmed_fact", "customer_reported", "historical_observation", "hypothesis"]


# --- Auth ---
class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class RegisterRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=8, max_length=128)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    full_name: str
    role: str
    is_active: bool
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# --- Categories ---
class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    slug: str
    name: str
    description: str


# --- Customers ---
class CustomerProfileInput(BaseModel):
    preferred_channel: str = Field(default="email", max_length=64)
    app_version: str = Field(default="", max_length=64)
    os_platform: str = Field(default="", max_length=100)
    browser_info: str = Field(default="", max_length=100)
    timezone_name: str = Field(default="Asia/Kolkata", max_length=64)
    preferences_notes: str = Field(default="", max_length=1000)
    known_unresolved_summary: str = Field(default="", max_length=1000)


class CustomerProfileResponse(CustomerProfileInput):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_id: str
    updated_at: datetime


class CustomerCreate(BaseModel):
    name: str = Field(min_length=2, max_length=140)
    email: EmailStr
    company: str = Field(default="", max_length=140)
    account_type: str = Field(default="Business", max_length=64)
    product_environment: str = Field(default="", max_length=255)
    is_synthetic: bool = True
    profile: CustomerProfileInput = Field(default_factory=CustomerProfileInput)


class CustomerUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=140)
    company: str | None = Field(default=None, max_length=140)
    account_type: str | None = Field(default=None, max_length=64)
    product_environment: str | None = Field(default=None, max_length=255)
    profile: CustomerProfileInput | None = None


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_code: str
    name: str
    email: str
    company: str
    account_type: str
    product_environment: str
    hindsight_bank_id: str
    is_synthetic: bool
    created_at: datetime
    updated_at: datetime
    profile: CustomerProfileResponse | None = None
    ticket_count: int = 0
    open_ticket_count: int = 0


# --- Tickets & Messages ---
class TicketCreate(BaseModel):
    customer_id: str
    category_slug: str
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(min_length=3, max_length=4000)
    priority: PriorityLiteral = "medium"


class TicketUpdate(BaseModel):
    category_slug: str | None = None
    title: str | None = Field(default=None, min_length=3, max_length=200)
    priority: PriorityLiteral | None = None
    status: TicketStatusLiteral | None = None
    requires_human_handoff: bool | None = None
    handoff_reason: str | None = Field(default=None, max_length=1000)


class MessageCreate(BaseModel):
    sender_role: SenderRoleLiteral = "customer"
    sender_name: str = Field(default="", max_length=120)
    content: str = Field(min_length=1, max_length=4000)


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_id: str
    customer_id: str
    sender_role: str
    sender_name: str
    content: str
    used_memory: bool
    hindsight_retained: bool
    hindsight_document_id: str | None = None
    metadata_json: str
    created_at: datetime


class TroubleshootingAttemptCreate(BaseModel):
    step_description: str = Field(min_length=3, max_length=1000)
    outcome: AttemptOutcomeLiteral = "pending"
    evidence_type: EvidenceTypeLiteral = "customer_reported"
    notes: str = Field(default="", max_length=1000)
    retain_to_memory: bool = True


class TroubleshootingAttemptResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_id: str
    customer_id: str
    step_description: str
    outcome: str
    evidence_type: str
    notes: str
    created_at: datetime


class RecommendationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_id: str
    customer_id: str
    previous_context: str
    attempted_steps: str
    what_worked: str
    what_failed: str
    recommended_next_action: str
    rationale: str
    confidence_note: str
    created_at: datetime


class TicketResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_code: str
    customer_id: str
    customer_name: str = ""
    customer_email: str = ""
    category_slug: str
    title: str
    description: str
    priority: str
    status: str
    requires_human_handoff: bool
    handoff_reason: str
    assigned_agent_id: str | None = None
    resolved_at: datetime | None = None
    created_at: datetime
    updated_at: datetime
    message_count: int = 0


class TicketDetailResponse(TicketResponse):
    messages: list[MessageResponse] = []
    attempts: list[TroubleshootingAttemptResponse] = []
    recommendations: list[RecommendationResponse] = []


# --- AI Agent & Memory ---
class AgentChatRequest(BaseModel):
    customer_id: str
    ticket_id: str | None = None
    message: str = Field(min_length=1, max_length=4000)
    use_memory: bool = True
    retain_interaction: bool = True
    save_to_ticket: bool = True


class RecalledMemoryItem(BaseModel):
    text: str
    memory_type: str = "fact"
    relevance_reason: str = ""
    metadata: dict[str, Any] = {}
    occurred_at: str | None = None


class AgentResponsePayload(BaseModel):
    reply: str
    customer_id: str
    bank_id: str
    ticket_id: str | None = None
    use_memory: bool
    memory_mode: str
    hindsight_status: str
    hindsight_retained: bool
    hindsight_document_id: str | None = None
    recalled_memories: list[RecalledMemoryItem] = []
    escalation_required: bool = False
    escalation_reason: str = ""
    evidence_breakdown: dict[str, list[str]] = {}
    recommendation: dict[str, str] = {}
    llm_model: str = ""
    llm_status: str = ""
    security_warnings: list[str] = []


class CompareRequest(BaseModel):
    customer_id: str
    ticket_id: str | None = None
    message: str = Field(min_length=1, max_length=4000)


class CompareResponse(BaseModel):
    customer_id: str
    customer_name: str
    bank_id: str
    message: str
    before_memory: AgentResponsePayload
    after_memory: AgentResponsePayload


class BriefingRequest(BaseModel):
    customer_id: str
    query: str = Field(
        default="Prepare a complete support briefing covering history, previous problems, successful troubleshooting, failed troubleshooting, unresolved issues, pending commitments, and recommended next actions.",
        max_length=1000,
    )


class BriefingResponse(BaseModel):
    customer_id: str
    customer_name: str
    bank_id: str
    briefing_text: str
    reflect_source: str
    hindsight_status: str
    memory_mode: str
    recalled_memories: list[RecalledMemoryItem] = []
    open_tickets: list[dict[str, Any]] = []
    attempts_summary: dict[str, list[str]] = {}


class ManualMemoryRetainRequest(BaseModel):
    customer_id: str
    ticket_id: str | None = None
    category: str = Field(default="general", max_length=64)
    content: str = Field(min_length=5, max_length=3000)
    outcome: str = Field(default="observed", max_length=64)
    source: str = Field(default="human_agent", max_length=64)


class MemoryRecallRequest(BaseModel):
    customer_id: str
    query: str = Field(min_length=2, max_length=1000)


class MemoryDeleteResponse(BaseModel):
    customer_id: str
    bank_id: str
    deleted: bool
    status: str
    detail: str = ""


class InteractionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_id: str
    ticket_id: str | None = None
    interaction_type: str
    summary: str
    source: str
    hindsight_status: str
    recalled_count: str
    escalated: bool
    created_at: datetime


class AnalyticsResponse(BaseModel):
    is_synthetic_demo_data: bool = True
    total_customers: int
    total_tickets: int
    open_tickets: int
    in_progress_tickets: int
    resolved_tickets: int
    closed_tickets: int
    high_priority_tickets: int
    critical_priority_tickets: int
    escalated_tickets: int
    average_resolution_hours: float | None
    category_breakdown: list[dict[str, Any]]
    priority_breakdown: list[dict[str, Any]]
    status_breakdown: list[dict[str, Any]]
    repeat_issue_customers: list[dict[str, Any]]
    recent_interactions_count: int
