"use client";

import React, { useEffect, useState } from "react";
import { BrainCircuit, Plus, Search, ShieldCheck, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { HindsightStatusBadge } from "@/components/Badges";
import { apiFetch } from "@/lib/api";
import type { Customer, RecalledMemory } from "@/lib/types";

interface InteractionLog {
  id: string;
  interaction_type: string;
  summary: string;
  source: string;
  hindsight_status: string;
  recalled_count: string;
  created_at: string;
}

export default function MemoryInspectorPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [query, setQuery] = useState("PDF upload troubleshooting reinstall preferences");
  const [recalled, setRecalled] = useState<RecalledMemory[]>([]);
  const [status, setStatus] = useState("idle");
  const [mode, setMode] = useState("live");
  const [errorMsg, setErrorMsg] = useState("");
  const [bankId, setBankId] = useState("");
  const [logs, setLogs] = useState<InteractionLog[]>([]);

  const [newContent, setNewContent] = useState("");
  const [newCategory, setNewCategory] = useState("file_uploads");
  const [newOutcome, setNewOutcome] = useState("observed");
  const [retainNotice, setRetainNotice] = useState("");

  useEffect(() => {
    apiFetch<Customer[]>("/api/customers").then((list) => {
      setCustomers(list);
      if (list.length > 0) {
        const rahul = list.find((c) => c.id === "cust-rahul-sharma") || list[0];
        setCustomerId(rahul.id);
        setBankId(rahul.hindsight_bank_id);
      }
    });
  }, []);

  useEffect(() => {
    if (!customerId) return;
    const cust = customers.find((c) => c.id === customerId);
    if (cust) setBankId(cust.hindsight_bank_id);
    apiFetch<InteractionLog[]>(`/api/memory/interactions/${customerId}`)
      .then(setLogs)
      .catch(() => setLogs([]));
  }, [customerId, customers]);

  const runRecall = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!customerId || !query.trim()) return;
    setErrorMsg("");
    try {
      const resp = await apiFetch<{
        status: string;
        mode: string;
        bank_id: string;
        error?: string;
        results: RecalledMemory[];
      }>("/api/memory/recall", {
        method: "POST",
        body: JSON.stringify({ customer_id: customerId, query: query.trim() }),
      });
      setStatus(resp.status);
      setMode(resp.mode);
      setBankId(resp.bank_id);
      setRecalled(resp.results || []);
      if (resp.error) setErrorMsg(resp.error);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Recall failed.");
    }
  };

  const runRetain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId || !newContent.trim()) return;
    setRetainNotice("");
    try {
      const res = await apiFetch<{ retained: boolean; status: string; document_id?: string; redactions_applied?: number; error?: string }>(
        "/api/memory/retain",
        {
          method: "POST",
          body: JSON.stringify({
            customer_id: customerId,
            category: newCategory,
            outcome: newOutcome,
            content: newContent.trim(),
            source: "human_agent",
          }),
        }
      );
      if (res.retained) {
        setRetainNotice(
          `Retained in Hindsight (doc: ${res.document_id}, secrets redacted: ${res.redactions_applied ?? 0}).`
        );
        setNewContent("");
        await runRecall();
      } else {
        setRetainNotice(`Retain NOT completed (${res.status}): ${res.error || "Check Hindsight configuration."}`);
      }
      apiFetch<InteractionLog[]>(`/api/memory/interactions/${customerId}`).then(setLogs);
    } catch (err) {
      setRetainNotice(err instanceof Error ? err.message : "Retain failed.");
    }
  };

  const deleteBank = async () => {
    if (!customerId || !confirm(`Delete ALL memories in isolated bank ${bankId}?`)) return;
    const res = await apiFetch<{ status: string; detail: string }>(`/api/memory/customer/${customerId}`, {
      method: "DELETE",
    });
    setRetainNotice(`Deletion result (${res.status}): ${res.detail}`);
    setRecalled([]);
  };

  return (
    <AppShell
      title="Hindsight Memory Inspector"
      subtitle="Inspect real memories retained and recalled per isolated customer bank — zero cross-customer leakage."
      actions={<HindsightStatusBadge status={status} mode={mode} />}
    >
      <div className="mb-6 grid gap-5 lg:grid-cols-3">
        {/* Selector + Recall */}
        <div className="card p-5 lg:col-span-2 space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex-1 min-w-[220px]">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Select Customer (Isolated Bank)
              </label>
              <select className="input" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {c.company || c.email}
                  </option>
                ))}
              </select>
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              <span className="flex items-center gap-1 font-semibold">
                <ShieldCheck className="h-3.5 w-3.5" /> Isolated Bank ID
              </span>
              <code className="text-[11px]">{bankId || "—"}</code>
            </div>
          </div>

          <form onSubmit={runRecall} className="flex flex-wrap gap-2">
            <input
              className="input flex-1 min-w-[240px]"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Recall query (e.g. failed troubleshooting, preferences)..."
            />
            <button type="submit" className="btn-primary">
              <Search className="h-4 w-4" /> Recall Memories
            </button>
          </form>

          {errorMsg && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {errorMsg}
            </div>
          )}

          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
              Retrieved Memories ({recalled.length})
            </h3>
            <div className="space-y-2.5">
              {recalled.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                  Run a recall query above to inspect real memories stored in Hindsight for this customer.
                </div>
              ) : (
                recalled.map((m, idx) => (
                  <div key={idx} className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 text-xs">
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                      <span className="badge bg-emerald-100 text-emerald-800 uppercase">{m.memory_type}</span>
                      {m.occurred_at && <span className="text-[11px] text-slate-500">{m.occurred_at}</span>}
                    </div>
                    <p className="text-sm text-slate-900 leading-relaxed">{m.text}</p>
                    <p className="mt-1.5 text-[11px] text-slate-600">
                      <strong>Why retrieved:</strong> {m.relevance_reason}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Manual Retain + Delete Control */}
        <div className="space-y-5">
          <form onSubmit={runRetain} className="card p-5 space-y-3">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Plus className="h-4 w-4 text-indigo-600" /> Retain New Memory
            </h3>
            <p className="text-[11px] text-slate-500">
              Secrets, tokens, passwords, and card numbers are automatically redacted before Hindsight retention.
            </p>
            <select className="input" value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
              <option value="file_uploads">file_uploads</option>
              <option value="technical_errors">technical_errors</option>
              <option value="billing_payments">billing_payments</option>
              <option value="preferences">preferences</option>
              <option value="login_auth">login_auth</option>
            </select>
            <select className="input" value={newOutcome} onChange={(e) => setNewOutcome(e.target.value)}>
              <option value="observed">observed</option>
              <option value="worked">worked</option>
              <option value="failed">failed</option>
              <option value="confirmed_fact">confirmed_fact</option>
              <option value="escalated">escalated</option>
            </select>
            <textarea
              className="input"
              rows={4}
              placeholder="e.g. Confirmed Rahul's 14 MB PDF triggers HTTP 413 behind proxy timeout."
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              required
            />
            <button type="submit" className="btn-primary w-full">
              <BrainCircuit className="h-4 w-4" /> Retain to Hindsight
            </button>
            {retainNotice && (
              <p className="rounded bg-indigo-50 p-2 text-xs text-indigo-900">{retainNotice}</p>
            )}
          </form>

          <div className="card border-rose-200 p-5">
            <h3 className="text-sm font-bold text-rose-900">Retention & Deletion Control</h3>
            <p className="mt-1 text-xs text-slate-600">
              Remove this customer&apos;s isolated Hindsight memory bank without affecting any other customer.
            </p>
            <button onClick={deleteBank} className="mt-3 btn-secondary w-full text-rose-700 border-rose-200 hover:bg-rose-50">
              <Trash2 className="h-4 w-4" /> Delete Bank
            </button>
          </div>
        </div>
      </div>

      {/* Interaction Audit */}
      <div className="card overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-sm font-bold text-slate-900">Recent Memory Interactions Log</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {logs.length === 0 ? (
            <p className="p-5 text-xs text-slate-500">No logged interactions for this customer yet.</p>
          ) : (
            logs.map((l) => (
              <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs">
                <div>
                  <span className="font-semibold text-slate-900">{l.interaction_type}</span>
                  <p className="text-slate-600">{l.summary}</p>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <span className="badge bg-slate-100 text-slate-700">{l.hindsight_status}</span>
                  <span>recalled: {l.recalled_count}</span>
                  <span>{new Date(l.created_at).toLocaleString()}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}
