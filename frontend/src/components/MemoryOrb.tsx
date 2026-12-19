"use client";

import React, { useEffect, useRef, useState } from "react";
import { RotateCcw, Sparkles } from "lucide-react";

interface OrbNode {
  id: number;
  label: string;
  tag: "WORKED" | "FAILED" | "ESCALATED" | "ENV" | "PARTIAL";
  x: number;
  y: number;
  z: number;
}

const RAW_NODES: Array<{ label: string; tag: OrbNode["tag"] }> = [
  { label: "Rahul · 2 MB PDF worked", tag: "WORKED" },
  { label: "Rahul · Reinstall failed", tag: "FAILED" },
  { label: "Rahul · Chrome 131 / Win 11", tag: "ENV" },
  { label: "Karan · TLS 1.3 fixed 502s", tag: "WORKED" },
  { label: "Karan · Timeout bump failed", tag: "FAILED" },
  { label: "Karan · 02:00 IST burst", tag: "ENV" },
  { label: "Ananya · Invoice INV-8841", tag: "ESCALATED" },
  { label: "Ananya · Prefers Slack", tag: "ENV" },
  { label: "Sneha · CSV works in Chrome", tag: "WORKED" },
  { label: "Sneha · Safari 17 hang", tag: "FAILED" },
  { label: "Rohan · 2FA reset verify", tag: "ESCALATED" },
  { label: "Divya · Polling paused", tag: "PARTIAL" },
  { label: "Divya · Peak lag 18-20 IST", tag: "ENV" },
  { label: "Vikram · Google SSO loop", tag: "ENV" },
  { label: "Secrets redacted", tag: "WORKED" },
  { label: "Injection blocked", tag: "FAILED" },
  { label: "Isolated bank_id", tag: "WORKED" },
  { label: "Hindsight recall", tag: "ENV" },
  { label: "Hindsight reflect", tag: "WORKED" },
  { label: "Human handoff gate", tag: "ESCALATED" },
];

const TAG_COLOR: Record<OrbNode["tag"], string> = {
  WORKED: "#0d9488",
  FAILED: "#e11d48",
  ESCALATED: "#d97706",
  PARTIAL: "#64748b",
  ENV: "#0284c7",
};

function buildFibonacciSphere(): OrbNode[] {
  const n = RAW_NODES.length;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  return RAW_NODES.map((item, i) => {
    const y = 1 - (i / (n - 1)) * 2;
    const radius = Math.sqrt(1 - y * y);
    const theta = goldenAngle * i;
    return {
      id: i,
      label: item.label,
      tag: item.tag,
      x: Math.cos(theta) * radius,
      y,
      z: Math.sin(theta) * radius,
    };
  });
}

const SPHERE_NODES = buildFibonacciSphere();

