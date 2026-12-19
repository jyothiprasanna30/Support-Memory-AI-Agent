# Video Demo Script & YouTube Titles (2–5 Minutes)

**Presenter:** `[YOUR_NAME]`  
**Target Length:** ~3 minutes (1080p screen recording + voiceover)  
**Upload:** Public YouTube video with 16:9 thumbnail (never Google Drive only)

## 5 Title Ideas
1. I Stopped My Support AI From Repeating Failed Fixes (Using Hindsight Memory)
2. Before vs After: Giving a Customer Support Agent Real Persistent Memory
3. How I Built SupportMemory AI With Hindsight, Groq, and Neon Postgres
4. Why Stateless Support Chatbots Fail (And How Agent Memory Fixes It)
5. Building a Support Agent That Remembers Every Ticket With Hindsight

## Script & Screen Cues

### 1. Quick Intro (0:00–0:30)
- **Screen:** Landing page (`/`) → switch to Dashboard (`/dashboard`).
- **Narration:** "Hey everyone, I'm `[YOUR_NAME]`, and I built SupportMemory AI. Most support chatbots forget everything the moment a ticket closes. SupportMemory AI uses Hindsight by Vectorize, Groq, and Neon PostgreSQL to remember each customer's history, what worked, and what already failed."

### 2. The Problem (0:30–1:00)
- **Screen:** Open `/assistant`, select **Rahul Sharma**, type `"The upload problem is still happening."`, highlight the **BEFORE MEMORY** panel after clicking **Run Before vs After Memory**.
- **Narration:** "Here is a realistic synthetic customer, Rahul Sharma. Across two tickets, we already confirmed smaller PDFs work and reinstalling the app failed. Watch the left side—without memory, the agent has no idea and asks generic questions from scratch."

### 3. Live Demo — Retain, Recall, Reflect (1:00–2:30)
- **Screen:**
  1. Highlight the **AFTER MEMORY** panel showing recalled Hindsight items.
  2. Open `/memory`, show `bank_id: supportmemory-customer-cust-rahul-sharma`, run a recall query.
  3. Switch dropdown to **Ananya Verma**, query `"PDF upload reinstall"` to show zero cross-customer leakage.
  4. Show `backend/app/hindsight/service.py` (redaction + `retain` / `recall` / `reflect`) and `backend/app/agents/support_agent.py`.
  5. Click **Prepare Complete Support Briefing** for Rahul.
- **Narration:** "Now look at the right side with Hindsight enabled. It recalls both facts from Rahul's isolated bank, skips reinstall advice, and recommends checking upload timeouts and chunked limits. In the Memory Inspector, switching to Ananya Verma proves banks never leak. And `reflect()` turns the whole timeline into an instant specialist briefing."

### 4. Wrap Up & Key Takeaway (2:30–3:00)
- **Screen:** Show `/tickets/tkt-ananya-001` (human escalation banner) and end on `/`.
- **Narration:** "The biggest takeaway for me was keeping relational state in Neon Postgres while letting Hindsight handle contextual memory—and redacting secrets plus blocking prompt injections *before* calling `retain()`. Check out the repo link in the description."

## Thumbnail Prompt (16:9)
> Generate a high-contrast 16:9 YouTube tech thumbnail. Split screen: left side labeled "NO MEMORY" in muted red showing a frustrated chatbot asking "Try reinstalling?" again; right side labeled "WITH HINDSIGHT" in glowing emerald showing a sharp AI support timeline remembering "2MB PDF Worked" and "Reinstall Failed". Bold modern sans-serif text: "AI THAT NEVER FORGETS". Clean dark navy background, crisp SaaS aesthetic.
