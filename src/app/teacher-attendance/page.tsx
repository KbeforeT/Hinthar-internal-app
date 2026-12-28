"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { TeacherCohortWorkspace } from "@/components/TeacherCohortWorkspace";
import { schoolDate } from "@/lib/date-utils";

type TeacherOpt = { id: string; fullName?: string; name?: string; teacherCode?: string };
type ScheduleOpt = {
  id: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  batch?: { batchCode?: string; level?: { levelName?: string } } | null;
  subject?: { subjectName?: string } | null;
  classRoom?: { classCode?: string } | null;
};
type TeacherAttRow = {
  id: string;
  sessionDate: string;
  teachingHours: string | number;
  status: "COMPLETED" | "ABSENT" | "SUBBED";
  teacher?: { id: string; user?: { name?: string } } | null;
  schedule?: ScheduleOpt | null;
};

const STATUS_BADGE: Record<string, string> = {
  COMPLETED: "bg-emerald-100 text-emerald-700",
  ABSENT: "bg-red-100 text-red-700",
  SUBBED: "bg-blue-100 text-blue-700",
};

function scheduleLabel(s?: ScheduleOpt | null): string {
  if (!s) return "—";
  return `${s.dayOfWeek} ${s.startTime}-${s.endTime} · ${s.subject?.subjectName || "Subject"} (${s.batch?.batchCode || s.classRoom?.classCode || ""})`;
}

export default function TeacherAttendancePage() {
  const [teachers, setTeachers] = useState<TeacherOpt[]>([]);
  const [schedules, setSchedules] = useState<ScheduleOpt[]>([]);
  const [rows, setRows] = useState<TeacherAttRow[]>([]);
  const [dateFilter, setDateFilter] = useState(() => schoolDate());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  const [form, setForm] = useState(() => ({
    teacherId: "",
    scheduleId: "",
    sessionDate: schoolDate(),
    teachingHours: "1.5",
    status: "COMPLETED" as "COMPLETED" | "ABSENT" | "SUBBED",
  }));

  const loadAll = useCallback(async () => {
    try {
      const qs = dateFilter ? `?date=${encodeURIComponent(dateFilter)}` : "";
      const [tRes, scRes, attRes] = await Promise.all([
        fetch("/api/teachers", { cache: "no-store" }),
        fetch("/api/backend/scheduling/schedules", { cache: "no-store" }),
        fetch(`/api/backend/scheduling/attendance/teacher${qs}`, { cache: "no-store" }),
      ]);
      const [tData, scData, attData] = await Promise.all([
        tRes.json().catch(() => ({ teachers: [] })),
        scRes.json().catch(() => []),
        attRes.json().catch(() => []),
      ]);
      setTeachers(Array.isArray(tData?.teachers) ? tData.teachers : []);
      setSchedules(Array.isArray(scData) ? scData : []);
      setRows(Array.isArray(attData) ? attData : []);
    } catch {
      setError("Failed to load teacher attendance.");
    }
  }, [dateFilter]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => void loadAll());
    return () => cancelAnimationFrame(raf);
  }, [loadAll]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setBanner("");
    try {
      const res = await fetch("/api/backend/scheduling/attendance/teacher", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teacherId: form.teacherId,
          scheduleId: form.scheduleId,
          sessionDate: form.sessionDate,
          teachingHours: Number(form.teachingHours),
          status: form.status,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = Array.isArray(data?.message) ? data.message.join(", ") : data?.message;
        setError(msg || "Could not mark teacher attendance.");
      } else {
        setBanner("Teacher attendance saved.");
        setDateFilter(form.sessionDate);
        await loadAll();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell title="Teacher Attendance">
      <div className="mb-5 space-y-4 rounded-2xl border border-black/[0.07] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04),0_6px_16px_rgba(0,0,0,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#1D1D1F]">Teacher Attendance</h2>
            <p className="text-xs text-[#86868B]">
              Record completed, absent, or subbed sessions with teaching hours for payroll.
            </p>
          </div>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="rounded-xl border border-black/[0.1] bg-white px-3 py-1.5 text-xs text-[#1D1D1F]"
          />
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}
        {banner && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700">
            {banner}
          </div>
        )}

        <form onSubmit={handleSave} className="grid gap-3 sm:grid-cols-6 sm:items-end">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#6E6E73]">Teacher *</label>
            <select
              required
              value={form.teacherId}
              onChange={(e) => setForm((p) => ({ ...p, teacherId: e.target.value }))}
              className="w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs"
            >
              <option value="">-- Teacher --</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName || t.name || t.teacherCode}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-[#6E6E73]">Schedule *</label>
            <select
              required
              value={form.scheduleId}
              onChange={(e) => setForm((p) => ({ ...p, scheduleId: e.target.value }))}
              className="w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs"
            >
              <option value="">-- Schedule --</option>
              {schedules.map((s) => (
                <option key={s.id} value={s.id}>
                  {scheduleLabel(s)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#6E6E73]">Date *</label>
            <input
              type="date"
              required
              value={form.sessionDate}
              onChange={(e) => setForm((p) => ({ ...p, sessionDate: e.target.value }))}
              className="w-full rounded-xl border border-black/[0.1] px-2 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#6E6E73]">Hours / Status</label>
            <div className="flex gap-1">
              <input
                type="number"
                step="0.25"
                min={0}
                required
                value={form.teachingHours}
                onChange={(e) => setForm((p) => ({ ...p, teachingHours: e.target.value }))}
                className="w-1/2 rounded-xl border border-black/[0.1] px-2 py-2 text-xs"
              />
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    status: e.target.value as "COMPLETED" | "ABSENT" | "SUBBED",
                  }))
                }
                className="w-1/2 rounded-xl border border-black/[0.1] bg-white px-1.5 py-2 text-xs"
              >
                <option value="COMPLETED">COMPLETED</option>
                <option value="ABSENT">ABSENT</option>
                <option value="SUBBED">SUBBED</option>
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-[#2E4777] px-4 py-2 text-xs font-semibold text-white hover:bg-[#243960] disabled:opacity-50"
          >
            {busy ? "Saving..." : "Save Session"}
          </button>
        </form>

        <div className="overflow-hidden rounded-xl border border-black/[0.06]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-black/[0.06] bg-[#F5F5F7] text-[11px] font-semibold uppercase text-[#6E6E73]">
              <tr>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Teacher</th>
                <th className="px-4 py-2.5">Schedule</th>
                <th className="px-4 py-2.5">Hours</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05]">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-[#86868B]">
                    No teacher attendance records for {dateFilter || "selected date"}.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2.5 font-mono">{r.sessionDate}</td>
                    <td className="px-4 py-2.5 font-medium text-[#1D1D1F]">
                      {r.teacher?.user?.name || "—"}
                    </td>
                    <td className="px-4 py-2.5 text-[#6E6E73]">{scheduleLabel(r.schedule)}</td>
                    <td className="px-4 py-2.5 font-mono">{String(r.teachingHours)}h</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          STATUS_BADGE[r.status] || "bg-zinc-100 text-zinc-700"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <TeacherCohortWorkspace hidePayrollButton />
    </AdminShell>
  );
}