export function MemoryOrb() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotRef = useRef({ x: 0.25, y: 0.4 });
  const velRef = useRef({ x: 0.0025, y: 0.0065 });
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const projectedRef = useRef<Array<{ node: OrbNode; sx: number; sy: number; scale: number; z: number }>>([]);
  const [selected, setSelected] = useState<OrbNode | null>(SPHERE_NODES[1]);
  const [spinningFast, setSpinningFast] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const size = 250;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const r = 92;

    const render = () => {
      ctx.clearRect(0, 0, size, size);

      if (!dragRef.current.active) {
        rotRef.current.y += velRef.current.y;
        rotRef.current.x += velRef.current.x;
        // Soft momentum damping toward calm idle spin
        velRef.current.y = velRef.current.y * 0.985 + 0.0045 * 0.015;
        velRef.current.x = velRef.current.x * 0.97 + 0.0012 * 0.03;
      }

      // Soft frosted glass sphere backdrop
      const grad = ctx.createRadialGradient(cx - 28, cy - 32, 10, cx, cy, r + 14);
      grad.addColorStop(0, "rgba(255, 255, 255, 0.85)");
      grad.addColorStop(0.55, "rgba(224, 242, 254, 0.35)");
      grad.addColorStop(0.88, "rgba(204, 251, 241, 0.32)");
      grad.addColorStop(1, "rgba(167, 243, 208, 0.0)");
      ctx.beginPath();
      ctx.arc(cx, cy, r + 12, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Thin orbital glass ring
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const cosX = Math.cos(rotRef.current.x);
      const sinX = Math.sin(rotRef.current.x);
      const cosY = Math.cos(rotRef.current.y);
      const sinY = Math.sin(rotRef.current.y);

      const projected = SPHERE_NODES.map((node) => {
        // Rotate Y then X
        const x1 = node.x * cosY + node.z * sinY;
        const z1 = -node.x * sinY + node.z * cosY;
        const y2 = node.y * cosX - z1 * sinX;
        const z2 = node.y * sinX + z1 * cosX;
        const scale = 2.4 / (2.4 - z2 * 0.75);
        return {
          node,
          sx: cx + x1 * r * scale * 0.92,
          sy: cy + y2 * r * scale * 0.92,
          scale,
          z: z2,
        };
      });

      projectedRef.current = projected;

      // Subtle constellation lines between nearby nodes
      for (let i = 0; i < projected.length; i++) {
        for (let j = i + 1; j < projected.length; j++) {
          const a = projected[i];
          const b = projected[j];
          const dx = a.sx - b.sx;
          const dy = a.sy - b.sy;
          const dist = Math.hypot(dx, dy);
          if (dist < 68) {
            const alpha = (1 - dist / 68) * 0.22 * (((a.z + b.z) / 2 + 1.4) / 2.4);
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.strokeStyle = `rgba(15, 118, 110, ${Math.max(0.03, alpha)})`;
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        }
      }

      // Draw nodes back-to-front
      const sorted = [...projected].sort((a, b) => a.z - b.z);
      for (const p of sorted) {
        const depth = (p.z + 1) / 2;
        const radius = 3.2 + depth * 4.2;
        const color = TAG_COLOR[p.node.tag];
        const isSel = selected?.id === p.node.id;

        ctx.beginPath();
        ctx.arc(p.sx, p.sy, isSel ? radius + 3.5 : radius + 1.8, 0, Math.PI * 2);
        ctx.fillStyle = isSel ? "rgba(15, 23, 42, 0.14)" : "rgba(255, 255, 255, 0.55)";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(p.sx, p.sy, radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.35 + depth * 0.65;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [selected]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    rotRef.current.y += dx * 0.012;
    rotRef.current.x += dy * 0.012;
    velRef.current = { x: dy * 0.0022, y: dx * 0.0022 };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current.active = false;
    // Detect tap/click on closest node
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    let best: OrbNode | null = null;
    let bestDist = 18;
    for (const p of projectedRef.current) {
      const d = Math.hypot(mx - p.sx, my - p.sy);
      if (d < bestDist && p.z > -0.2) {
        bestDist = d;
        best = p.node;
      }
    }
    if (best) setSelected(best);
  };

  const boostSpin = () => {
    velRef.current = { x: (Math.random() - 0.5) * 0.04, y: 0.14 };
    setSpinningFast(true);
    setTimeout(() => setSpinningFast(false), 1200);
  };

  const resetOrb = () => {
    rotRef.current = { x: 0.25, y: 0.4 };
    velRef.current = { x: 0.0025, y: 0.0065 };
  };

  return (
    <div className="card flex flex-col items-center justify-between p-5 text-center">
      <div className="flex w-full items-center justify-between">
        <div className="text-left">
          <h3 className="text-sm font-semibold text-slate-900">Memory Sphere</h3>
          <p className="text-[11px] text-slate-500">Drag, flick, or tap a dot</p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={boostSpin}
            title="Spin faster"
            className={`rounded-full border border-white/80 bg-white/70 p-1.5 text-slate-600 transition hover:bg-white hover:text-teal-700 ${
              spinningFast ? "scale-110 text-teal-600" : ""
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={resetOrb}
            title="Reset sphere"
            className="rounded-full border border-white/80 bg-white/70 p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-900"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => { dragRef.current.active = false; }}
        className="my-2 cursor-grab touch-none active:cursor-grabbing"
      />

      <div className="w-full rounded-xl border border-white/80 bg-white/60 px-3 py-2 text-xs">
        {selected ? (
          <div className="flex items-center justify-between gap-2">
            <span
              className="inline-block h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: TAG_COLOR[selected.tag] }}
            />
            <span className="truncate font-medium text-slate-800">{selected.label}</span>
            <span className="text-[10px] font-semibold text-slate-400">{selected.tag}</span>
          </div>
        ) : (
          <span className="text-slate-500">Tap any glowing dot</span>
        )}
      </div>
    </div>
  );
}
