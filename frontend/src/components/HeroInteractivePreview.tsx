"use client";

import React, { useEffect, useState } from "react";
import { BrainCircuit, CheckCircle2, Sparkles, XCircle } from "lucide-react";

const STEPS = [
  {
    id: 1,
    pill: "Day 1",
    customerMsg: "My app crashes when I upload a PDF.",
    aiMsg: "Try uploading a smaller PDF under 2 MB to check if size is the issue.",
    badge: "First chat",
    badgeStyle: "bg-sky-500/10 text-sky-700 border-sky-300/70",
    memories: [],
  },
  {
    id: 2,
    pill: "Day 2",
    customerMsg: "The smaller PDF worked! The 14 MB one crashes.",
    aiMsg: "Got it — saved to your memory so you never have to repeat this.",
    badge: "Saved · Worked",
    badgeStyle: "bg-teal-500/10 text-teal-800 border-teal-300/70",
    memories: [
      { kind: "WORKED", text: "Small PDF (<2 MB) uploaded fine" },
    ],
  },
  {
    id: 3,
    pill: "Day 9",
    customerMsg: "I already reinstalled the app. It still crashes.",
    aiMsg: "Noted — I will never suggest reinstalling again.",
    badge: "Saved · Failed",
    badgeStyle: "bg-rose-500/10 text-rose-700 border-rose-300/70",
    memories: [
      { kind: "WORKED", text: "Small PDF (<2 MB) uploaded fine" },
      { kind: "FAILED", text: "Reinstalling did not fix crash" },
    ],
  },
  {
    id: 4,
    pill: "Today",
    customerMsg: "The upload problem is still happening.",
    aiMsg: "Skipping reinstall — let's check your Network tab for an upload timeout or size error on Chrome 131.",
    badge: "Smart recall",
    badgeStyle: "bg-violet-500/10 text-violet-700 border-violet-300/70",
    memories: [
      { kind: "WORKED", text: "Small PDF (<2 MB) uploaded fine" },
      { kind: "FAILED", text: "Reinstalling did not fix crash" },
      { kind: "ENV", text: "Windows 11 · Chrome 131 · v4.8.2" },
    ],
  },
];

export function HeroInteractivePreview() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % STEPS.length);
    }, 3400);
    return () => clearInterval(timer);
  }, [paused]);

  const step = STEPS[active];

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 7,
      ry: (px - 0.5) * 9,
      gx: px * 100,
      gy: py * 100,
    });
  };

  const handleLeave = () => {
    setPaused(false);
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  return (
    <div
      className="mx-auto mt-10 max-w-4xl"
      style={{ perspective: "1200px" }}
      onMouseEnter={() => setPaused(true)}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
    >
      {/* Interactive tilted glass card */}
      <div
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          backgroundImage: `radial-gradient(420px circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.65), transparent 65%)`,
        }}
        className="relative overflow-hidden rounded-3xl border border-white/85 bg-white/60 p-5 text-left shadow-[0_24px_70px_rgba(15,23,42,0.10)] backdrop-blur-2xl transition-transform duration-300 ease-out sm:p-7"
      >
        {/* Top bar + clickable timeline pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/70 pb-4">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-teal-400/80" />
            <span className="ml-2 text-xs font-medium text-slate-600">
              Live Memory Story · Rahul Sharma
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-full border border-white/80 bg-white/60 p-1">
            {STEPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActive(idx)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all duration-300 ${
                  active === idx
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {s.pill}
              </button>
            ))}
          </div>
        </div>

        {/* Main animated preview grid */}
        <div className="mt-5 grid gap-4 md:grid-cols-5">
          {/* Conversation preview */}
          <div className="space-y-3 md:col-span-3" key={step.id}>
            <div className="rounded-2xl border border-white/85 bg-white/75 p-4 shadow-sm animate-fade-up">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Customer
              </p>
              <p className="mt-1 text-sm font-medium text-slate-900">
                &ldquo;{step.customerMsg}&rdquo;
              </p>
            </div>

            <div className="rounded-2xl border border-teal-200/70 bg-gradient-to-br from-teal-50/80 to-white/80 p-4 shadow-sm animate-fade-up">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-teal-700">
                  <Sparkles className="h-3.5 w-3.5" /> SupportMemory AI
                </p>
                <span className={`badge border ${step.badgeStyle}`}>{step.badge}</span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-800">{step.aiMsg}</p>
            </div>
          </div>

          {/* Growing Hindsight Memory Bank */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/80 bg-white/50 p-4 md:col-span-2">
            <div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <BrainCircuit className="h-4 w-4 text-teal-600" />
                  Hindsight Bank
                </span>
                <span className="rounded-full bg-slate-900/90 px-2 py-0.5 text-[10px] font-semibold text-white">
                  {step.memories.length} saved
                </span>
              </div>

              <div className="mt-3 space-y-2">
                {step.memories.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300/70 p-4 text-center text-xs text-slate-400">
                    Nothing saved yet — click <strong>Day 2</strong> to watch memory grow.
                  </div>
                ) : (
                  step.memories.map((m) => (
                    <div
                      key={m.text}
                      className="flex items-start gap-2 rounded-xl border border-white/90 bg-white/80 px-3 py-2 text-xs text-slate-700 shadow-sm animate-fade-up"
                    >
                      {m.kind === "FAILED" ? (
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                      ) : (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                      )}
                      <span>{m.text}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Smooth progress bar */}
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70">
              <div
                style={{ width: `${((active + 1) / STEPS.length) * 100}%` }}
                className="h-full rounded-full bg-gradient-to-r from-teal-500 to-sky-500 transition-all duration-500 ease-out"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
