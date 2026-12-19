"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Bot,
  BrainCircuit,
  Clock,
  FileText,
  Mail,
  Monitor,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { HindsightStatusBadge, PriorityBadge, StatusBadge } from "@/components/Badges";
import { apiFetch } from "@/lib/api";
import type { BriefingResponse, Customer, RecalledMemory, Ticket } from "@/lib/types";

interface TimelineItem {
  type: string;
  timestamp: string;
  title: string;
  status: string;
  description: string;
  notes?: string;
  ticket_id?: string;
  evidence_type?: string;
}

export default function CustomerDetailPage() {
  const params = useParams<{ id: string }>();
  const customerId = params.id;

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [memories, setMemories] = useState<RecalledMemory[]>([]);
  const [memStatus, setMemStatus] = useState("loading");
  const [memMode, setMemMode] = useState("live");
  const [briefing, setBriefing] = useState<BriefingResponse | null>(null);
  const [briefingBusy, setBriefingBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const load = async () => {
    const [c, t, h, m] = await Promise.all([
      apiFetch<Customer>(`/api/customers/${customerId}`),
      apiFetch<Ticket[]>(`/api/tickets?customer_id=${customerId}`),
      apiFetch<{ timeline: TimelineItem[] }>(`/api/customers/${customerId}/history`),
      apiFetch<{ status: string; mode: string; results: RecalledMemory[] }>("/api/memory/recall", {
        method: "POST",
        body: JSON.stringify({
          customer_id: customerId,
          query: "past issues troubleshooting preferences unresolved problems",
        }),
      }),
    ]);
    setCustomer(c);
    setTickets(t);
    setTimeline(h.timeline);
    setMemories(m.results || []);
    setMemStatus(m.status);
    setMemMode(m.mode);
  };

  useEffect(() => {
    load().catch((e) => setNotice(e.message));
  }, [customerId]);

  const handleBriefing = async () => {
    setBriefingBusy(true);
    setNotice("");
    try {
      const b = await apiFetch<BriefingResponse>("/api/agent/briefing", {
        method: "POST",
        body: JSON.stringify({ customer_id: customerId }),
      });
      setBriefing(b);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Briefing failed.");
    } finally {
      setBriefingBusy(false);
    }
  };

  const handleDeleteMemories = async () => {
    if (!confirm("Delete this customer's isolated Hindsight memory bank?")) return;
    try {
      const res = await apiFetch<{ detail: string; status: string }>(
        `/api/memory/customer/${customerId}`,
        { method: "DELETE" }
      );
      setNotice(`Memory bank deletion status (${res.status}): ${res.detail}`);
      await load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Delete failed.");
    }
  };

  return (
    <AppShell
      title={customer ? customer.name : "Customer Profile"}
      subtitle={customer ? `${customer.company} • ${customer.customer_code} (Synthetic)` : "Loading..."}
      actions={
        <>
          <button onClick={handleBriefing} disabled={briefingBusy} className="btn-primary">
            <FileText className="h-4 w-4" />
            {briefingBusy ? "Generating..." : "Prepare Support Briefing"}
          </button>
          <Link href={`/assistant?customerId=${customerId}`} className="btn-secondary">
            <Bot className="h-4 w-4" /> Before / After Demo
          </Link>
        </>
      }
    >
      {notice && (
        <div className="mb-4 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm text-indigo-800">
          {notice}
        </div>
      )}

      {briefing && (
        <div className="card mb-6 border-emerald-200 bg-emerald-50/50 p-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-emerald-950">
              AI Support Briefing ({briefing.reflect_source})
            </h3>
            <HindsightStatusBadge status={briefing.hindsight_status} mode={briefing.memory_mode} />
          </div>
          <pre className="whitespace-pre-wrap font-sans text-sm text-slate-800 leading-relaxed">
            {briefing.briefing_text}
          </pre>
        </div>
      )}

      {customer && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Profile Column */}
          <div className="space-y-5">
            <div className="card p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Profile & Environment</h3>
              <div className="space-y-2 text-xs text-slate-700">
                <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-slate-400" /> {customer.email}</p>
                <p className="flex items-center gap-2"><Monitor className="h-3.5 w-3.5 text-slate-400" /> {customer.product_environment || "Not recorded"}</p>
                <p><strong>Account:</strong> {customer.account_type}</p>
                <p><strong>Preferred channel:</strong> {customer.profile?.preferred_channel || "email"}</p>
                <p><strong>App version:</strong> {customer.profile?.app_version || "N/A"}</p>
                <p><strong>OS / Browser:</strong> {customer.profile?.os_platform || "N/A"} / {customer.profile?.browser_info || "N/A"}</p>
                <p><strong>Preferences:</strong> {customer.profile?.preferences_notes || "None"}</p>
              </div>
              {customer.profile?.known_unresolved_summary && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <strong>Unresolved Summary:</strong> {customer.profile.known_unresolved_summary}
                </div>
              )}
            </div>

            <div className="card p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <BrainCircuit className="h-4 w-4 text-emerald-600" /> Hindsight Memories
                </h3>
                <HindsightStatusBadge status={memStatus} mode={memMode} />
              </div>
              <p className="mb-3 rounded bg-slate-100 px-2 py-1 font-mono text-[11px] text-slate-700">
                bank_id: {customer.hindsight_bank_id}
              </p>
              {memories.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No memories retrieved yet (status: {memStatus}).
                </p>
              ) : (
                <ul className="space-y-2">
                  {memories.map((m, idx) => (
                    <li key={idx} className="rounded-lg border border-emerald-100 bg-emerald-50/40 p-2.5 text-xs text-slate-800">
                      <span className="mb-1 block text-[10px] font-semibold uppercase text-emerald-700">
                        {m.memory_type}
                      </span>
                      {m.text}
                    </li>
                  ))}
                </ul>
              )}
              <button
                onClick={handleDeleteMemories}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete customer memory bank
              </button>
            </div>
          </div>

          {/* Tickets & History Timeline */}
          <div className="lg:col-span-2 space-y-6">
            <div className="card overflow-hidden">
              <div className="border-b border-slate-200 px-5 py-4">
                <h3 className="text-sm font-bold text-slate-900">Support Tickets ({tickets.length})</h3>
              </div>
              <div className="divide-y divide-slate-100">
                {tickets.map((t) => (
                  <Link key={t.id} href={`/tickets/${t.id}`} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 hover:bg-slate-50">
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        <span className="mr-2 font-mono text-xs text-slate-500">{t.ticket_code}</span>
                        {t.title}
                      </p>
                      <p className="text-xs text-slate-500">{t.category_slug.replace(/_/g, " ")}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <PriorityBadge priority={t.priority} />
                      <StatusBadge status={t.status} />
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div className="card p-5">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
                <Clock className="h-4 w-4 text-indigo-600" /> Customer History Timeline
              </h3>
              <ol className="space-y-4 border-l-2 border-indigo-100 pl-4">
                {timeline.map((ev, i) => (
                  <li key={i} className="relative">
                    <span className="absolute -left-[22px] top-1 h-2.5 w-2.5 rounded-full bg-indigo-500 ring-4 ring-white" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900">{ev.title}</p>
                      <span className="text-[11px] text-slate-500">
                        {new Date(ev.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-700">{ev.description}</p>
                    {ev.notes && <p className="mt-0.5 text-[11px] text-slate-500">Note: {ev.notes}</p>}
                    <div className="mt-1 flex items-center gap-2 text-[10px] uppercase text-slate-500">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5">{ev.type.replace(/_/g, " ")}</span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5">{ev.status}</span>
                      {ev.evidence_type && (
                        <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-indigo-700">
                          {ev.evidence_type.replace(/_/g, " ")}
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
