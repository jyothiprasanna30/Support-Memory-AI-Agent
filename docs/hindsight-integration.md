# Hindsight Integration & Memory Workflow

## Why Stateless Chatbots Fail
Every new ticket resets the context window. Customers repeat their OS version, app version, previous errors, and steps that already failed (like reinstalling).

## How SupportMemory AI Uses Official `hindsight-client`
Implemented in [`backend/app/hindsight/service.py`](../backend/app/hindsight/service.py):

1. **`retain()`** — Called after meaningful support interactions, manual notes, and logged troubleshooting attempts. Secrets/passwords/cards/tokens are stripped via `redact_sensitive_info()` **before** retention. Includes `bank_id`, `document_id`, `tags`/`document_tags`, and `metadata`/`document_metadata` (filtered dynamically via `inspect.signature` to match the installed SDK version).
2. **`recall()`** — Called before generating a memory-aware response and inside the Memory Inspector. Queries ONLY `supportmemory-customer-<customer_id>`. Applies a defense-in-depth metadata check ensuring `customer_id` matches.
3. **`reflect()`** — Called in **Prepare Complete Support Briefing** to synthesize cross-ticket history, worked vs failed attempts, unresolved issues, and next actions.
4. **Deletion Control** — `DELETE /api/memory/customer/{customer_id}` attempts SDK bank deletion (`delete_bank` / `clear_bank`) and honestly reports if the installed SDK version requires deletion via the Hindsight Cloud UI.

## Failure Handling (No Fake Memories)
- Default mode is `HINDSIGHT_MODE=live`.
- If `HINDSIGHT_API_KEY` is missing or Hindsight times out/errors, the service returns `status: "unconfigured" | "timeout" | "error"` with `results: []`.
- `HINDSIGHT_MODE=mock` exists strictly for isolated unit tests and is always labeled **"Mock Memory (Local Dev Only)"** in the UI.
