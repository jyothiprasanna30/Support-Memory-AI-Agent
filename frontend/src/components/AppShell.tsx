"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  BrainCircuit,
  Inbox,
  Layers,
  LayoutDashboard,
  LogOut,
  Settings,
  SplitSquareHorizontal,
  Users,
} from "lucide-react";
import { useAuth } from "@/lib/auth";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/tickets", label: "Tickets", icon: Inbox },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/assistant", label: "Compare", icon: SplitSquareHorizontal },
  { href: "/memory", label: "Memory", icon: BrainCircuit },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="glass-strong flex items-center gap-2.5 px-5 py-3 text-sm text-slate-600">
          <Activity className="h-4 w-4 animate-spin text-teal-600" />
          Loading…
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen overflow-x-clip text-slate-900">
      {/* Soft ambient glass orbs */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-20 top-12 h-80 w-80 rounded-full bg-sky-200/45 blur-3xl animate-orb-slow" />
        <div className="absolute right-10 top-1/4 h-96 w-96 rounded-full bg-violet-200/40 blur-3xl animate-orb-slower" />
        <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-teal-200/35 blur-3xl animate-orb-slow" />
      </div>

      {/* Floating glass sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 p-3.5 lg:flex">
        <div className="glass-strong flex h-full w-full flex-col p-3">
          <Link href="/" className="mb-4 flex items-center gap-2.5 px-2 pt-1">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
              <Layers className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-slate-900">
              SupportMemory
            </span>
          </Link>

          <nav className="flex-1 space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-200 ${
                    active
                      ? "bg-slate-900/90 text-white shadow-[0_6px_18px_rgba(15,23,42,0.16)]"
                      : "text-slate-600 hover:bg-white/75 hover:text-slate-950"
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? "text-teal-300" : "text-slate-400"}`} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-3 border-t border-white/70 pt-3">
            <div className="mb-2.5 rounded-xl bg-white/55 px-3 py-2 text-[11px] text-slate-600 border border-white/70">
              <span className="font-semibold text-slate-900">Demo mode</span> · Synthetic data
            </div>
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-600/90 text-[11px] font-semibold text-white">
                  {user.full_name.slice(0, 1).toUpperCase()}
                </div>
                <p className="truncate text-xs font-medium text-slate-800">{user.full_name}</p>
              </div>
              <button
                onClick={logout}
                title="Sign out"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/80 hover:text-slate-900"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile frosted nav */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-white/70 bg-white/70 px-4 py-3 backdrop-blur-xl lg:hidden">
          <Link href="/" className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Layers className="h-4 w-4" />
            SupportMemory
          </Link>
          <div className="flex items-center gap-1 overflow-x-auto text-xs">
            {NAV_ITEMS.slice(0, 5).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-2.5 py-1 font-medium whitespace-nowrap ${
                  pathname === item.href ? "bg-slate-900 text-white" : "text-slate-600"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1260px] flex-1 p-5 sm:p-8 animate-fade-up">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                {title}
              </h1>
              {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
