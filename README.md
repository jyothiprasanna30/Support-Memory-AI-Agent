# SupportMemory AI

> **"Your support agent remembers what your customers shouldn't have to repeat."**

SupportMemory AI is a persistent-memory customer support application built with **Hindsight by Vectorize**, **Groq**, **Neon PostgreSQL**, **FastAPI**, and **Next.js**.

Instead of treating every ticket as an isolated conversation, SupportMemory AI stores structured tickets/records in **Neon PostgreSQL** and maintains strictly isolated, per-customer contextual memory banks in **Hindsight** (`retain`, `recall`, `reflect`).

---

## Key Features

- **Customer Management:** Create, search, and inspect customer profiles with product environment, preferences, unresolved summaries, and isolated `hindsight_bank_id`.
- **Support Ticket Workflow:** Full ticket lifecycle (`open` → `in_progress` → `waiting_for_customer` → `resolved` → `closed`), priorities, categories, conversations, and troubleshooting attempts (`worked` / `failed` / `partial` / `pending`).
- **Real Hindsight Integration:** Official `hindsight-client` SDK implementing `retain`, `recall`, and `reflect` per isolated customer bank (`supportmemory-customer-<id>`), with secret redaction and retention/deletion controls.
- **Live Before-vs-After Memory Comparison:** Run the exact same customer message without memory vs with Hindsight recall side-by-side (zero hardcoded responses).
- **Memory Inspector:** View which memories were retained, why they were recalled, and manually retain or delete a customer's bank.
- **Support Briefings:** Generate a complete briefing combining Hindsight `reflect` with open tickets and worked/failed troubleshooting logs.
- **Human Escalation & Security:** Automatic handoff for billing disputes, security complaints, account verification, critical tickets, and human requests. Prompt-injection detection, credential redaction, JWT auth, rate limiting, and audit logs.
- **Analytics Dashboard:** Database-computed metrics clearly labeled as synthetic demonstration data.

---

## Architecture

```mermaid
flowchart TD
    U[Support Staff / Judge Demo] --> FE[Next.js + Tailwind Dashboard]
    FE --> API[FastAPI Backend + JWT Auth]
    API --> DB[(Neon PostgreSQL\nStructured Records)]
    API --> AG[SupportMemory AI Agent]
    AG --> HS[Hindsight by Vectorize\nIsolated bank_id per Customer]
    AG --> LLM[Groq LLM\nopenai/gpt-oss-120b]
    HS -->|Historical Context| AG
    AG -->|Grounded Response + Escalation Check| API
```

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 15 (App Router), TypeScript, Tailwind CSS, Recharts, Lucide |
| Backend | Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.0 |
| Database | **Neon PostgreSQL** (`psycopg[binary]`) |
| Memory Layer | **Hindsight by Vectorize** (`hindsight-client`) |
| LLM | **Groq** (`groq` SDK, default `openai/gpt-oss-120b`) |
| Testing | `pytest`, `httpx` |

---

## Quick Start (Windows PowerShell)

### 1. Setup environment and install dependencies
```powershell
.\scripts\setup.ps1
```

### 2. Configure `.env`
Open `.env` (copied from `.env.example`) and fill in your credentials:
- `DATABASE_URL` — your Neon PostgreSQL connection string (`?sslmode=require`)
- `GROQ_API_KEY` — your Groq API key
- `HINDSIGHT_API_URL` — `https://api.hindsight.vectorize.io` (or local Docker `http://localhost:8888`)
- `HINDSIGHT_API_KEY` — your Hindsight API key
- `JWT_SECRET_KEY` — a strong random string

### 3. Initialize Neon DB & load synthetic demo data
```powershell
# Schema + synthetic customers/tickets only:
.\scripts\init-db.ps1

# Schema + synthetic data + retain curated memories into LIVE Hindsight:
.\scripts\init-db.ps1 -SyncHindsight
```

### 4. Start backend and frontend (two PowerShell windows)
```powershell
# Window 1
.\scripts\start-backend.ps1

# Window 2
.\scripts\start-frontend.ps1
```

Open `http://localhost:3000` and click **Auto-fill demo credentials** (`agent@supportmemory.demo` / `DemoSupport2026!`).

---

## Featured Judge Demo: Rahul Sharma (Synthetic)

1. Navigate to **Customers → Rahul Sharma** (`CUST-1001`).
   - `TKT-2001`: PDF upload crashed; confirmed **smaller PDF (<2 MB) worked**.
   - `TKT-2002`: Issue recurred; **reinstalling on Windows 11 FAILED**.
2. Open **AI Assistant & Compare**.
3. Select **Rahul Sharma** and enter `"The upload problem is still happening."`.
4. Click **Run Before vs After Memory** to compare stateless vs Hindsight-grounded responses live.
5. Click **Prepare Complete Support Briefing** to synthesize his full history via Hindsight `reflect`.

---

## Testing

```powershell
.\scripts\run-tests.ps1
```

Pytest uses a temporary SQLite DB and explicit `HINDSIGHT_MODE=mock` strictly inside tests so the suite runs reliably without external network credentials. Live Neon + Hindsight verification requires your keys in `.env`.

---

## Known Limitations & Compliance Disclosure

- **Synthetic Data:** Seeded customers (`Rahul Sharma`, `Ananya Verma`, `Vikram Rao`) and analytics metrics are 100% synthetic.
- **Band AI Desktop:** The official problem statement PDF requires downloading and using [Band AI desktop](https://www.band.ai). That step has **not** yet been completed locally and must be done before final submission.
- **Mock vs Live:** `HINDSIGHT_MODE=live` is the default. The app never fakes Hindsight memories in live mode; if keys are missing or unreachable, it honestly reports `unconfigured` or `error`.
- **Submission Metadata Pending:** Author name (`[YOUR_NAME]`), repository URL (`[GITHUB_REPO_URL]`), and solo/team details are placeholders ready to fill in.
