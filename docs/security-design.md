# Security Design — SupportMemory AI

- **Authentication:** JWT Bearer tokens (`PyJWT`) with `bcrypt` password hashing (12 rounds). Protected API routes enforce `Depends(get_current_user)`.
- **Customer Data & Memory Isolation:**
  - Every customer gets a unique `hindsight_bank_id` derived via `sanitize_bank_id(prefix, customer_id)`.
  - API verifies `ticket.customer_id == payload.customer_id` (returns `403 Forbidden` on mismatch).
  - Hindsight `recall()` validates `metadata.customer_id` as a defense-in-depth guard.
- **Secret Redaction Before Retention:** `redact_sensitive_info()` masks Groq keys (`gsk_...`), Hindsight keys (`hsk_...`), generic API keys (`sk-...`), passwords, bearer tokens, credit-card-like numbers, and OTP/CVV mentions before LLM calls and before `hindsight.retain()`.
- **Prompt Injection Defense:** `detect_prompt_injection()` flags override/jailbreak/exfiltration attempts. Flagged messages are marked untrusted in the prompt, logged in `security_warnings`, and **blocked from retention in Hindsight** so memory cannot be poisoned.
- **Rate Limiting:** Sliding-window in-memory rate limiter (`RATE_LIMIT_PER_MINUTE`) protects AI agent endpoints.
- **Audit Logging:** Every customer creation, ticket mutation, agent reply, manual memory retain, demo seed, and bank deletion is logged to `audit_logs`.
- **Safe Fallbacks:** Missing secrets or upstream errors never leak stack traces with credentials and never fabricate memories.
