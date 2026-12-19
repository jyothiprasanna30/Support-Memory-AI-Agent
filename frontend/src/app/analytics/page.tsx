"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";
import type { AnalyticsData } from "@/lib/types";

const COLORS = ["#4f46e5", "#10b981", "#f59e0b", "#ef4444", "#0ea5e9", "#8b5cf6"];

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<AnalyticsData>("/api/analytics")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <AppShell
      title="Support Analytics"
      subtitle="Computed directly from Neon PostgreSQL ticket records — synthetic demonstration metrics clearly labeled."
    >
      <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
        <strong>Notice:</strong> All metrics below reflect{" "}
        {data?.is_synthetic_demo_data ? "synthetic demonstration data" : "current workspace database records"}.
        No operational benchmarks or savings are fabricated.
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {data && (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: "Total Tickets", val: data.total_tickets },
              { label: "Open", val: data.open_tickets },
              { label: "Resolved", val: data.resolved_tickets },
              { label: "High / Critical", val: data.high_priority_tickets + data.critical_priority_tickets },
              {
                label: "Avg Resolution (hrs)",
                val: data.average_resolution_hours !== null ? data.average_resolution_hours : "N/A",
              },
            ].map((k) => (
              <div key={k.label} className="card p-4">
                <p className="text-[11px] font-semibold uppercase text-slate-500">{k.label}</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{k.val}</p>
              </div>
            ))}
          </div>

          <div className="mb-6 grid gap-6 lg:grid-cols-2">
            <div className="card p-5">
              <h3 className="mb-4 text-sm font-bold text-slate-900">Tickets by Issue Category</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.category_breakdown}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-5">
              <h3 className="mb-4 text-sm font-bold text-slate-900">Tickets by Priority</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.priority_breakdown}
                      dataKey="count"
                      nameKey="priority"
                      cx="50%"
                      cy="50%"
                      outerRadius={88}
                      label
                    >
                      {data.priority_breakdown.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="card p-5">
            <h3 className="mb-3 text-sm font-bold text-slate-900">
              Repeat Customer Issues (2+ Tickets in Same Category)
            </h3>
            {data.repeat_issue_customers.length === 0 ? (
              <p className="text-xs text-slate-500">No repeat customer issues recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.repeat_issue_customers.map((r, i) => (
                  <div key={i} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <Link href={`/customers/${r.customer_id}`} className="font-semibold text-indigo-700 hover:underline">
                        {r.customer_name}
                      </Link>
                      <p className="text-xs text-slate-500">{r.category_name}</p>
                    </div>
                    <span className="badge bg-amber-100 text-amber-900">{r.ticket_count} tickets</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </AppShell>
  );
}
