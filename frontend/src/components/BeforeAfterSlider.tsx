"use client";

import React, { useCallback, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, GripVertical } from "lucide-react";

interface SliderProps {
  customerLabel?: string;
  incomingMessage: string;
  beforeTitle?: string;
  beforeSubtitle?: string;
  beforeBody: string;
  beforeTags?: string[];
  afterTitle?: string;
  afterSubtitle?: string;
  afterBody: string;
  afterTags?: string[];
  recalledCount?: number;
  illustrative?: boolean;
}

export function BeforeAfterSlider({
  customerLabel = "Rahul Sharma",
  incomingMessage,
  beforeTitle = "No Memory",
  beforeSubtitle = "Starts from zero",
  beforeBody,
  beforeTags = ["Repeats questions", "Forgot failed fix"],
  afterTitle = "With Hindsight",
  afterSubtitle = "Remembers past chats",
  afterBody,
  afterTags = ["Knows 2 MB worked", "Skips reinstall"],
  recalledCount,
  illustrative = false,
}: SliderProps) {
  const [percent, setPercent] = useState(50);
  const [dragging, setDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const next = ((clientX - rect.left) / rect.width) * 100;
    setPercent(Math.max(4, Math.min(96, next)));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  };

  return (
    <div className="space-y-3">
      {/* Simple top bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-slate-600">
          <span className="h-2 w-2 rounded-full bg-teal-500 animate-pulse-dot" />
          <span className="font-semibold text-slate-900">{customerLabel}</span>
          <span className="text-slate-300">·</span>
          <span className="text-slate-600">&ldquo;{incomingMessage}&rdquo;</span>
        </div>

        <div className="flex items-center gap-2">
          {illustrative && (
            <span className="badge border border-white/80 bg-white/60 text-slate-500">
              Demo preview
            </span>
          )}
          <div className="inline-flex rounded-full border border-white/80 bg-white/55 p-0.5 text-[11px] backdrop-blur-md">
            {[
              { label: "Before", val: 92 },
              { label: "Split", val: 50 },
              { label: "After", val: 8 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setPercent(preset.val)}
                className={`rounded-full px-3 py-1 font-medium transition-all duration-300 ${
                  Math.abs(percent - preset.val) < 12
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Frosted glass split stage */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        role="slider"
        tabIndex={0}
        aria-label="Slide to compare before and after memory"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") setPercent((p) => Math.max(4, p - 5));
          if (e.key === "ArrowRight") setPercent((p) => Math.min(96, p + 5));
        }}
        className="relative min-h-[265px] w-full cursor-ew-resize select-none overflow-hidden rounded-3xl border border-white/85 bg-white/65 shadow-[0_18px_50px_rgba(15,23,42,0.08)] backdrop-blur-2xl transition-shadow duration-300 hover:shadow-[0_22px_60px_rgba(15,23,42,0.12)] focus:outline-none focus:ring-2 focus:ring-teal-500/20"
      >
        {/* Base Layer: AFTER MEMORY */}
        <div className="flex h-full min-h-[265px] flex-col justify-between bg-gradient-to-br from-white/70 via-teal-50/40 to-sky-50/50 p-6 sm:p-8">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600/90 text-white shadow-sm">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{afterTitle}</p>
                  <p className="text-[11px] text-teal-700">{afterSubtitle}</p>
                </div>
              </div>
              {typeof recalledCount === "number" && (
                <span className="badge border border-teal-200/80 bg-teal-50/80 text-teal-800">
                  {recalledCount} recalled
                </span>
              )}
            </div>

            <div className="mt-5 max-w-2xl whitespace-pre-wrap text-[14px] leading-relaxed text-slate-800">
              {afterBody}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {afterTags.map((tag) => (
              <span key={tag} className="badge border border-teal-200/70 bg-white/70 text-teal-800">
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Overlay Layer: BEFORE MEMORY */}
        <div
          style={{ clipPath: `inset(0 ${100 - percent}% 0 0)` }}
          className="absolute inset-0 flex flex-col justify-between bg-slate-100/85 backdrop-blur-xl p-6 sm:p-8 transition-[clip-path] duration-150 ease-out"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-300/80 text-slate-700">
                  <AlertCircle className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-700">{beforeTitle}</p>
                  <p className="text-[11px] text-slate-500">{beforeSubtitle}</p>
                </div>
              </div>
              <span className="badge border border-white/80 bg-white/60 text-slate-500">
                0 memories
              </span>
            </div>

            <div className="mt-5 max-w-2xl whitespace-pre-wrap text-[14px] leading-relaxed text-slate-500">
              {beforeBody}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {beforeTags.map((tag) => (
              <span key={tag} className="badge border border-rose-200/70 bg-rose-50/75 text-rose-700">
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Soft glass handle */}
        <div
          style={{ left: `${percent}%` }}
          className="pointer-events-none absolute inset-y-0 z-10 w-[2px] -translate-x-1/2 bg-white/90 shadow-[0_0_16px_rgba(15,23,42,0.18)]"
        >
          <div className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white bg-white/85 text-slate-700 shadow-[0_8px_24px_rgba(15,23,42,0.18)] backdrop-blur-xl transition-transform duration-200">
            <GripVertical className="h-4 w-4" />
          </div>
        </div>
      </div>
    </div>
  );
}
