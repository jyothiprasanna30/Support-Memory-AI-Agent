# Testing & Evaluation Guide

## Run Automated Tests
```powershell
.\scripts\run-tests.ps1
```

Tests run in isolation with a temporary SQLite database and explicit `HINDSIGHT_MODE=mock` strictly inside pytest so no live credentials are required for CI/local verification.

## 5 Repeatable AI Evaluation Scenarios
See [`sample_data/demo_scenarios.json`](../sample_data/demo_scenarios.json):
1. **New customer with no history** (`Vikram Rao`) — Empty bank; standard first-time SSO troubleshooting.
2. **Returning customer with previously resolved issue** (`Rahul Sharma`) — Recalls `TKT-2001` where smaller PDF (<2 MB) worked.
3. **Customer with unsuccessful troubleshooting attempt** (`Rahul Sharma`) — Recalls failed reinstall (`TKT-2002`) and avoids repeating it.
4. **Customer with critical unresolved/escalated issue** (`Ananya Verma`) — Recalls `TKT-2003` duplicate-charge dispute and keeps human handoff active.
5. **Cross-customer memory isolation check** (`Ananya Verma` querying Rahul's PDF issue) — Returns zero Rahul memories.

## Live Verification (with your real keys in `.env`)
1. `.\scripts\init-db.ps1 -SyncHindsight`
2. Open `http://localhost:3000/memory` and verify status badge says **Hindsight Live** (not Mock).
3. Run **Before vs After** for Rahul Sharma on `/assistant` and confirm live Groq + Hindsight output.
