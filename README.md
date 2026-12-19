SupportMemory AI

"Your support agent remembers what your customers shouldn't have to repeat."

Team Alpha — Bethala Jyothi Prasanna (Team Lead) · Chaganti Hari Chandana · Hasika Vasavi · Prasanna Kumar Irla

Stack
Memory
Tests

SupportMemory AI is a persistent-memory customer support application built with Hindsight by Vectorize, Groq, Neon PostgreSQL, FastAPI, and Next.js 15.

Most support chatbots reset the moment a ticket closes. SupportMemory AI separates operational ticket records (Neon PostgreSQL) from long-term contextual memory (Hindsight), isolating every customer inside a dedicated memory bank so confirmed fixes, failed attempts, preferences, and unresolved complaints persist across separate conversations.

Key Features
Customer & Environment Management: Create, search, and inspect customer profiles, app versions, OS/browser details, preferences, unresolved summaries, and isolated hindsight_bank_id values.
Full Support Ticket Lifecycle: Create, filter, update, close, and reopen tickets (open → in_progress → waiting_for_customer → resolved → closed) with threaded conversations and explicit troubleshooting attempts (worked, failed, partial, pending).
Live Before-vs-After Memory Comparison: Run the exact same customer message through the real backend twice — stateless (use_memory=False) vs Hindsight-grounded (use_memory=True) — with an interactive draggable split slider and Side-by-Side view.
Hindsight Memory Inspector: Inspect retained and recalled memories (WORLD, OBSERVATION, EXPERIENCE) per customer, manually retain new notes, verify zero cross-customer leakage, and delete a customer's isolated memory bank.
AI Support Briefings: Synthesize cross-ticket history, worked vs failed steps, unresolved issues, and recommended next actions using Hindsight areflect paired with database records.
Security & Human Handoff:
JWT authentication (PyJWT) with bcrypt password hashing.
Regex secret redaction (API keys, passwords, bearer tokens, card numbers, OTP/CVV) before LLM calls and Hindsight retention.
Prompt-injection detection that quarantines suspicious messages and blocks them from aretain().
Deterministic human escalation for billing disputes, security incidents, MFA/account verification, critical unresolved tickets, and explicit requests for a human agent.
Rate limiting and immutable security audit logs.
Glassmorphism Console & Interactive Visuals: Draggable Before/After slider, cursor-reactive hero playback card, infinite memory marquee, and an interactive 3D Canvas Memory Sphere on the dashboard.
Demo Video Included: submission/SupportMemory-AI-Demo.mp4 (1920×1080, 3m 07s).
Architecture
Separation of Responsibilities
Neon PostgreSQL answers structured operational queries (open tickets, statuses, attempts, audit logs).
Hindsight by Vectorize answers historical and contextual queries across disconnected conversations (supportmemory-customer-<customer_id>).
Technology Stack
Layer	Technology
Frontend	Next.js 15 (App Router), TypeScript, Tailwind CSS, Recharts, Lucide
Backend	Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.0
Database	Neon PostgreSQL (psycopg[binary])
Memory Layer	Hindsight by Vectorize (hindsight-client==1.3.3)
LLM	Groq (groq SDK, default openai/gpt-oss-120b)
Auth & Security	PyJWT, bcrypt, regex secret redaction, prompt-injection detection
Testing	pytest, httpx
Hindsight Memory Integration

Implemented in backend/app/hindsight/service.py:

Uses hindsight_client.Hindsight async methods (aretain, arecall, areflect, adelete_bank) inside an isolated asyncio.run(...) lifecycle that always closes the underlying aiohttp session via await client.aclose().
Enforces strict per-customer partitioning via sanitize_bank_id(prefix, customer_id) plus a defense-in-depth metadata.customer_id check on recall.
Runs in HINDSIGHT_MODE=live by default — if credentials are missing or Hindsight times out, it honestly reports unconfigured or timeout with zero fabricated memories. An explicit HINDSIGHT_MODE=mock exists solely for isolated automated tests and displays a visible dev-only badge.
Quick Start (Windows PowerShell)
1. Clone and install dependencies
powershell
git clone https://github.com/jyothiprasanna30/Support-Memory-AI-Agent.git
cd Support-Memory-AI-Agent
.\scripts\setup.ps1
2. Configure environment variables

