"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, RefreshCw, SplitSquareHorizontal } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { HindsightStatusBadge, PriorityBadge, StatusBadge } from "@/components/Badges";
import { MemoryMarquee } from "@/components/MemoryMarquee";
import { MemoryOrb } from "@/components/MemoryOrb";
import { apiFetch } from "@/lib/api";
import type { AnalyticsData, Customer, Ticket } from "@/lib/types";

interface HealthData {
  database: { status: string; is_neon?: boolean };
  hindsight: { status: string; mode?: string };
  groq: { configured: boolean; model: string };
}

export default function DashboardPage() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [health, setHealth] = useState<HealthData | null>(null);
  const [syncMsg, setSyncMsg] = useState("");
  const [syncing, setSyncing] = useState(false);

  const load = async () => {
    try {
      const [a, t, c, h] = await Promise.all([
        apiFetch<AnalyticsData>("/api/analytics"),
        apiFetch<Ticket[]>("/api/tickets"),
        apiFetch<Customer[]>("/api/customers"),
        apiFetch<HealthData>("/health"),
      ]);
      setAnalytics(a);
      setTickets(t.slice(0, 7));
      setCustomers(c);
      setHealth(h);
    } catch (e) {
      setSyncMsg(e instanceof Error ? e.message : "Could not load data.");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const syncSeed = async () => {
    setSyncing(true);
    setSyncMsg("");
    try {
      const res = await apiFetch<{ hindsight_synced: number; hindsight_errors: number }>(
        "/api/demo/seed?sync_hindsight=true",
        { method: "POST" }
      );
      setSyncMsg(`Synced ${res.hindsight_synced} memories (${res.hindsight_errors} errors).`);
      await load();
    } catch (e) {
      setSyncMsg(e instanceof Error ? e.message : "Sync failed.");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <AppShell
      title="Home"
      subtitle="See customer tickets and live memory at a glance."
      actions={
        <>
          <button onClick={syncSeed} disabled={syncing} className="btn-secondary rounded-full">
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Syncing…" : "Sync Memory"}
          </button>
          <Link href="/assistant?customerId=cust-rahul-sharma" className="btn-primary rounded-full">
            <SplitSquareHorizontal className="h-3.5 w-3.5" />
            Compare
          </Link>
        </>
      }
    >
      {syncMsg && (
        <div className="mb-5 rounded-2xl border border-teal-200/80 bg-teal-50/75 px-4 py-2.5 text-sm text-teal-900 backdrop-blur-md">
          {syncMsg}
        </div>
      )}

      {/* Simple status pills */}
      <div className="mb-6 flex flex-wrap items-center gap-2.5">
        <span className="badge border border-white/80 bg-white/65 px-3 py-1 text-slate-700">
          DB: <strong className="ml-1 text-slate-900">{health?.database.is_neon ? "Neon Live" : health?.database.status || "—"}</strong>
        </span>
        <HindsightStatusBadge status={health?.hindsight.status || "checking"} mode={health?.hindsight.mode} />
        <span className="badge border border-white/80 bg-white/65 px-3 py-1 text-slate-700">
          AI: <strong className="ml-1 text-slate-900">{health?.groq.configured ? "Groq Ready" : "Offline"}</strong>
        </span>
      </div>

      {/* Clean glass KPIs */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Customers", value: analytics?.total_customers ?? "—" },
          { label: "Tickets", value: analytics?.total_tickets ?? "—" },
          { label: "Open", value: analytics ? analytics.open_tickets + analytics.in_progress_tickets : "—" },
          { label: "Need Human", value: analytics?.escalated_tickets ?? "—" },
        ].map((kpi) => (
          <div key={kpi.label} className="card card-hover p-5">
            <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
            <p className="mt-1.5 text-3xl font-semibold tracking-tight text-slate-900">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Moving glass marquee */}
      <div className="mb-6">
        <MemoryMarquee />
      </div>

      {/* Quick demo cards + interactive rotating Memory Sphere */}
      <div className="mb-6 grid gap-5 lg:grid-cols-3">
        <div className="flex flex-col gap-3 lg:col-span-2">
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { id: "cust-rahul-sharma", name: "Rahul Sharma", note: "PDF crash · Reinstall failed" },
              { id: "cust-karan-malhotra", name: "Karan Malhotra", note: "Webhook 502 · TLS 1.3 fix" },
              { id: "cust-ananya-verma", name: "Ananya Verma", note: "Billing · Sent to Finance" },
            ].map((d) => (
              <Link
                key={d.id}
                href={`/assistant?customerId=${d.id}`}
                className="card card-hover group flex flex-col justify-between p-4"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{d.name}</p>
                  <p className="mt-1 text-xs text-slate-500">{d.note}</p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-teal-700">
                  Compare <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>

          <div className="card overflow-hidden flex-1">
            <div className="flex items-center justify-between border-b border-white/70 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-slate-900">Recent Tickets</h2>
              <Link href="/tickets" className="text-xs font-medium text-slate-500 hover:text-slate-900">
                See all →
              </Link>
            </div>
            <div className="divide-y divide-white/60">
              {tickets.map((t) => (
                <Link
                  key={t.id}
                  href={`/tickets/${t.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 transition hover:bg-white/60"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-slate-900">{t.title}</p>
                    <p className="text-[11px] text-slate-500">{t.customer_name}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <PriorityBadge priority={t.priority} />
                    <StatusBadge status={t.status} />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <MemoryOrb />

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/70 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-slate-900">Customers</h2>
              <Link href="/customers" className="text-xs font-medium text-slate-500 hover:text-slate-900">
                All →
              </Link>
            </div>
            <div className="divide-y divide-white/60">
              {customers.map((c) => (
                <Link
                  key={c.id}
                  href={`/customers/${c.id}`}
                  className="flex items-center justify-between px-5 py-2.5 transition hover:bg-white/60"
                >
                  <p className="text-[13px] font-medium text-slate-900">{c.name}</p>
                  <span className="text-[11px] text-slate-500">{c.open_ticket_count} open</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
