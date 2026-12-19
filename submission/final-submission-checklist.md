# Final Submission Checklist — SupportMemory AI

## Application & Infrastructure
- [x] Full-stack codebase created (Next.js + FastAPI + SQLAlchemy + Neon PostgreSQL)
- [x] Real Hindsight SDK integration (`hindsight-client`: `retain`, `recall`, `reflect`)
- [x] Groq LLM integration (`openai/gpt-oss-120b` default, configurable fallback)
- [x] Security: JWT auth, bcrypt, secret redaction, prompt-injection guard, rate limiter, audit logs
- [x] Customer management, ticket lifecycle, history timeline, memory inspector, analytics, briefings
- [x] Live Before-vs-After memory comparison view
- [ ] **User Action:** Add live `DATABASE_URL` (Neon), `GROQ_API_KEY`, and `HINDSIGHT_API_KEY` to `.env`
- [ ] **User Action:** Run `.\scripts\init-db.ps1 -SyncHindsight` against live Neon + Hindsight Cloud
- [ ] **User Action:** Download & use **Band AI desktop** (`https://www.band.ai`) — marked required in the event PDF

## Deliverables
- [x] `README.md` with setup, architecture, demo flow, limitations
- [x] Technical docs in `docs/`
- [x] Article draft in `submission/technical-article.md` (verified: no mention of forbidden event term; includes all 3 SEO links)
- [x] LinkedIn post draft in `submission/social-media-post.md` (<800 chars, verified: no mention of forbidden event term)
- [x] Video script & thumbnail prompt in `submission/demo-video-script.md`
- [x] Hindsight explanation in `submission/hindsight-explanation.md`
- [ ] **User Action:** Replace `[YOUR_NAME]` and `[GITHUB_REPO_URL]` placeholders
- [ ] **User Action:** Add real screenshots, publish article, submit Reddit link post, publish LinkedIn post + Hindsight first comment + tag Code.in, record & upload public YouTube demo video
- [ ] **User Action:** Verify exact deadline & solo/team rules on the official Devnovate event portal
