"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";

type Level = { id: string; levelCode: string; levelName: string };
type Batch = { id: string; batchCode: string };
type Subject = { id: string; subjectCode: string; subjectName: string };
type ClassRoom = { id: string; classCode: string };
type ExamTimetable = {
  id: string;
  examDate: string;
  startTime: string;
  endTime: string;
  level: Level;
  batch?: Batch | null;
  subject: Subject;
  classRoom: ClassRoom;
};
type ExamMark = {
  id: string;
  score: string | number;
  grade?: string | null;
  gradedDate: string;
  examTimetable: { examDate: string; level: Level; subject: Subject };
  student: { studentCode: string; user: { name: string } };
  gradedBy: { user: { name: string } };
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

export default function ExamTimetableAndMarksPage() {
  const [tab, setTab] = useState<"timetables" | "marks">("timetables");
  const [timetables, setTimetables] = useState<ExamTimetable[]>([]);
  const [marks, setMarks] = useState<ExamMark[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classRooms, setClassRooms] = useState<ClassRoom[]>([]);
  const [form, setForm] = useState({ levelId: "", batchId: "", subjectId: "", classId: "", examDate: "", startTime: "09:00", endTime: "11:00" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setErr("");
    try {
      const [tt, mk, lv, bt, sb, cr] = await Promise.all([
        api<ExamTimetable[]>("exams/timetables"),
        api<ExamMark[]>("exams/marks"),
        api<Level[]>("resources/levels"),
        api<Batch[]>("resources/batches"),
        api<Subject[]>("resources/subjects"),
        api<ClassRoom[]>("resources/classrooms"),
      ]);
      setTimetables(tt);
      setMarks(mk);
      setLevels(lv);
      setBatches(bt);
      setSubjects(sb);
      setClassRooms(cr);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load exams");
    }
  }, []);

  useEffect(() => { const id = setTimeout(() => { void load(); }, 0); return () => clearTimeout(id); }, [load]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await api("exams/timetables", "POST", {
        ...form,
        batchId: form.batchId || undefined,
      });
      setMsg("Exam timetable saved.");
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to save exam timetable");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell title="Exam Timetable & Marks">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/academic" className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-[#0F1F4B] hover:bg-slate-50">
              ← Academic App
            </Link>
            <h1 className="text-2xl font-bold text-[#0F1F4B]">Exam Timetable & Marks</h1>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setTab("timetables")} className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === "timetables" ? "bg-[#0F1F4B] text-white" : "border border-slate-200 bg-white text-[#0F1F4B]"}`}>
              Timetables ({timetables.length})
            </button>
            <button type="button" onClick={() => setTab("marks")} className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === "marks" ? "bg-[#0F1F4B] text-white" : "border border-slate-200 bg-white text-[#0F1F4B]"}`}>
              Marks ({marks.length})
            </button>
          </div>
        </div>

        {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}
        {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{msg}</div>}

        {tab === "timetables" && (
          <>
            <form onSubmit={onSubmit} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-4">
              <select required value={form.levelId} onChange={(e) => setForm((p) => ({ ...p, levelId: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
                <option value="">Select Level *</option>
                {levels.map((l) => <option key={l.id} value={l.id}>{l.levelCode}</option>)}
              </select>
              <select value={form.batchId} onChange={(e) => setForm((p) => ({ ...p, batchId: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
                <option value="">All Batches (optional)</option>
                {batches.map((b) => <option key={b.id} value={b.id}>{b.batchCode}</option>)}
              </select>
              <select required value={form.subjectId} onChange={(e) => setForm((p) => ({ ...p, subjectId: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
                <option value="">Select Subject *</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.subjectName}</option>)}
              </select>
              <select required value={form.classId} onChange={(e) => setForm((p) => ({ ...p, classId: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
                <option value="">Select ClassRoom *</option>
                {classRooms.map((r) => <option key={r.id} value={r.id}>{r.classCode}</option>)}
              </select>
              <input required type="date" value={form.examDate} onChange={(e) => setForm((p) => ({ ...p, examDate: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
              <input required type="time" value={form.startTime} onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
              <input required type="time" value={form.endTime} onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
              <button type="submit" disabled={busy} className="rounded-xl bg-[#0F1F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-50">
                Save Exam
              </button>
            </form>
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0F1F4B] text-white">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Time</th>
                    <th className="px-4 py-3 font-semibold">Level</th>
                    <th className="px-4 py-3 font-semibold">Batch</th>
                    <th className="px-4 py-3 font-semibold">Subject</th>
                    <th className="px-4 py-3 font-semibold">Room</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {timetables.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No exam timetables found.</td></tr>
                  ) : timetables.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{t.examDate}</td>
                      <td className="px-4 py-3 text-slate-700">{t.startTime} – {t.endTime}</td>
                      <td className="px-4 py-3 text-slate-700">{t.level.levelCode}</td>
                      <td className="px-4 py-3 text-slate-700">{t.batch?.batchCode || "All"}</td>
                      <td className="px-4 py-3 text-slate-700">{t.subject.subjectName}</td>
                      <td className="px-4 py-3 text-slate-700">{t.classRoom.classCode}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "marks" && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#0F1F4B] text-white">
                <tr>
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Level</th>
                  <th className="px-4 py-3 font-semibold">Subject</th>
                  <th className="px-4 py-3 font-semibold">Score</th>
                  <th className="px-4 py-3 font-semibold">Grade</th>
                  <th className="px-4 py-3 font-semibold">Graded By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {marks.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No exam marks found.</td></tr>
                ) : marks.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{m.student.user.name} ({m.student.studentCode})</td>
                    <td className="px-4 py-3 text-slate-700">{m.examTimetable.level.levelCode}</td>
                    <td className="px-4 py-3 text-slate-700">{m.examTimetable.subject.subjectName}</td>
                    <td className="px-4 py-3 text-slate-700">{String(m.score)}</td>
                    <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{m.grade || "-"}</td>
                    <td className="px-4 py-3 text-slate-700">{m.gradedBy.user.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
