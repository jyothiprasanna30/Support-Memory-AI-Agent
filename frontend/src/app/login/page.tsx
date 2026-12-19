"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Layers, Lock } from "lucide-react";
import { useAuth } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") await login(email, password);
      else await register(fullName, email, password);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  };

  const fillDemo = () => {
    setMode("login");
    setEmail("agent@supportmemory.demo");
    setPassword("DemoSupport2026!");
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -left-20 top-10 h-96 w-96 rounded-full bg-sky-200/55 blur-3xl animate-orb-slow" />
        <div className="absolute right-0 bottom-10 h-96 w-96 rounded-full bg-violet-200/50 blur-3xl animate-orb-slower" />
      </div>

      <div className="w-full max-w-sm animate-fade-up">
        <div className="mb-6 text-center">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
              <Layers className="h-4 w-4" />
            </span>
            <span className="text-lg font-semibold tracking-tight text-slate-900">
              SupportMemory
            </span>
          </Link>
          <p className="mt-2 text-sm text-slate-600">
            {mode === "login" ? "Welcome back." : "Create your agent account."}
          </p>
        </div>

        <div className="glass-strong p-6">
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "register" && (
              <input
                className="input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full name"
                required
              />
            )}
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              required
            />
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              required
            />

            {error && (
              <div className="rounded-xl border border-rose-200/80 bg-rose-50/80 px-3 py-2 text-xs text-rose-700">
                {error}
              </div>
            )}

            <button type="submit" disabled={busy} className="btn-primary w-full py-2.5">
              <Lock className="h-3.5 w-3.5" />
              {busy ? "Signing in…" : mode === "login" ? "Sign in" : "Create account"}
            </button>
          </form>

          <button
            type="button"
            onClick={fillDemo}
            className="mt-4 flex w-full items-center justify-between rounded-xl border border-teal-200/70 bg-teal-50/60 px-3.5 py-2.5 text-xs font-medium text-teal-900 transition hover:bg-teal-50"
          >
            <span>Use demo login</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <p className="mt-4 text-center text-xs text-slate-600">
            {mode === "login" ? (
              <>
                New here?{" "}
                <button onClick={() => setMode("register")} className="font-semibold text-slate-900 hover:underline">
                  Register
                </button>
              </>
            ) : (
              <>
                Have an account?{" "}
                <button onClick={() => setMode("login")} className="font-semibold text-slate-900 hover:underline">
                  Sign in
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
