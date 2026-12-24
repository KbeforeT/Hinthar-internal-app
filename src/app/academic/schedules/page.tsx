"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";

type Batch = { id: string; batchCode: string; level?: { levelCode: string } };
type ClassRoom = { id: string; classCode: string };
type Subject = { id: string; subjectCode: string; subjectName: string };
type Teacher = { id: string; teacherCode: string; user: { name: string } };
type Schedule = {
  id: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  batch: Batch;
  classRoom: ClassRoom;
  subject: Subject;
  teacher: Teacher;
};

const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];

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

export default function SchedulesPage() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [classRooms, setClassRooms] = useState<ClassRoom[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [form, setForm] = useState({
    batchId: "",
    classId: "",
    subjectId: "",
    teacherId: "",
    dayOfWeek: "MONDAY",
    startTime: "09:00",
    endTime: "10:00",
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const [sc, bt, cr, sb, tc] = await Promise.all([
        api<Schedule[]>("scheduling/schedules"),
        api<Batch[]>("resources/batches"),
        api<ClassRoom[]>("resources/classrooms"),
        api<Subject[]>("resources/subjects"),
        api<Teacher[]>("resources/teachers"),
      ]);
      setSchedules(sc);
      setBatches(bt);
      setClassRooms(cr);
      setSubjects(sb);
      setTeachers(tc);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load schedules");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { const id = setTimeout(() => { void load(); }, 0); return () => clearTimeout(id); }, [load]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await api("scheduling/schedules", "POST", form);
      setMsg("Schedule created.");
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to create schedule");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell title="Schedules & ClassRooms">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/academic" className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-[#0F1F4B] hover:bg-slate-50">
              ← Academic App
            </Link>
            <h1 className="text-2xl font-bold text-[#0F1F4B]">Schedules</h1>
          </div>
          <button type="button" onClick={() => void load()} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-[#0F1F4B] hover:bg-slate-50">
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}
        {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{msg}</div>}

        <form onSubmit={onSubmit} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-4">
          <select required value={form.batchId} onChange={(e) => setForm((p) => ({ ...p, batchId: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
            <option value="">Select Batch *</option>
            {batches.map((b) => <option key={b.id} value={b.id}>{b.batchCode}</option>)}
          </select>
          <select required value={form.classId} onChange={(e) => setForm((p) => ({ ...p, classId: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
            <option value="">Select ClassRoom *</option>
            {classRooms.map((r) => <option key={r.id} value={r.id}>{r.classCode}</option>)}
          </select>
          <select required value={form.subjectId} onChange={(e) => setForm((p) => ({ ...p, subjectId: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
            <option value="">Select Subject *</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.subjectCode} — {s.subjectName}</option>)}
          </select>
          <select required value={form.teacherId} onChange={(e) => setForm((p) => ({ ...p, teacherId: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
            <option value="">Select Teacher *</option>
            {teachers.map((t) => <option key={t.id} value={t.id}>{t.user.name} ({t.teacherCode})</option>)}
          </select>
          <select required value={form.dayOfWeek} onChange={(e) => setForm((p) => ({ ...p, dayOfWeek: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
            {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <input required type="time" value={form.startTime} onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
          <input required type="time" value={form.endTime} onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
          <button type="submit" disabled={busy} className="rounded-xl bg-[#0F1F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-50">
            Save Schedule
          </button>
        </form>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#0F1F4B] text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Day</th>
                <th className="px-4 py-3 font-semibold">Time</th>
                <th className="px-4 py-3 font-semibold">Batch</th>
                <th className="px-4 py-3 font-semibold">Subject</th>
                <th className="px-4 py-3 font-semibold">ClassRoom</th>
                <th className="px-4 py-3 font-semibold">Teacher</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {schedules.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No schedules found.</td></tr>
              ) : schedules.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{s.dayOfWeek}</td>
                  <td className="px-4 py-3 text-slate-700">{s.startTime} – {s.endTime}</td>
                  <td className="px-4 py-3 text-slate-700">{s.batch.batchCode}</td>
                  <td className="px-4 py-3 text-slate-700">{s.subject.subjectName}</td>
                  <td className="px-4 py-3 text-slate-700">{s.classRoom.classCode}</td>
                  <td className="px-4 py-3 text-slate-700">{s.teacher.user.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