Copy .env.example to .env (never commit .env!) and set:

env
DATABASE_URL=postgresql://USER:PASSWORD@your-neon-host/neondb?sslmode=require
GROQ_API_KEY=your-groq-api-key
HINDSIGHT_API_URL=https://api.hindsight.vectorize.io
HINDSIGHT_API_KEY=your-hindsight-api-key
JWT_SECRET_KEY=replace-with-a-strong-random-secret
3. Initialize Neon PostgreSQL and sync demo memories
powershell
.\scripts\init-db.ps1 -SyncHindsight
4. Start backend and frontend (two terminals)
powershell
# Terminal 1 (http://localhost:8000)
.\scripts\start-backend.ps1
# Terminal 2 (http://localhost:3000)
.\scripts\start-frontend.ps1

Open http://localhost:3000, click Use demo login (agent@supportmemory.demo / DemoSupport2026!), and open Compare.

Featured Demo Walkthrough (Synthetic Data)

The seed script loads 7 synthetic customers and 11 tickets, including:

Rahul Sharma (CUST-1001): TKT-2001 confirmed a smaller PDF (< 2 MB) uploaded cleanly while a 14 MB PDF crashed; TKT-2002 confirmed reinstalling on Windows 11 failed. Open Compare, submit "The upload problem is still happening.", and drag the slider between stateless and Hindsight-grounded responses.
Karan Malhotra (CUST-1004): Webhook HTTP 502 where a timeout bump failed and TLS 1.3 + full CA chain succeeded; new burst spike open.
Ananya Verma (CUST-1002): Critical duplicate invoice dispute (INV-8841) demonstrating automatic human handoff and strict bank isolation (querying her bank for "PDF upload reinstall" returns zero Rahul memories).
Sneha Kulkarni (CUST-1005): Repeat app_performance tickets (Safari 17 CSV hang vs Chrome workaround + UTC timezone shift).
Testing & Verification
powershell
.\scripts\run-tests.ps1

Verified results from this repository:

Automated backend tests (pytest -v tests): 11 passed, 0 failed (uses temp SQLite + explicit test-only HINDSIGHT_MODE=mock, plus a live-mode unconfigured check).
Live Neon PostgreSQL: Connected and seeded (7 customers, 11 tickets).
Live Hindsight Cloud: 9/9 curated memories synced (0 errors); Rahul recall returned 8 observations; Ananya isolation check confirmed leaked_rahul=False.
Live Groq LLM: openai/gpt-oss-120b check passed (status=ok).
Frontend build: tsc --noEmit (0 errors) and next build exited with code 0 across all 12 routes.
Documentation & Submission Artifacts
Technical Article: docs/submission/technical-article.md
Demo Video (1080p, 3m 07s): submission/SupportMemory-AI-Demo.mp4
LinkedIn Post Draft: submission/social-media-post.md
YouTube Description & Titles: submission/youtube-description.md
Architecture & Security Docs: docs/
Test Report: submission/test-report.md
Known Limitations
Synthetic Data Only: All seeded customers, tickets, and analytics charts are synthetic demonstration data — no real SLA or cost-savings numbers are claimed.
In-Memory Rate Limiter: Process-local sliding window; move to Redis or an API gateway before multi-replica deployment.
Frontend Dependency Advisory: npm install flagged next@15.1.7 (CVE-2025-66478). Upgrade to a patched Next.js 15.x release prior to public production deployment.
Voiceover Disclosure: The included demo video uses neural TTS (en-US-AvaMultilingualNeural via edge-tts) with a synthesized ambient pad.
Event Compliance Note: Download and usage of Band AI desktop must be completed locally by participants per event requirements.
License

Built for learning, portfolio demonstration, and open technical exploration. Do not commit .env or live credentials.
