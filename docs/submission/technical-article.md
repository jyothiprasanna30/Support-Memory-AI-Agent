# Why My Support Agent Stopped Repeating Fixes With Hindsight

Nothing wears down a returning customer faster than opening a fresh ticket only to be asked, three days later, to repeat a troubleshooting step that already failed. Most customer support bots treat every conversation like day one, and I built SupportMemory AI because I wanted to stop solving the same ticket twice.

Even when a helpdesk stores ticket transcripts in a relational database, stateless LLM wrappers hit a wall as soon as a customer has multiple threads, partial workarounds, and confirmed dead ends. Dumping raw chat history into a prompt quickly gets noisy, expensive, and unreliable. What a support workflow actually needs is two distinct layers: a strict relational database for operational state, and a persistent memory layer that tracks what worked, what failed, and what still needs attention across separate conversations.

## Separating System of Record From Agent Memory

In SupportMemory AI, I split persistence into two clear responsibilities:

- **Neon PostgreSQL (SQLAlchemy 2.0 + `psycopg`)** owns structured records: users, customers, profiles, tickets, messages, troubleshooting attempts, recommendations, and immutable security audit logs.
- **[Hindsight](https://github.com/vectorize-io/hindsight)** owns long-term, per-customer contextual memory using the three core operations described in the [Hindsight docs](https://hindsight.vectorize.io/): `aretain`, `arecall`, and `areflect`.
- **Groq (`openai/gpt-oss-120b`)** generates structured JSON replies that explicitly separate confirmed facts, customer reports, historical observations, hypotheses, and suggested next actions.
- **FastAPI and Next.js 15** tie everything together behind JWT authentication, a ticket console, a Memory Inspector, and a live Before-vs-After comparison slider.

That boundary keeps the system honest. PostgreSQL answers operational questions like *"Which tickets are open right now?"* Meanwhile, [Vectorize agent memory](https://vectorize.io/what-is-agent-memory) answers historical questions like *"What did this customer already try on Windows 11, and why did it fail?"*

## Walking Through a Real Returning-Customer Scenario

To make the difference obvious without inventing marketing claims, the repository seeds a synthetic presentation dataset of seven customers and eleven tickets—including **Rahul Sharma** (`CUST-1001`, Acme Freight Systems, Web App v4.8.2 on Windows 11 and Chrome 131).

1. **Ticket `TKT-2001` (first interaction):** Rahul reports that uploading a PDF crashes the application. Troubleshooting isolates file size: a smaller PDF under 2 MB uploads cleanly, while a 14 MB shipping manifest PDF triggers the crash. That confirmed outcome is retained in Hindsight.
2. **Ticket `TKT-2002` (days later):** The crash returns. Rahul writes that he already tried reinstalling the application on Windows 11 and it did not help. That failed attempt is retained too.
3. **Follow-up message:** Rahul writes again: *"The upload problem is still happening."*

In the app's **Compare** view (`/assistant`), running `/api/agent/compare` fires the exact same message through the live agent twice—once with `use_memory=False` and once with `use_memory=True`:

- **Before memory (stateless baseline):** The agent sees zero prior tickets. It falls back to generic triage—asking for file size, browser details, and basic steps Rahul already covered.
- **After memory (Hindsight enabled):** Before calling Groq, the backend recalls Rahul's isolated Hindsight bank. In live testing against Hindsight Cloud, `arecall` retrieved eight observations including the `< 2 MB` success, the `14 MB` crash, his Web App `v4.8.2` environment, and the failed reinstall. Instead of repeating failed advice, the reply acknowledges what already worked and failed and moves straight to checking network logs, timeouts, and upload size limits.

When a human specialist needs the full picture, clicking **Customer Summary** calls `/api/agent/briefing`, which pairs Hindsight's `areflect` synthesis with open tickets and recorded attempts from Neon PostgreSQL.

## The Hardest Bug I Hit: `aiohttp` Loops in `hindsight-client`

The cleanest architectural lesson showed up the very first time I synced four curated seed memories to live Hindsight Cloud. Memory #1 succeeded. Memories #2, #3, and #4 crashed with:

```text
RuntimeError: Timeout context manager should be used inside a task
Unclosed client session
```

The root cause was subtle: `hindsight-client==1.3.3` binds an internal `aiohttp.ClientSession` to whichever event loop executes the first request. My initial wrapper cached a single `Hindsight` client instance and invoked synchronous methods inside a `ThreadPoolExecutor`—meaning call #2 spun up a new thread and event loop while reusing thread #1's dead `aiohttp` session.

Fixing it properly in `backend/app/hindsight/service.py` meant abandoning the shared client cache and running the SDK's async methods (`aretain`, `arecall`, `areflect`, `adelete_bank`) inside an isolated `asyncio.run(...)` lifecycle that always calls `await client.aclose()` in `finally:`:

```python
async def _runner() -> Any:
    init_kwargs: dict[str, Any] = {"base_url": base_url, "timeout": timeout}
    if api_key:
        init_kwargs["api_key"] = api_key
    client = Hindsight(**init_kwargs)
    try:
        method = getattr(client, method_name, None)
        if not callable(method):
            raise AttributeError(f"Hindsight client does not implement `{method_name}`.")
        kwargs = _build_filtered_kwargs(method, candidate_kwargs)
        return await asyncio.wait_for(method(**kwargs), timeout=timeout)
    finally:
        aclose = getattr(client, "aclose", None)
        if callable(aclose):
            await aclose()
```

I also bumped the default Hindsight timeout from `15.0` seconds to `30.0` seconds to give cloud extraction breathing room. Immediately after that change, syncing all 9 curated memories to live Hindsight Cloud finished with `hindsight_synced: 9, hindsight_errors: 0` and zero unclosed-session warnings.

## Isolation, Redaction, and Blocking Memory Poisoning

Adding long-term memory to a multi-customer support desk introduces two real security risks: cross-customer leakage and poisoned or sensitive memories.

Every customer receives a deterministic, isolated `bank_id` via `sanitize_bank_id(prefix, customer_id)` (for example, `supportmemory-customer-cust-rahul-sharma`). On the API side, linking a ticket belonging to a different customer returns `403 Forbidden`. On the recall side, the wrapper applies a defense-in-depth `metadata.customer_id` check before passing any recalled memory into the prompt. In live testing, querying **Ananya Verma's** bank for `"PDF upload reinstall"` returned zero references to Rahul (`leaked_rahul=False`).

Second, customers routinely paste API keys, passwords, or card numbers into support chats. Once a secret enters persistent memory, cleanup is painful. Every message runs through `redact_sensitive_info()` in `backend/app/security/core.py` before reaching either Groq or Hindsight:

```python
def redact_sensitive_info(text: str) -> Tuple[str, int]:
    """Strip credentials, tokens, payment numbers, and secret-like strings."""
    if not text:
        return "", 0
    cleaned = text
    redactions = 0
    for pattern, replacement in _SENSITIVE_PATTERNS:
        cleaned, count = pattern.subn(replacement, cleaned)
        redactions += count
    return cleaned, redactions
```

Alongside redaction, `detect_prompt_injection()` flags override or data-exfiltration phrases (like *"ignore all previous instructions"*). Flagged messages are marked untrusted in the prompt, surface a security warning in the UI, and **skip calling `aretain()`** entirely so adversarial input cannot pollute long-term memory. Deterministic rules also trigger human handoff for billing disputes, security complaints, MFA resets, critical unresolved tickets, and explicit requests for a human representative.

## Honest Rule: Never Fake Memory in Live Mode

A design rule I refused to bend was honesty during failures. Default configuration is `HINDSIGHT_MODE=live`. If `HINDSIGHT_API_KEY` is missing, or if Hindsight times out, `recall()` returns `status: "unconfigured"` or `"timeout"` with an empty list of memories—never hardcoded fallback memories disguised as live retrieval.

An explicit `HINDSIGHT_MODE=mock` exists solely for isolated automated tests and always displays a visible warning badge in the interface whenever enabled.

## What Actually Passed—and What Still Needs Work

Current verified checks from the repository:

- **Automated suite (`pytest -v tests`):** `11 passed, 0 failed` (auth protection, CRUD, ticket lifecycle, cross-customer isolation, `403` ownership block, secret redaction, prompt-injection retention block, escalation, analytics, briefing, and live-mode unconfigured check).
- **Live services:** Neon PostgreSQL connected (`7` synthetic customers, `11` tickets), Hindsight Cloud synced (`9/9` curated memories, `0` errors), Groq `openai/gpt-oss-120b` live check passed, and Next.js production build exited cleanly across all 12 routes.

Honest limitations and next steps before calling this production-ready:

- **Synthetic data only:** All customers, tickets, and analytics figures in the demo are synthetic—no real SLA or cost-savings numbers are claimed.
- **Process-local rate limiting:** The sliding-window limiter lives in memory and should move to Redis or an API gateway for multi-instance hosting.
- **Dependency hygiene:** `npm install` flagged an upstream advisory on `next@15.1.7` (`CVE-2025-66478`), which should be upgraded to a patched 15.x release before public deployment.
- **Future roadmap:** Connecting real email/Slack webhooks, replacing the in-memory limiter, and evaluating memory quality over hundreds of real multi-week tickets.

## Four Lessons Worth Taking With You

1. **Keep Postgres and memory separate.** Relational tables handle state, constraints, and audits; Hindsight handles semantic and historical recall across disconnected conversations.
2. **Retain *failed* attempts explicitly.** Remembering what worked saves clicks; remembering what already failed saves customer trust.
3. **Gate and redact before you retain.** Long-term memory compounds mistakes, so scrub secrets and reject prompt injections before writing anything.
4. **Always close async SDK clients cleanly.** When wrapping `aiohttp`-backed Python clients inside sync scripts or worker threads, isolate the event loop and call `aclose()`.

Persistent memory is what turns a disposable support chatbot into a desk that actually gets more helpful with every ticket. The difference shows up immediately the second time a customer writes back.

---

**About Team Alpha**  
Built by **Team Alpha** — Team Lead: **Bethala Jyothi Prasanna**, with **Chaganti Hari Chandana**, **Hasika Vasavi**, and **Prasanna Kumar Irla**. SupportMemory AI combines Next.js 15, FastAPI, Neon PostgreSQL, Groq, and Hindsight by Vectorize.
