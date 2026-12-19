# Standalone Explanation: How SupportMemory AI Uses Hindsight

## 1. Why Stateless Chatbots Fall Short
A stateless support chatbot only inspects the current conversation window. When a customer returns days later, the bot has forgotten confirmed environment details, partial workarounds, and failed troubleshooting steps—forcing repetition and lowering trust.

## 2. What Information Is Retained
Only sanitized, support-relevant facts:
- Issue category & ticket reference (`ticket_id`).
- Confirmed outcomes (e.g., smaller PDF `< 2 MB` succeeded).
- Failed troubleshooting steps (e.g., reinstalling on Windows 11 did not fix the crash).
- Customer preferences (e.g., prefers concise email updates).
- Product environment (app version, OS, browser).
- Escalation state (e.g., unresolved billing dispute awaiting Finance).

Passwords, API keys, bearer tokens, OTPs, and card numbers are redacted **before** calling Hindsight. Prompt-injection payloads are blocked from retention.

## 3. How Hindsight Stores, Recalls, and Reflects
- **Retain:** `client.retain(...)` stores structured entries with `document_id`, `tags`, and `metadata` inside an isolated `bank_id`.
- **Recall:** `client.recall(...)` uses Hindsight's multi-strategy retrieval before generating a support response or populating the Memory Inspector.
- **Reflect:** `client.reflect(...)` synthesizes cross-ticket briefings covering history, worked steps, failed steps, unresolved issues, and next actions.

## 4. Customer Memory Isolation
Every customer maps to a unique bank ID: `<HINDSIGHT_BANK_PREFIX>-<customer_id>`. Ticket ownership is verified (`403` on mismatch), and recall adds a defense-in-depth `metadata.customer_id` check.

## 5. Graceful Failure Handling
Default mode is `HINDSIGHT_MODE=live`. If Hindsight is unconfigured, times out, or errors, SupportMemory AI reports the exact status (`unconfigured` / `timeout` / `error`) and falls back transparently without fabricating memories.
