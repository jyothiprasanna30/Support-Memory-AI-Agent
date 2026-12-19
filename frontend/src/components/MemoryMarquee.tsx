"use client";

import React from "react";

const MEMORY_EVENTS = [
  { customer: "Rahul", tag: "WORKED", text: "Small PDF (<2 MB) uploaded fine" },
  { customer: "Rahul", tag: "FAILED", text: "Reinstalling app did not fix it" },
  { customer: "Karan", tag: "WORKED", text: "TLS 1.3 fixed webhook 502 errors" },
  { customer: "Ananya", tag: "ESCALATED", text: "Duplicate charge sent to Finance" },
  { customer: "Sneha", tag: "WORKED", text: "CSV export works in Chrome" },
  { customer: "Divya", tag: "PARTIAL", text: "Less lag after turning off auto-refresh" },
  { customer: "Rohan", tag: "ESCALATED", text: "2FA reset needs human check" },
];

const TAG_STYLE: Record<string, string> = {
  WORKED: "bg-teal-500/10 text-teal-800 border-teal-300/70",
  FAILED: "bg-rose-500/10 text-rose-700 border-rose-300/70",
  ESCALATED: "bg-amber-500/10 text-amber-800 border-amber-300/70",
  PARTIAL: "bg-slate-500/10 text-slate-700 border-slate-300/70",
};

export function MemoryMarquee() {
  const doubled = [...MEMORY_EVENTS, ...MEMORY_EVENTS];
  return (
    <div className="relative overflow-hidden py-3">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#f4f7fb]/90 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#f4f7fb]/90 to-transparent" />

      <div className="marquee-track flex w-max animate-marquee items-center gap-3 px-4">
        {doubled.map((ev, i) => (
          <div
            key={`${ev.customer}-${i}`}
            className="flex shrink-0 items-center gap-2 rounded-full border border-white/80 bg-white/60 px-4 py-2 text-xs shadow-[0_4px_16px_rgba(15,23,42,0.04)] backdrop-blur-xl transition hover:bg-white/85"
          >
            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${TAG_STYLE[ev.tag]}`}>
              {ev.tag}
            </span>
            <span className="font-semibold text-slate-900">{ev.customer}</span>
            <span className="text-slate-600">{ev.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
