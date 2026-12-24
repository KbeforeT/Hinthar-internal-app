"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";

type Batch = { id: string; batchCode: string; level?: { levelCode: string; levelName: string } };
type AcademicCalendar = {
  id: string;
  batchId: string;
  timelineTitle: string;
  startDate: string;
  endDate: string;
  batch?: Batch;
};

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(`/api/backend/${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data?.message) ? data.message.join(", ") : data?.message;
    throw new Error(msg || `Request failed (${res.status})`);
  }
  return data as T;
}

export default function AcademicCalendarPage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [calendars, setCalendars] = useState<AcademicCalendar[]>([]);
  const [filterBatchId, setFilterBatchId] = useState("");
  const [form, setForm] = useState({ batchId: "", timelineTitle: "", startDate: "", endDate: "" });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const qs = filterBatchId ? `?batchId=${encodeURIComponent(filterBatchId)}` : "";
      const [b, c] = await Promise.all([
        api<Batch[]>("resources/batches"),
        api<AcademicCalendar[]>(`resources/calendars${qs}`),
      ]);
      setBatches(b);
      setCalendars(c);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load calendar");
    } finally {
      setLoading(false);
    }
  }, [filterBatchId]);

  useEffect(() => { const id = setTimeout(() => { void load(); }, 0); return () => clearTimeout(id); }, [load]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await api("resources/calendars", "POST", form);
      setMsg("Calendar entry saved.");
      setForm({ batchId: "", timelineTitle: "", startDate: "", endDate: "" });
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to save calendar entry");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell title="Academic Calendar">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/academic" className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-[#0F1F4B] hover:bg-slate-50">
              ← Academic App
            </Link>
            <h1 className="text-2xl font-bold text-[#0F1F4B]">Academic Calendar</h1>
          </div>
          <select
            value={filterBatchId}
            onChange={(e) => setFilterBatchId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F1F4B]"
          >
            <option value="">All Batches</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>{b.batchCode}</option>
            ))}
          </select>
        </div>

        {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}
        {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{msg}</div>}

        <form onSubmit={onSubmit} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-5">
          <select required value={form.batchId} onChange={(e) => setForm((p) => ({ ...p, batchId: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
            <option value="">Select Batch *</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>{b.batchCode}</option>
            ))}
          </select>
          <input required placeholder="Timeline Title" value={form.timelineTitle} onChange={(e) => setForm((p) => ({ ...p, timelineTitle: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
          <input required type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
          <input required type="date" value={form.endDate} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
          <button type="submit" disabled={busy || batches.length === 0} className="rounded-xl bg-[#0F1F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-50">
            Save Timeline
          </button>
        </form>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#0F1F4B] text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Batch</th>
                <th className="px-4 py-3 font-semibold">Level</th>
                <th className="px-4 py-3 font-semibold">Timeline Title</th>
                <th className="px-4 py-3 font-semibold">Start Date</th>
                <th className="px-4 py-3 font-semibold">End Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Loading...</td></tr>
              ) : calendars.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No calendar entries found.</td></tr>
              ) : calendars.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{c.batch?.batchCode || c.batchId}</td>
                  <td className="px-4 py-3 text-slate-700">{c.batch?.level?.levelName || "-"}</td>
                  <td className="px-4 py-3 text-slate-700">{c.timelineTitle}</td>
                  <td className="px-4 py-3 text-slate-700">{c.startDate.slice(0, 10)}</td>
                  <td className="px-4 py-3 text-slate-700">{c.endDate.slice(0, 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
