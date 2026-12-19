"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { HindsightStatusBadge } from "@/components/Badges";
import { apiFetch } from "@/lib/api";

interface HealthResponse {
  service: string;
  status: string;
  environment: string;
  database: { status: string; dialect?: string; is_neon?: boolean; detail?: string };
  hindsight: { status: string; mode?: string; api_url?: string; bank_prefix?: string; detail?: string };
  groq: { configured: boolean; model: string; fallback_model?: string | null };
  band_ai_status: string;
}

interface AuditItem {
  id: string;
  actor_email: string;
  action: string;
  resource_type: string;
  resource_id: string;
  created_at: string;
}

export default function SettingsPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [logs, setLogs] = useState<AuditItem[]>([]);

  useEffect(() => {
    apiFetch<HealthResponse>("/health").then(setHealth).catch(() => {});
    apiFetch<AuditItem[]>("/api/audit-logs?limit=25").then(setLogs).catch(() => {});
  }, []);

  return (
    <AppShell
      title="Settings & System Diagnostics"
      subtitle="Live configuration status (no secrets exposed) and recent security audit logs."
    >
      <div className="mb-6 grid gap-5 md:grid-cols-2">
        <div className="card p-5 space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-emerald-600" /> Service Connectivity
          </h3>
          {health ? (
            <div className="space-y-2.5 text-xs text-slate-700">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="font-medium">Neon PostgreSQL</span>
                <span>
                  {health.database.status} {health.database.is_neon ? "(neon.tech detected)" : ""}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="font-medium">Hindsight Memory</span>
                <HindsightStatusBadge status={health.hindsight.status} mode={health.hindsight.mode} />
              </div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="font-medium">Hindsight API URL</span>
                <code>{health.hindsight.api_url}</code>
              </div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="font-medium">Groq API Key</span>
                <span>{health.groq.configured ? "Configured" : "Not configured"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-medium">Groq Model</span>
                <code>{health.groq.model}</code>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Checking backend status...</p>
          )}
        </div>

        <div className="card border-amber-200 bg-amber-50/60 p-5 space-y-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-amber-950">
            <AlertTriangle className="h-4 w-4 text-amber-600" /> Event Compliance Reminder
          </h3>
          <p className="text-xs text-amber-900 leading-relaxed">
            The official problem statement PDF states: <em>&quot;Participants must also download and
            use Band AI desktop: https://www.band.ai.&quot;</em>
          </p>
          <p className="text-xs text-amber-800">
            Status: <strong>Not yet completed locally.</strong> Install and use Band AI desktop
            before final submission. This app never falsely claims Band AI integration.
          </p>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-sm font-bold text-slate-900">Recent Security Audit Logs</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Timestamp</th>
                <th className="px-4 py-2.5">Actor</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Resource</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-2.5 text-slate-500">
                    {new Date(l.created_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 text-slate-800">{l.actor_email}</td>
                  <td className="px-4 py-2.5 font-mono text-indigo-700">{l.action}</td>
                  <td className="px-4 py-2.5 text-slate-600">
                    {l.resource_type} {l.resource_id ? `(${l.resource_id.slice(0, 12)})` : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
