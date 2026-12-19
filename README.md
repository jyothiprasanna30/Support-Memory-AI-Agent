# SupportMemory AI

> **"Your support agent remembers what your customers shouldn't have to repeat."**

**Team Alpha** — Bethala Jyothi Prasanna (Team Lead) · Chaganti Hari Chandana · Hasika Vasavi · Prasanna Kumar Irla

[![Stack](https://img.shields.io/badge/Stack-Next.js%2015%20%7C%20FastAPI%20%7C%20Neon%20%7C%20Groq-0f172a)](#technology-stack)
[![Memory](https://img.shields.io/badge/Memory-Hindsight%20by%20Vectorize-0d9488)](#hindsight-memory-integration)
[![Tests](https://img.shields.io/badge/pytest-11%20passed-14b8a6)](#testing--verification)

SupportMemory AI is a persistent-memory customer support application built with **Hindsight by Vectorize**, **Groq**, **Neon PostgreSQL**, **FastAPI**, and **Next.js 15**.

Most support chatbots reset the moment a ticket closes. SupportMemory AI separates operational ticket records (**Neon PostgreSQL**) from long-term contextual memory (**Hindsight**), isolating every customer inside a dedicated memory bank so confirmed fixes, failed attempts, preferences, and unresolved complaints persist across separate conversations.

---

## Key Features

- **Customer & Environment Management:** Profiles, app versions, OS/browser details, preferences, unresolved summaries, and isolated `hindsight_bank_id` values.
- **Full Support Ticket Lifecycle:** Create, filter, update, close, and reopen tickets (`open` → `in_progress` → `waiting_for_customer` → `resolved` → `closed`) with threaded conversations and troubleshooting attempts (`worked`, `failed`, `partial`, `pending`).
- **Live Before-vs-After Comparison:** Run the same customer message twice — stateless vs Hindsight-grounded — with a draggable split slider and Side-by-Side view.
- **Hindsight Memory Inspector:** Inspect retained and recalled memories (`WORLD`, `OBSERVATION`, `EXPERIENCE`) per customer, manually retain notes, verify zero cross-customer leakage, and delete a customer's bank.
- **AI Support Briefings:** Synthesize cross-ticket history using Hindsight `areflect` paired with database records.
- **Security & Human Handoff:** JWT + `bcrypt`, regex secret redaction before retention, prompt-injection detection (blocks `aretain()`), deterministic escalation for billing/security/MFA/critical issues, rate limiting, and audit logs.
- **Glassmorphism Console:** Draggable Before/After slider, cursor-reactive hero playback card, infinite memory marquee, and an interactive 3D Memory Sphere.
- **Demo Video Included:** [`submission/SupportMemory-AI-Demo.mp4`](submission/SupportMemory-AI-Demo.mp4) (`1920×1080`, 3m 07s).

---

## Architecture

```mermaid
flowchart LR
    U[Support Staff] --> FE[Next.js 15 Glassmorphism UI]
    FE -->|JWT + JSON| API[FastAPI Backend]
    API --> SEC[Security Layer\nRedaction · Injection Guard · Rate Limit]
    SEC --> SVC[Customer, Ticket & Analytics Services]
    SVC --> DB[(Neon PostgreSQL\nSystem of Record)]
    SEC --> AG[SupportMemory AI Agent]
    AG -->|aretain · arecall · areflect| HS[Hindsight Cloud\nIsolated bank_id per Customer]
    AG -->|Structured JSON| LLM[Groq LLM\nopenai/gpt-oss-120b]
```

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 15 (App Router), TypeScript, Tailwind CSS, Recharts, Lucide |
| Backend | Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.0 |
| Database | **Neon PostgreSQL** (`psycopg[binary]`) |
| Memory Layer | **Hindsight by Vectorize** (`hindsight-client==1.3.3`) |
| LLM | **Groq** (`groq` SDK, default `openai/gpt-oss-120b`) |
| Auth & Security | PyJWT, `bcrypt`, secret redaction, prompt-injection detection |
| Testing | `pytest`, `httpx` |

---

## Quick Start (Windows PowerShell)

```powershell
# 1. Clone and install
git clone https://github.com/jyothiprasanna30/Support-Memory-AI-Agent.git
cd Support-Memory-AI-Agent
.\scripts\setup.ps1

# 2. Configure .env (DATABASE_URL, GROQ_API_KEY, HINDSIGHT_API_KEY, JWT_SECRET_KEY)

# 3. Initialize Neon PostgreSQL and sync demo memories to Hindsight
.\scripts\init-db.ps1 -SyncHindsight

# 4. Run backend & frontend (two PowerShell windows)
.\scripts\start-backend.ps1
.\scripts\start-frontend.ps1
```

Open `http://localhost:3000` → click **Use demo login** (`agent@supportmemory.demo` / `DemoSupport2026!`).

---

## Testing & Verification

- **Backend tests (`.\scripts\run-tests.ps1`):** `11 passed, 0 failed` (temp SQLite + test-only mock mode + live-mode unconfigured check).
- **Live Neon PostgreSQL:** Connected and seeded (`7` synthetic customers, `11` tickets).
- **Live Hindsight Cloud:** `9/9` curated memories synced (`0` errors); `Rahul` recall returned `8` observations; `Ananya` isolation check confirmed `leaked_rahul=False`.
- **Live Groq LLM:** `openai/gpt-oss-120b` verified (`status=ok`).
- **Frontend build:** `tsc --noEmit` (`0` errors) and `next build` exited with code `0` across all 12 routes.

---

## Known Limitations

- All seeded customers, tickets, and analytics charts are synthetic demonstration data.
- Sliding-window rate limiter is in-memory (move to Redis/gateway for multi-replica deployments).
- `next@15.1.7` carries advisory `CVE-2025-66478` — upgrade to a patched 15.x release before production deployment.
- Demo video voiceover uses neural TTS (`en-US-AvaMultilingualNeural` via `edge-tts`).
- Event compliance: download and usage of [Band AI desktop](https://www.band.ai) must be completed locally by participants.
