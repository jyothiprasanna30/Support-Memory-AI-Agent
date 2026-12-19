# Demo Script — Live Walkthrough (Rahul Sharma)

**Duration:** ~3 minutes  
**Data notice:** All customers and tickets are synthetic demonstration data.

1. **Problem Setup (0:00–0:35)** — Open `/` landing page and `/customers/cust-rahul-sharma`. Explain: Rahul reported PDF upload crashes across two tickets. `TKT-2001` confirmed smaller PDFs (<2 MB) worked; `TKT-2002` confirmed reinstalling FAILED.
2. **BEFORE vs AFTER Memory (0:35–1:45)** — Open `/assistant`, select **Rahul Sharma**, enter `"The upload problem is still happening."`, and click **Run Before vs After Memory**. Point out how the left pane (stateless) asks generic questions, while the right pane recalls TKT-2001 + TKT-2002 from Hindsight and avoids repeating reinstall advice.
3. **Memory Inspector (1:45–2:20)** — Open `/memory`. Show Rahul's isolated `bank_id`, run a recall query, then switch to **Ananya Verma** and query `"PDF upload reinstall"` to prove zero cross-customer memory leakage.
4. **Support Briefing & Human Escalation (2:20–3:00)** — Click **Prepare Complete Support Briefing** for Rahul (Hindsight `reflect`), then show Ananya's flagged critical billing dispute (`TKT-2003`) demonstrating human handoff.
