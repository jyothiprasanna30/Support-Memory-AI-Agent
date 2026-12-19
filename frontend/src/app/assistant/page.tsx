"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  BrainCircuit,
  Columns2,
  FileText,
  SlidersHorizontal,
  SplitSquareHorizontal,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { HindsightStatusBadge } from "@/components/Badges";
import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";
import { apiFetch } from "@/lib/api";
import type { BriefingResponse, CompareResponse, Customer } from "@/lib/types";

const QUICK_PROMPTS = [
  { label: "Rahul · Upload crash", cust: "cust-rahul-sharma", text: "The upload problem is still happening." },
  { label: "Karan · Webhook 502", cust: "cust-karan-malhotra", text: "We're seeing 502 errors again during our 02:00 IST batch burst." },
  { label: "Ananya · Billing", cust: "cust-ananya-verma", text: "Any update on invoice INV-8841? I was double-charged." },
  { label: "Sneha · CSV dates", cust: "cust-sneha-kulkarni", text: "My CSV dates show UTC instead of IST." },
];

function AssistantInner() {
  const searchParams = useSearchParams();
  const initialCust = searchParams.get("customerId") || "";

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState(initialCust);
  const [message, setMessage] = useState("The upload problem is still happening.");
  const [viewMode, setViewMode] = useState<"slider" | "split">("slider");
  const [compareResult, setCompareResult] = useState<CompareResponse | null>(null);
  const [briefing, setBriefing] = useState<BriefingResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<Customer[]>("/api/customers")
      .then((list) => {
        setCustomers(list);
        if (!customerId && list.length > 0) {
          const rahul = list.find((c) => c.id === "cust-rahul-sharma");
          setCustomerId(rahul ? rahul.id : list[0].id);
        }
      })
      .catch((e) => setError(e.message));
  }, []);

  const runCompare = async () => {
    if (!customerId || !message.trim()) return;
    setBusy(true);
    setError("");
    setBriefing(null);
    try {
      const res = await apiFetch<CompareResponse>("/api/agent/compare", {
        method: "POST",
        body: JSON.stringify({ customer_id: customerId, message: message.trim() }),
      });
      setCompareResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Comparison failed.");
    } finally {
      setBusy(false);
    }
  };

  const runBriefing = async () => {
    if (!customerId) return;
    setBusy(true);
    setError("");
    try {
      const res = await apiFetch<BriefingResponse>("/api/agent/briefing", {
        method: "POST",
        body: JSON.stringify({ customer_id: customerId }),
      });
      setBriefing(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate briefing.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell
      title="Compare"
      subtitle="See how memory changes the reply."
      actions={
        compareResult && (
          <div className="inline-flex rounded-full border border-white/80 bg-white/60 p-0.5 text-xs backdrop-blur-xl">
            <button
              onClick={() => setViewMode("slider")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium transition-all ${
                viewMode === "slider" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Slider
            </button>
            <button
              onClick={() => setViewMode("split")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium transition-all ${
                viewMode === "split" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" /> Side by side
            </button>
          </div>
        )
      }
    >
      {error && (
        <div className="mb-4 rounded-2xl border border-rose-200/80 bg-rose-50/80 px-4 py-2.5 text-sm text-rose-700 backdrop-blur-md">
          {error}
        </div>
      )}

      <div className="card mb-6 space-y-4 p-5">
        <div className="grid gap-3 md:grid-cols-3">
          <select className="input" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <input
            className="input md:col-span-2"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ask as the customer..."
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => {
                if (customers.some((c) => c.id === q.cust)) setCustomerId(q.cust);
                setMessage(q.text);
              }}
              className="rounded-full border border-white/80 bg-white/60 px-3 py-1 text-xs font-medium text-slate-700 backdrop-blur-md transition hover:bg-white"
            >
              {q.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button onClick={runCompare} disabled={busy || !customerId} className="btn-primary rounded-full">
            <SplitSquareHorizontal className="h-3.5 w-3.5" />
            {busy ? "Running…" : "Compare Now"}
          </button>
          <button onClick={runBriefing} disabled={busy || !customerId} className="btn-secondary rounded-full">
            <FileText className="h-3.5 w-3.5" />
            Customer Summary
          </button>
        </div>
      </div>

      {briefing && (
        <div className="card mb-6 p-6 animate-fade-up">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">
              {briefing.customer_name} — Summary
            </h2>
            <HindsightStatusBadge status={briefing.hindsight_status} mode={briefing.memory_mode} />
          </div>
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-700">
            {briefing.briefing_text}
          </pre>
        </div>
      )}

      {compareResult && (
        <div className="space-y-5 animate-fade-up">
          {compareResult.after_memory.escalation_required && (
            <div className="flex items-center gap-2 rounded-2xl border border-rose-200/80 bg-rose-50/80 px-4 py-3 text-xs text-rose-800 backdrop-blur-md">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
              <span><strong>Needs human support:</strong> {compareResult.after_memory.escalation_reason}</span>
            </div>
          )}

          {viewMode === "slider" ? (
            <BeforeAfterSlider
              customerLabel={compareResult.customer_name}
              incomingMessage={compareResult.message}
              recalledCount={compareResult.after_memory.recalled_memories.length}
              beforeBody={compareResult.before_memory.reply}
              beforeTags={["0 memories"]}
              afterBody={compareResult.after_memory.reply}
              afterTags={[
                `${compareResult.after_memory.recalled_memories.length} recalled`,
                ...(compareResult.after_memory.escalation_required ? ["Human handoff"] : []),
              ]}
            />
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="card p-5">
                <p className="mb-2 text-xs font-semibold text-slate-500">No Memory</p>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                  {compareResult.before_memory.reply}
                </p>
              </div>
              <div className="card border-teal-200/80 p-5">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold text-teal-800">With Hindsight</p>
                  <HindsightStatusBadge
                    status={compareResult.after_memory.hindsight_status}
                    mode={compareResult.after_memory.memory_mode}
                  />
                </div>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-900">
                  {compareResult.after_memory.reply}
                </p>
              </div>
            </div>
          )}

          <div className="card p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
              <BrainCircuit className="h-4 w-4 text-teal-600" />
              What the AI remembered ({compareResult.after_memory.recalled_memories.length})
            </h3>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {compareResult.after_memory.recalled_memories.slice(0, 6).map((m, idx) => (
                <div key={idx} className="rounded-xl border border-white/80 bg-white/55 p-3 text-xs text-slate-700">
                  {m.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function AssistantPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs text-slate-500">Loading…</div>}>
      <AssistantInner />
    </Suspense>
  );
}
