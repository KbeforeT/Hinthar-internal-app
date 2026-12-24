"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";

type Student = { id: string; studentCode: string; user: { name: string } };
type Schedule = {
  id: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  batch: { batchCode: string };
  subject: { subjectName: string };
};

const STATUSES = ["PRESENT", "ABSENT", "LATE", "EXCUSED"] as const;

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

export default function StudentAttendancePage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [form, setForm] = useState({
    studentId: "",
    scheduleId: "",
    attendanceDate: new Date().toISOString().slice(0, 10),
    status: "PRESENT",
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setErr("");
    try {
      const [st, sc] = await Promise.all([
        api<Student[]>("users/students"),
        api<Schedule[]>("scheduling/schedules"),
      ]);
      setStudents(st);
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
      await api("scheduling/attendance/student", "POST", form);
      setMsg("Student attendance saved.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to mark attendance");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell title="Student Attendance">
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <Link href="/student-service" className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-[#0F1F4B] hover:bg-slate-50">
            ← Student Service App
          </Link>
          <h1 className="text-2xl font-bold text-[#0F1F4B]">Student Attendance</h1>
        </div>

        {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}
        {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{msg}</div>}

        <form onSubmit={onSubmit} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-2">
          <select required value={form.scheduleId} onChange={(e) => setForm((p) => ({ ...p, scheduleId: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
            <option value="">Select Schedule Session *</option>
            {schedules.map((s) => (
              <option key={s.id} value={s.id}>
                {s.dayOfWeek} {s.startTime}-{s.endTime} · {s.batch.batchCode} · {s.subject.subjectName}
              </option>
            ))}
          </select>
          <select required value={form.studentId} onChange={(e) => setForm((p) => ({ ...p, studentId: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
            <option value="">Select Student *</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{s.user.name} ({s.studentCode})</option>
            ))}
          </select>
          <input required type="date" value={form.attendanceDate} onChange={(e) => setForm((p) => ({ ...p, attendanceDate: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
          <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
            {STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
          </select>
          <div className="md:col-span-2">
            <button type="submit" disabled={busy} className="rounded-xl bg-[#0F1F4B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-50">
              Mark Student Attendance
            </button>
          </div>
        </form>
      </div>
    </AdminShell>
  );
}
