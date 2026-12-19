"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { apiFetch } from "@/lib/api";
import type { Customer } from "@/lib/types";

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    company: "",
    account_type: "Business",
    product_environment: "",
    preferred_channel: "email",
    app_version: "",
    os_platform: "",
    browser_info: "",
    preferences_notes: "",
  });

  const load = async (q = search) => {
    const query = q.trim() ? `?search=${encodeURIComponent(q.trim())}` : "";
    const data = await apiFetch<Customer[]>(`/api/customers${query}`);
    setCustomers(data);
  };

  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await apiFetch<Customer>("/api/customers", {
        method: "POST",
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          company: form.company,
          account_type: form.account_type,
          product_environment: form.product_environment,
          is_synthetic: true,
          profile: {
            preferred_channel: form.preferred_channel,
            app_version: form.app_version,
            os_platform: form.os_platform,
            browser_info: form.browser_info,
            preferences_notes: form.preferences_notes,
          },
        }),
      });
      setShowCreate(false);
      setForm({
        name: "",
        email: "",
        company: "",
        account_type: "Business",
        product_environment: "",
        preferred_channel: "email",
        app_version: "",
        os_platform: "",
        browser_info: "",
        preferences_notes: "",
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create customer.");
    }
  };

  return (
    <AppShell
      title="Customer Directory"
      subtitle="Each customer has an isolated Hindsight memory bank so context never leaks across accounts."
      actions={
        <button onClick={() => setShowCreate(!showCreate)} className="btn-primary">
          <Plus className="h-4 w-4" /> New Customer
        </button>
      }
    >
      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {showCreate && (
        <form onSubmit={handleCreate} className="card mb-6 grid gap-4 p-5 sm:grid-cols-2">
          <h3 className="sm:col-span-2 text-sm font-semibold text-slate-900">
            Create Customer Record (Synthetic)
          </h3>
          <input className="input" placeholder="Full Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="input" type="email" placeholder="Email *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <input className="input" placeholder="Company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
          <select className="input" value={form.account_type} onChange={(e) => setForm({ ...form, account_type: e.target.value })}>
            <option>Starter</option>
            <option>Business</option>
            <option>Pro SaaS</option>
            <option>Enterprise</option>
          </select>
          <input className="input sm:col-span-2" placeholder="Product Environment (e.g. Web App v4.9 • Windows 11 • Chrome)" value={form.product_environment} onChange={(e) => setForm({ ...form, product_environment: e.target.value })} />
          <input className="input" placeholder="Preferred Channel (email / slack / chat)" value={form.preferred_channel} onChange={(e) => setForm({ ...form, preferred_channel: e.target.value })} />
          <input className="input" placeholder="App Version (e.g. v4.9.1)" value={form.app_version} onChange={(e) => setForm({ ...form, app_version: e.target.value })} />
          <input className="input sm:col-span-2" placeholder="Preference notes" value={form.preferences_notes} onChange={(e) => setForm({ ...form, preferences_notes: e.target.value })} />
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Customer
            </button>
          </div>
        </form>
      )}

      <div className="card mb-5 flex items-center gap-2 p-3">
        <Search className="h-4 w-4 text-slate-400" />
        <input
          className="w-full border-0 bg-transparent text-sm focus:outline-none"
          placeholder="Search customers by name, email, company, or code..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            load(e.target.value).catch(() => {});
          }}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {customers.map((c) => (
          <Link
            key={c.id}
            href={`/customers/${c.id}`}
            className="card flex flex-col justify-between p-5 transition hover:border-indigo-300 hover:shadow-md"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 font-bold text-sm">
                    {c.name.slice(0, 1).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{c.name}</h3>
                    <p className="text-xs text-slate-500">{c.customer_code}</p>
                  </div>
                </div>
                <span className="badge bg-slate-100 text-slate-700">{c.account_type}</span>
              </div>
              <p className="mt-3 text-xs text-slate-600">{c.company || "Individual account"}</p>
              <p className="text-xs text-slate-500">{c.email}</p>
              {c.product_environment && (
                <p className="mt-2 rounded bg-slate-50 px-2 py-1 text-[11px] text-slate-600">
                  {c.product_environment}
                </p>
              )}
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
              <span className="truncate font-mono text-[11px] text-emerald-700">
                {c.hindsight_bank_id}
              </span>
              <span className="font-semibold text-slate-700">
                {c.open_ticket_count}/{c.ticket_count} open
              </span>
            </div>
          </Link>
        ))}
        {customers.length === 0 && (
          <div className="card col-span-full p-10 text-center text-sm text-slate-500">
            <Users className="mx-auto mb-2 h-8 w-8 text-slate-300" />
            No customers matched your search.
          </div>
        )}
      </div>
    </AppShell>
  );
}
