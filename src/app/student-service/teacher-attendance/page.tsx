"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";

type Teacher = { id: string; teacherCode: string; user: { name: string } };
type Schedule = {
  id: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  batch: { batchCode: string };
  subject: { subjectName: string };
};

const STATUSES = ["COMPLETED", "ABSENT", "SUBBED"] as const;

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

export default function TeacherAttendancePage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [form, setForm] = useState({
    teacherId: "",
    scheduleId: "",
    sessionDate: new Date().toISOString().slice(0, 10),
    teachingHours: 1,
    status: "COMPLETED",
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setErr("");
    try {
      const [tc, sc] = await Promise.all([
        api<Teacher[]>("resources/teachers"),
        api<Schedule[]>("scheduling/schedules"),
      ]);
      setTeachers(tc);
      setSchedules(sc);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load data");
    }
  }, []);

  useEffect(() => { const id = setTimeout(() => { void load(); }, 0); return () => clearTimeout(id); }, [load]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await api("scheduling/attendance/teacher", "POST", {
        ...form,
        teachingHours: Number(form.teachingHours),
      });
      setMsg("Teacher attendance saved.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to mark teacher attendance");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell title="Teacher Attendance">
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <Link href="/student-service" className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-[#0F1F4B] hover:bg-slate-50">
            ← Student Service App
          </Link>
          <h1 className="text-2xl font-bold text-[#0F1F4B]">Teacher Attendance</h1>
        </div>

        {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}
        {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{msg}</div>}

        <form onSubmit={onSubmit} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-2">
          <select required value={form.teacherId} onChange={(e) => setForm((p) => ({ ...p, teacherId: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
            <option value="">Select Teacher *</option>
            {teachers.map((t) => <option key={t.id} value={t.id}>{t.user.name} ({t.teacherCode})</option>)}
          </select>
          <select required value={form.scheduleId} onChange={(e) => setForm((p) => ({ ...p, scheduleId: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
            <option value="">Select Schedule Session *</option>
            {schedules.map((s) => (
              <option key={s.id} value={s.id}>
                {s.dayOfWeek} {s.startTime}-{s.endTime} · {s.batch.batchCode} · {s.subject.subjectName}
              </option>
            ))}
          </select>
          <input required type="date" value={form.sessionDate} onChange={(e) => setForm((p) => ({ ...p, sessionDate: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
          <input required type="number" step="0.25" min="0" value={form.teachingHours} onChange={(e) => setForm((p) => ({ ...p, teachingHours: Number(e.target.value) }))} placeholder="Teaching Hours" className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
          <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
            {STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
          </select>
          <div>
            <button type="submit" disabled={busy} className="rounded-xl bg-[#0F1F4B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-50">
              Mark Teacher Attendance
            </button>
          </div>
        </form>
      </div>
    </AdminShell>
  );
}
