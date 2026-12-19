# Automated Verification & Test Report — SupportMemory AI

## 1. Backend Automated Tests (`pytest`)
- **Command:** `.\.venv\Scripts\python.exe -m pytest -v tests`
- **Database used in tests:** Isolated temporary SQLite database
- **Hindsight mode in tests:** Explicit `HINDSIGHT_MODE=mock` strictly inside pytest (`test_live_mode_honestly_reports_unconfigured` explicitly verifies `HINDSIGHT_MODE=live`)
- **Groq LLM in tests:** Empty `GROQ_API_KEY` to deterministically verify controlled honest fallback
- **Result:** **11 passed, 0 failed, 1 warning (10.20s)**

Passed tests:
1. `test_health_endpoint_exposes_no_secrets` — PASSED
2. `test_protected_endpoint_requires_auth` — PASSED
3. `test_customer_crud_and_search` — PASSED
4. `test_ticket_lifecycle_and_messages` — PASSED
5. `test_customer_memory_isolation` — PASSED
6. `test_before_after_memory_compare` — PASSED
7. `test_human_escalation_and_prompt_injection_guard` — PASSED
8. `test_cross_customer_ticket_access_blocked` — PASSED
9. `test_secret_redaction_before_retain` — PASSED
10. `test_analytics_and_briefing` — PASSED
11. `test_live_mode_honestly_reports_unconfigured` — PASSED

## 2. Installed `hindsight-client` SDK Verification
- **Installed version:** `hindsight-client==1.3.3`
- Verified real method signatures: `Hindsight.__init__(base_url, api_key, timeout, ...)`, `retain(bank_id, content, document_id, metadata, tags, ...)`, `recall(bank_id, query, max_tokens, budget, ...)`, `reflect(bank_id, query, budget, ...)`, and `delete_bank`.

## 3. Frontend Production Build (`Next.js`)
- **Command:** `npm run build --prefix frontend`
- **Result:** **Exited with code 0** — compiled, linted, type-checked, and generated all 12 routes (`/`, `/analytics`, `/assistant`, `/customers`, `/customers/[id]`, `/dashboard`, `/login`, `/memory`, `/settings`, `/tickets`, `/tickets/[id]`, `/_not-found`).
- **Known npm advisory:** `npm install` reported `next@15.1.7` has CVE-2025-66478 (and 2 high / 1 critical npm audit notices). Upgrade Next.js to a patched 15.x release before production deployment.

## 4. Content Guide Checks
- Forbidden event term (`hackathon`): **0 matches** in `submission/technical-article.md` and `submission/social-media-post.md`.
- `submission/social-media-post.md` length: **751 characters** (under 800-character limit).
- `submission/technical-article.md` length: **997 words** (within 800–1,500 word table range).
- Required SEO links present in `submission/technical-article.md`:
  - `https://github.com/vectorize-io/hindsight`
  - `https://hindsight.vectorize.io/`
  - `https://vectorize.io/what-is-agent-memory`

## 5. Live End-to-End Verification (Executed Successfully)
- **Neon PostgreSQL:** `DB_HEALTH: {'status': 'connected', 'dialect': 'postgresql', 'is_neon': True}`
- **Seed & Live Hindsight Sync (`.\scripts\init-db.ps1 -SyncHindsight`):** `hindsight_synced: 4`, `hindsight_errors: 0` (0 unclosed session warnings).
- **Live Hindsight Cloud Recall & Isolation:**
  - `RAHUL_RECALL: ok count=8` — recalled observations including smaller PDF (<2 MB) success vs 14 MB crash and Web App v4.8.2.
  - `ANANYA_RECALL: ok count=8 leaked_rahul=False` — zero cross-customer leakage.
- **Live Groq LLM:** `model=openai/gpt-oss-120b status=ok has_reply=True`
- **Still pending user action:** Download & use **Band AI desktop** (`https://www.band.ai`).
