# System Architecture — SupportMemory AI

```mermaid
flowchart LR
    AgentUser[Support Staff] --> NextUI[Next.js 15 Dashboard]
    NextUI -->|Bearer JWT + JSON| FastAPI[FastAPI Backend]
    FastAPI --> Security[Security Layer\nJWT / Rate Limit / Redaction / Injection Guard]
    Security --> Services[Customer, Ticket & Analytics Services]
    Services --> Neon[(Neon PostgreSQL)]
    Security --> AIAgent[SupportMemory AI Agent]
    AIAgent -->|recall / retain / reflect| Hindsight[Hindsight Cloud / Self-Hosted\nPer-Customer Isolated Bank]
    AIAgent -->|Structured JSON| Groq[Groq LLM\nopenai/gpt-oss-120b]
```

## Separation of Concerns
- **Neon PostgreSQL:** Source of truth for users, customers, profiles, tickets, messages, troubleshooting attempts, recommendations, interactions, and audit logs.
- **Hindsight by Vectorize:** Long-term contextual memory (`retain`, `recall`, `reflect`), partitioned strictly by `bank_id = <HINDSIGHT_BANK_PREFIX>-<customer_id>`.
- **Groq LLM:** Fast inference with JSON-mode output and controlled honest fallback when unavailable.
- **Next.js Frontend:** Clean SaaS dashboard with zero fake memory claims and explicit synthetic data labeling.

## Agent Workflow (10 Steps)
1. Validate JWT authentication and ticket/customer ownership.
2. Sanitize untrusted customer message, redact secrets, and detect prompt injections.
3. Check deterministic human-escalation rules.
4. Retrieve relevant memories from the customer's isolated Hindsight bank (`use_memory=True`).
5. Load structured ticket context and prior troubleshooting attempts.
6. Build grounded prompt distinguishing confirmed facts, customer reports, historical observations, hypotheses, and next actions.
7. Call Groq LLM (with controlled honest fallback on failure).
8. Persist messages, recommendation, interaction log, and escalation flag in Neon.
9. Retain sanitized summary in Hindsight (skipping prompt-injection attempts).
10. Return reply, recalled memories, evidence breakdown, security warnings, and status metadata.
