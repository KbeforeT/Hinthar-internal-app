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
  classRoom: { classCode: string };
  subject: { subjectName: string };
  teacher: { id: string; user: { name: string } };
};

async function api<T>(path: string): Promise<T> {
  const res = await fetch(`/api/backend/${path}`, { cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || `Request failed (${res.status})`);
  return data as T;
}

export default function TeacherTimetablePage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [teacherId, setTeacherId] = useState("");
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const qs = teacherId ? `?teacherId=${encodeURIComponent(teacherId)}` : "";
      const [tc, sc] = await Promise.all([
        api<Teacher[]>("resources/teachers"),
        api<Schedule[]>(`scheduling/schedules${qs}`),
      ]);
      setTeachers(tc);
      setSchedules(sc);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load timetable");
    } finally {
      setLoading(false);
    }
  }, [teacherId]);

  useEffect(() => { const id = setTimeout(() => { void load(); }, 0); return () => clearTimeout(id); }, [load]);

  return (
    <AdminShell title="Teacher Timetable">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/academic" className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-[#0F1F4B] hover:bg-slate-50">
              ← Academic App
            </Link>
            <h1 className="text-2xl font-bold text-[#0F1F4B]">Teacher Timetable</h1>
          </div>
          <select value={teacherId} onChange={(e) => setTeacherId(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F1F4B]">
            <option value="">All Teachers</option>
            {teachers.map((t) => <option key={t.id} value={t.id}>{t.user.name} ({t.teacherCode})</option>)}
          </select>
        </div>

        {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#0F1F4B] text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Teacher</th>
                <th className="px-4 py-3 font-semibold">Day</th>
                <th className="px-4 py-3 font-semibold">Time</th>
                <th className="px-4 py-3 font-semibold">Batch</th>
                <th className="px-4 py-3 font-semibold">Subject</th>
                <th className="px-4 py-3 font-semibold">ClassRoom</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Loading...</td></tr>
              ) : schedules.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No timetable slots found.</td></tr>
              ) : schedules.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{s.teacher.user.name}</td>
                  <td className="px-4 py-3 text-slate-700">{s.dayOfWeek}</td>
                  <td className="px-4 py-3 text-slate-700">{s.startTime} – {s.endTime}</td>
                  <td className="px-4 py-3 text-slate-700">{s.batch.batchCode}</td>
                  <td className="px-4 py-3 text-slate-700">{s.subject.subjectName}</td>
                  <td className="px-4 py-3 text-slate-700">{s.classRoom.classCode}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
