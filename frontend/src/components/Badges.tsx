"use client";

import React from "react";

export function PriorityBadge({ priority }: { priority: string }) {
  const styles: Record<string, string> = {
    critical: "bg-rose-500/10 text-rose-700 border border-rose-300/70",
    high: "bg-amber-500/10 text-amber-800 border border-amber-300/70",
    medium: "bg-slate-500/10 text-slate-700 border border-slate-300/70",
    low: "bg-white/60 text-slate-500 border border-white/80",
  };
  const dot: Record<string, string> = {
    critical: "bg-rose-500",
    high: "bg-amber-500",
    medium: "bg-slate-400",
    low: "bg-slate-300",
  };
  return (
    <span className={`badge capitalize ${styles[priority] || styles.medium}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot[priority] || dot.medium}`} />
      {priority}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    open: "bg-sky-500/10 text-sky-700 border border-sky-300/70",
    in_progress: "bg-slate-900/85 text-white border border-slate-800/70",
    waiting_for_customer: "bg-amber-500/10 text-amber-800 border border-amber-300/70",
    resolved: "bg-teal-500/10 text-teal-800 border border-teal-300/70",
    closed: "bg-slate-500/10 text-slate-600 border border-slate-300/50",
  };
  const label = status.replace(/_/g, " ");
  return <span className={`badge capitalize ${styles[status] || styles.open}`}>{label}</span>;
}

export function OutcomeBadge({ outcome }: { outcome: string }) {
  const styles: Record<string, string> = {
    worked: "bg-teal-500/10 text-teal-800 border border-teal-300/70",
    failed: "bg-rose-500/10 text-rose-700 border border-rose-300/70",
    partial: "bg-amber-500/10 text-amber-800 border border-amber-300/70",
    pending: "bg-slate-500/10 text-slate-600 border border-slate-300/50",
  };
  return <span className={`badge capitalize ${styles[outcome] || styles.pending}`}>{outcome}</span>;
}

export function HindsightStatusBadge({ status, mode }: { status: string; mode?: string }) {
  if (mode === "mock" || status.startsWith("mock")) {
    return (
      <span className="badge border border-amber-300/70 bg-amber-500/15 text-amber-800">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Mock (Dev)
      </span>
    );
  }
  if (["ok", "configured", "retained", "connected"].includes(status)) {
    return (
      <span className="badge border border-teal-300/70 bg-teal-500/10 text-teal-800">
        <span className="h-1.5 w-1.5 rounded-full bg-teal-500 animate-pulse-dot" />
        Memory Live
      </span>
    );
  }
  if (status === "unconfigured") {
    return (
      <span className="badge border border-slate-300/60 bg-white/60 text-slate-600">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
        Offline
      </span>
    );
  }
  return (
    <span className="badge border border-rose-300/70 bg-rose-500/10 text-rose-700">
      <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
      {status}
    </span>
  );
}
