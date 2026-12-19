# Database Design — Neon PostgreSQL

Structured application state is stored in **Neon PostgreSQL** using SQLAlchemy 2.0 + `psycopg[binary]`.

- DDL migration: [`database/migrations/001_initial_schema.sql`](../database/migrations/001_initial_schema.sql)
- ORM models: [`backend/app/models/entities.py`](../backend/app/models/entities.py)
- Seed runner: [`database/seeds/seed_runner.py`](../database/seeds/seed_runner.py)

## Tables
1. `users` — Support representatives with `bcrypt` hashed passwords and roles (`admin`, `agent`, `viewer`).
2. `issue_categories` — Standardized ticket categories (`login_auth`, `billing_payments`, `technical_errors`, `app_performance`, `file_uploads`, `account_management`, `general_inquiries`).
3. `customers` — Customer accounts with unique `hindsight_bank_id` and `is_synthetic` flag.
4. `customer_profiles` — Preferred channel, app version, OS, browser, timezone, preferences, unresolved summary.
5. `tickets` — Ticket lifecycle with priority/status CHECK constraints, human-handoff flag, and `resolved_at`.
6. `ticket_messages` — Threaded messages tracking `used_memory`, `hindsight_retained`, and `hindsight_document_id`.
7. `support_interactions` — Compact audit/timeline of memory interactions (does **not** duplicate Hindsight's vector/graph store).
8. `troubleshooting_attempts` — Explicit `worked` / `failed` / `partial` / `pending` records with evidence type.
9. `support_recommendations` — Structured recommendation records explaining worked, failed, next action, and rationale.
10. `audit_logs` — Immutable security event trail.
