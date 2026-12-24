"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";

type TeacherHours = {
  teacherId: string;
  teacherName: string;
  totalSessions: number;
  totalHours: number;
  byLevel: Record<string, { levelCode: string; sessions: number; hours: number }>;
};
type TeachingHoursResp = {
  window: { from: string; to: string; mode: string };
  rawCount: number;
  deduplicatedSessionCount: number;
  teachers: TeacherHours[];
};

export default function TeachingHoursPage() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [monthMode, setMonthMode] = useState<"CALENDAR" | "CUTOFF_26_25">("CALENDAR");
  const [data, setData] = useState<TeachingHoursResp | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const res = await fetch(
        `/api/backend/payroll/teaching-hours?month=${encodeURIComponent(month)}&monthMode=${monthMode}`,
        { cache: "no-store" }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.message || `Request failed (${res.status})`);
      setData(json as TeachingHoursResp);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load teaching hours");
    } finally {
      setLoading(false);
    }
  }, [month, monthMode]);

  useEffect(() => { const id = setTimeout(() => { void load(); }, 0); return () => clearTimeout(id); }, [load]);

  return (
    <AdminShell title="Teaching Hours">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/student-service" className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-[#0F1F4B] hover:bg-slate-50">
              ← Student Service App
            </Link>
            <h1 className="text-2xl font-bold text-[#0F1F4B]">Teaching Hours</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F1F4B]" />
            <select value={monthMode} onChange={(e) => setMonthMode(e.target.value as "CALENDAR" | "CUTOFF_26_25")} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F1F4B]">
              <option value="CALENDAR">Calendar Month</option>
              <option value="CUTOFF_26_25">26th–25th Cutoff</option>
            </select>
          </div>
        </div>

        {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

        {data && (
          <div className="text-xs text-slate-500">
            Period: {data.window.from} → {data.window.to} · Combined sessions deduplicated: {data.deduplicatedSessionCount} (raw: {data.rawCount})
          </div>
        )}

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#0F1F4B] text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Teacher</th>
                <th className="px-4 py-3 font-semibold">Total Sessions</th>
                <th className="px-4 py-3 font-semibold">Total Hours</th>
                <th className="px-4 py-3 font-semibold">Hours by Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">Loading...</td></tr>
              ) : !data || data.teachers.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">No teaching hours in this period.</td></tr>
              ) : data.teachers.map((t) => (
                <tr key={t.teacherId} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{t.teacherName}</td>
                  <td className="px-4 py-3 text-slate-700">{t.totalSessions}</td>
                  <td className="px-4 py-3 text-slate-700">{t.totalHours}h</td>
                  <td className="px-4 py-3 text-slate-700">
                    {Object.values(t.byLevel).map((l) => `${l.levelCode}: ${l.hours}h (${l.sessions})`).join(" · ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
