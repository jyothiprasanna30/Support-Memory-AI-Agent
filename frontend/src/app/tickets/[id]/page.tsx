"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  Bot,
  BrainCircuit,
  CheckCircle2,
  Send,
  Wrench,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { HindsightStatusBadge, OutcomeBadge, PriorityBadge, StatusBadge } from "@/components/Badges";
import { apiFetch } from "@/lib/api";
import type { AgentResponse, TicketDetail } from "@/lib/types";

export default function TicketDetailPage() {
  const params = useParams<{ id: string }>();
  const ticketId = params.id;

  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [lastAgent, setLastAgent] = useState<AgentResponse | null>(null);
  const [attemptStep, setAttemptStep] = useState("");
  const [attemptOutcome, setAttemptOutcome] = useState<"worked" | "failed" | "partial" | "pending">("failed");
  const [attemptNotes, setAttemptNotes] = useState("");
  const [notice, setNotice] = useState("");

  const load = async () => {
    const data = await apiFetch<TicketDetail>(`/api/tickets/${ticketId}`);
    setTicket(data);
  };

  useEffect(() => {
    load().catch((e) => setNotice(e.message));
  }, [ticketId]);

  const sendToAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket || !message.trim()) return;
    setBusy(true);
    setNotice("");
    try {
      const resp = await apiFetch<AgentResponse>("/api/agent/chat", {
        method: "POST",
        body: JSON.stringify({
          customer_id: ticket.customer_id,
          ticket_id: ticket.id,
          message: message.trim(),
          use_memory: true,
          retain_interaction: true,
          save_to_ticket: true,
        }),
      });
      setLastAgent(resp);
      setMessage("");
      await load();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Agent request failed.");
    } finally {
      setBusy(false);
    }
  };

  const updateStatus = async (status: string) => {
    if (!ticket) return;
    await apiFetch(`/api/tickets/${ticket.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    await load();
  };

  const addAttempt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticket || !attemptStep.trim()) return;
    await apiFetch(`/api/tickets/${ticket.id}/attempts`, {
      method: "POST",
      body: JSON.stringify({
        step_description: attemptStep.trim(),
        outcome: attemptOutcome,
        evidence_type: "customer_reported",
        notes: attemptNotes.trim(),
        retain_to_memory: true,
      }),
    });
    setAttemptStep("");
    setAttemptNotes("");
    setNotice("Troubleshooting attempt saved and submitted to Hindsight.");
    await load();
  };

  return (
    <AppShell
      title={ticket ? `${ticket.ticket_code}: ${ticket.title}` : "Ticket Conversation"}
      subtitle={ticket ? `Customer: ${ticket.customer_name} • ${ticket.category_slug.replace(/_/g, " ")}` : "Loading..."}
      actions={
        ticket && (
          <>
            <select
              className="input max-w-[190px]"
              value={ticket.status}
              onChange={(e) => updateStatus(e.target.value)}
            >
              <option value="open">open</option>
              <option value="in_progress">in_progress</option>
              <option value="waiting_for_customer">waiting_for_customer</option>
              <option value="resolved">resolved</option>
              <option value="closed">closed</option>
            </select>
            <Link href={`/customers/${ticket.customer_id}`} className="btn-secondary">
              Customer Profile
            </Link>
          </>
        )
      }
    >
      {notice && (
        <div className="mb-4 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm text-indigo-800">
          {notice}
        </div>
      )}

      {ticket && (
        <>
          {ticket.requires_human_handoff && (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <p className="font-bold">Human Handoff Required</p>
                <p className="mt-0.5 text-xs">{ticket.handoff_reason}</p>
              </div>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Conversation */}
            <div className="lg:col-span-2 space-y-5">
              <div className="card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <PriorityBadge priority={ticket.priority} />
                    <StatusBadge status={ticket.status} />
                  </div>
                  <span className="text-xs text-slate-500">
                    Created {new Date(ticket.created_at).toLocaleString()}
                  </span>
                </div>

                <div className="max-h-[480px] space-y-4 overflow-y-auto p-5">
                  {ticket.messages.map((m) => {
                    const isAI = m.sender_role === "ai_agent";
                    return (
                      <div
                        key={m.id}
                        className={`rounded-xl p-4 text-sm ${
                          isAI
                            ? "ml-4 border border-emerald-200 bg-emerald-50/70"
                            : "mr-4 border border-slate-200 bg-slate-50"
                        }`}
                      >
                        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                            {isAI && <Bot className="h-3.5 w-3.5 text-emerald-700" />}
                            {m.sender_name || m.sender_role}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {m.used_memory && (
                              <span className="badge bg-emerald-100 text-emerald-800">
                                Memory-Grounded
                              </span>
                            )}
                            {m.hindsight_retained && (
                              <span className="badge bg-indigo-100 text-indigo-800">
                                Retained
                              </span>
                            )}
                            <span className="text-[11px] text-slate-500">
                              {new Date(m.created_at).toLocaleTimeString()}
                            </span>
                          </div>
                        </div>
                        <p className="whitespace-pre-wrap text-slate-800 leading-relaxed">{m.content}</p>
                      </div>
                    );
                  })}
                </div>

                <form onSubmit={sendToAgent} className="border-t border-slate-200 bg-white p-4 space-y-3">
                  <textarea
                    className="input"
                    rows={3}
                    placeholder="Type a new customer message (e.g., 'The upload problem is still happening.')..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] text-slate-500">
                      Recalls from Hindsight bank, runs Groq agent, checks escalation, and retains safe summary.
                    </p>
                    <button type="submit" disabled={busy || !message.trim()} className="btn-primary">
                      <Send className="h-4 w-4" />
                      {busy ? "Thinking..." : "Send & Run AI Agent"}
                    </button>
                  </div>
                </form>
              </div>

              {lastAgent && (
                <div className="card border-indigo-200 bg-indigo-50/40 p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-indigo-950">
                      <BrainCircuit className="h-4 w-4 text-indigo-600" />
                      Latest AI Memory Trace ({lastAgent.recalled_memories.length} recalled)
                    </h3>
                    <HindsightStatusBadge status={lastAgent.hindsight_status} mode={lastAgent.memory_mode} />
                  </div>
                  {lastAgent.security_warnings.length > 0 && (
                    <div className="rounded bg-amber-100 px-3 py-2 text-xs text-amber-900">
                      {lastAgent.security_warnings.join(" ")}
                    </div>
                  )}
                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    <div className="rounded-lg bg-white p-3 border border-slate-200">
                      <p className="font-semibold text-emerald-700 mb-1">Confirmed Facts</p>
                      <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                        {(lastAgent.evidence_breakdown.confirmed_facts || []).map((x, i) => <li key={i}>{x}</li>)}
                        {(lastAgent.evidence_breakdown.confirmed_facts || []).length === 0 && <li className="text-slate-400">None listed</li>}
                      </ul>
                    </div>
                    <div className="rounded-lg bg-white p-3 border border-slate-200">
                      <p className="font-semibold text-indigo-700 mb-1">Historical Observations</p>
                      <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                        {(lastAgent.evidence_breakdown.historical_observations || []).map((x, i) => <li key={i}>{x}</li>)}
                        {(lastAgent.evidence_breakdown.historical_observations || []).length === 0 && <li className="text-slate-400">None listed</li>}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Side panel: attempts & recommendations */}
            <div className="space-y-5">
              <div className="card p-5">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Wrench className="h-4 w-4 text-indigo-600" /> Troubleshooting Attempts
                </h3>
                <div className="space-y-2.5 mb-4">
                  {ticket.attempts.map((a) => (
                    <div key={a.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <OutcomeBadge outcome={a.outcome} />
                        <span className="text-[10px] text-slate-500">{a.evidence_type}</span>
                      </div>
                      <p className="font-medium text-slate-900">{a.step_description}</p>
                      {a.notes && <p className="mt-1 text-slate-600">{a.notes}</p>}
                    </div>
                  ))}
                  {ticket.attempts.length === 0 && (
                    <p className="text-xs text-slate-500">No attempts logged yet.</p>
                  )}
                </div>

                <form onSubmit={addAttempt} className="space-y-2 border-t border-slate-200 pt-3">
                  <p className="text-xs font-semibold text-slate-700">Log Attempt (+ retain to Hindsight)</p>
                  <input className="input" placeholder="Troubleshooting step..." value={attemptStep} onChange={(e) => setAttemptStep(e.target.value)} required />
                  <select className="input" value={attemptOutcome} onChange={(e) => setAttemptOutcome(e.target.value as "worked" | "failed" | "partial" | "pending")}>
                    <option value="failed">failed</option>
                    <option value="worked">worked</option>
                    <option value="partial">partial</option>
                    <option value="pending">pending</option>
                  </select>
                  <input className="input" placeholder="Outcome notes..." value={attemptNotes} onChange={(e) => setAttemptNotes(e.target.value)} />
                  <button type="submit" className="btn-secondary w-full">Save Attempt</button>
                </form>
              </div>

              {ticket.recommendations.length > 0 && (
                <div className="card p-5 space-y-2">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Latest Recommendation
                  </h3>
                  <div className="space-y-1.5 text-xs text-slate-700">
                    <p><strong>Worked:</strong> {ticket.recommendations[0].what_worked || "None"}</p>
                    <p><strong>Failed:</strong> {ticket.recommendations[0].what_failed || "None"}</p>
                    <p><strong>Next action:</strong> {ticket.recommendations[0].recommended_next_action}</p>
                    <p className="text-slate-500"><strong>Why:</strong> {ticket.recommendations[0].rationale}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
