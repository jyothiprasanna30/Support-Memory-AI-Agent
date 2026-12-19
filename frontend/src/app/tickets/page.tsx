"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PriorityBadge, StatusBadge } from "@/components/Badges";
import { apiFetch } from "@/lib/api";
import type { Category, Customer, Ticket } from "@/lib/types";

export default function TicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    customer_id: "",
    category_slug: "file_uploads",
    title: "",
    description: "",
    priority: "medium",
  });

  const load = async (s = statusFilter, p = priorityFilter) => {
    const params = new URLSearchParams();
    if (s) params.set("status", s);
    if (p) params.set("priority", p);
    const qs = params.toString() ? `?${params.toString()}` : "";
    const [t, c, cat] = await Promise.all([
      apiFetch<Ticket[]>(`/api/tickets${qs}`),
      apiFetch<Customer[]>("/api/customers"),
      apiFetch<Category[]>("/api/categories"),
    ]);
    setTickets(t);
    setCustomers(c);
    setCategories(cat);
    if (!form.customer_id && c.length > 0) {
      setForm((prev) => ({ ...prev, customer_id: c[0].id }));
    }
  };

  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await apiFetch<Ticket>("/api/tickets", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setShowCreate(false);
      setForm((prev) => ({ ...prev, title: "", description: "" }));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create ticket.");
    }
  };

  return (
    <AppShell
      title="Support Tickets"
      subtitle="Track customer issues, troubleshooting outcomes, status changes, and human escalations."
      actions={
        <button onClick={() => setShowCreate(!showCreate)} className="btn-primary">
          <Plus className="h-4 w-4" /> New Ticket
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
          <h3 className="sm:col-span-2 text-sm font-semibold">Create Support Ticket</h3>
          <select className="input" value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })} required>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
            ))}
          </select>
          <select className="input" value={form.category_slug} onChange={(e) => setForm({ ...form, category_slug: e.target.value })} required>
            {categories.map((cat) => (
              <option key={cat.slug} value={cat.slug}>{cat.name}</option>
            ))}
          </select>
          <input className="input sm:col-span-2" placeholder="Ticket Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <textarea className="input sm:col-span-2" rows={3} placeholder="Issue description *" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
          <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create Ticket</button>
          </div>
        </form>
      )}

      <div className="mb-4 flex flex-wrap gap-3">
        <select
          className="input max-w-[200px]"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            load(e.target.value, priorityFilter).catch(() => {});
          }}
        >
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="waiting_for_customer">Waiting for Customer</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
        <select
          className="input max-w-[180px]"
          value={priorityFilter}
          onChange={(e) => {
            setPriorityFilter(e.target.value);
            load(statusFilter, e.target.value).catch(() => {});
          }}
        >
          <option value="">All Priorities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Ticket</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Priority</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Messages</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tickets.map((t) => (
              <tr key={t.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link href={`/tickets/${t.id}`} className="font-semibold text-indigo-700 hover:underline">
                    {t.ticket_code}
                  </Link>
                  <p className="text-xs text-slate-700">{t.title}</p>
                  {t.requires_human_handoff && (
                    <span className="mt-1 badge bg-rose-100 text-rose-800 border border-rose-200">
                      Human Handoff Required
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-xs">
                  <Link href={`/customers/${t.customer_id}`} className="font-medium text-slate-900 hover:underline">
                    {t.customer_name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {t.category_slug.replace(/_/g, " ")}
                </td>
                <td className="px-4 py-3"><PriorityBadge priority={t.priority} /></td>
                <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                <td className="px-4 py-3 text-xs text-slate-600">{t.message_count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
