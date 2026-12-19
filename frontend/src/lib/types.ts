export interface User {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

export interface CustomerProfile {
  id: string;
  customer_id: string;
  preferred_channel: string;
  app_version: string;
  os_platform: string;
  browser_info: string;
  timezone_name: string;
  preferences_notes: string;
  known_unresolved_summary: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  customer_code: string;
  name: string;
  email: string;
  company: string;
  account_type: string;
  product_environment: string;
  hindsight_bank_id: string;
  is_synthetic: boolean;
  created_at: string;
  updated_at: string;
  profile: CustomerProfile | null;
  ticket_count: number;
  open_ticket_count: number;
}

export interface Category {
  slug: string;
  name: string;
  description: string;
}

export interface Ticket {
  id: string;
  ticket_code: string;
  customer_id: string;
  customer_name: string;
  customer_email: string;
  category_slug: string;
  title: string;
  description: string;
  priority: "low" | "medium" | "high" | "critical";
  status: "open" | "in_progress" | "waiting_for_customer" | "resolved" | "closed";
  requires_human_handoff: boolean;
  handoff_reason: string;
  assigned_agent_id: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  message_count: number;
}

export interface TicketMessage {
  id: string;
  ticket_id: string;
  customer_id: string;
  sender_role: "customer" | "ai_agent" | "human_agent" | "system";
  sender_name: string;
  content: string;
  used_memory: boolean;
  hindsight_retained: boolean;
  hindsight_document_id: string | null;
  metadata_json: string;
  created_at: string;
}

export interface TroubleshootingAttempt {
  id: string;
  ticket_id: string;
  customer_id: string;
  step_description: string;
  outcome: "worked" | "failed" | "partial" | "pending";
  evidence_type: string;
  notes: string;
  created_at: string;
}

export interface SupportRecommendation {
  id: string;
  ticket_id: string;
  customer_id: string;
  previous_context: string;
  attempted_steps: string;
  what_worked: string;
  what_failed: string;
  recommended_next_action: string;
  rationale: string;
  confidence_note: string;
  created_at: string;
}

export interface TicketDetail extends Ticket {
  messages: TicketMessage[];
  attempts: TroubleshootingAttempt[];
  recommendations: SupportRecommendation[];
}

export interface RecalledMemory {
  text: string;
  memory_type: string;
  relevance_reason: string;
  metadata: Record<string, string>;
  occurred_at: string | null;
}

export interface AgentResponse {
  reply: string;
  customer_id: string;
  bank_id: string;
  ticket_id: string | null;
  use_memory: boolean;
  memory_mode: string;
  hindsight_status: string;
  hindsight_retained: boolean;
  hindsight_document_id: string | null;
  recalled_memories: RecalledMemory[];
  escalation_required: boolean;
  escalation_reason: string;
  evidence_breakdown: Record<string, string[]>;
  recommendation: Record<string, string>;
  llm_model: string;
  llm_status: string;
  security_warnings: string[];
}

export interface CompareResponse {
  customer_id: string;
  customer_name: string;
  bank_id: string;
  message: string;
  before_memory: AgentResponse;
  after_memory: AgentResponse;
}

export interface BriefingResponse {
  customer_id: string;
  customer_name: string;
  bank_id: string;
  briefing_text: string;
  reflect_source: string;
  hindsight_status: string;
  memory_mode: string;
  recalled_memories: RecalledMemory[];
  open_tickets: Array<{
    id: string;
    ticket_code: string;
    title: string;
    priority: string;
    status: string;
    requires_human_handoff: boolean;
  }>;
  attempts_summary: Record<string, string[]>;
}

export interface AnalyticsData {
  is_synthetic_demo_data: boolean;
  total_customers: number;
  total_tickets: number;
  open_tickets: number;
  in_progress_tickets: number;
  resolved_tickets: number;
  closed_tickets: number;
  high_priority_tickets: number;
  critical_priority_tickets: number;
  escalated_tickets: number;
  average_resolution_hours: number | null;
  category_breakdown: Array<{ slug: string; name: string; count: number }>;
  priority_breakdown: Array<{ priority: string; count: number }>;
  status_breakdown: Array<{ status: string; count: number }>;
  repeat_issue_customers: Array<{
    customer_id: string;
    customer_name: string;
    category_slug: string;
    category_name: string;
    ticket_count: number;
  }>;
  recent_interactions_count: number;
}
