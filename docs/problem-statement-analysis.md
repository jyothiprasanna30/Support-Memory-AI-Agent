# Problem Statement Analysis & Requirements Traceability

## Official Event Summary (from attached PDF)
- **Category:** Operations & Support
- **Selected Official Idea:** Customer Support Agent
- **Core Theme:** AI Agents That Learn Using Hindsight (Vectorize)
- **Mandatory Tech:**
  - Hindsight by Vectorize (`https://hindsight.vectorize.io/`)
  - Band AI desktop (`https://www.band.ai`) — **PENDING USER ACTION**
- **Recommended LLM:** Groq (`openai/gpt-oss-120b` active; PDF also mentioned `qwen/qwen3-32b`, noted as deprecated in search results).
- **Database (user confirmed):** Neon PostgreSQL.
- **Judging Weights:** Innovation 30%, Use of Hindsight Memory 25%, Technical Implementation 20%, User Experience 15%, Real-world Impact 10%.

## Requirement Traceability Matrix

| ID | Requirement | Implementation | Status |
| --- | --- | --- | --- |
| R1 | Customer management & profiles | `/api/customers`, `/customers`, `/customers/[id]` | Done |
| R2 | Ticket lifecycle & conversations | `/api/tickets`, `/tickets`, `/tickets/[id]` | Done |
| R3 | Real Hindsight SDK (`retain`, `recall`, `reflect`) | `backend/app/hindsight/service.py` | Done (requires user keys for live run) |
| R4 | Strict per-customer memory isolation | `bank_id = <prefix>-<customer_id>` + defense-in-depth metadata filter | Done & tested |
| R5 | Before vs After memory comparison | `/api/agent/compare`, `/assistant` | Done & tested |
| R6 | Memory Inspector | `/memory`, `/api/memory/*` | Done |
| R7 | Support History Timeline | `/api/customers/{id}/history`, `/customers/[id]` | Done |
| R8 | Support Briefing | `/api/agent/briefing` (`reflect` + DB fallback) | Done |
| R9 | Human Handoff Escalation | `evaluate_escalation` in `support_agent.py` | Done & tested |
| R10 | Secret redaction & prompt-injection defense | `backend/app/security/core.py` | Done & tested |
| R11 | Neon PostgreSQL relational schema | `database/migrations/001_initial_schema.sql`, `entities.py` | Done |
| R12 | Synthetic analytics dashboard | `/api/analytics`, `/analytics` | Done |
| R13 | Content Guide deliverables (Article, LinkedIn post, Video script) | `submission/` | Drafted (no "hackathon" word in article/post) |
| R14 | Band AI desktop requirement | Documented honestly in UI & checklist | **Unverified / Pending User** |
| R15 | Exact event date/deadline/solo rules | Not present in pasted PDF text | **Unverified — confirm on Devnovate portal** |
