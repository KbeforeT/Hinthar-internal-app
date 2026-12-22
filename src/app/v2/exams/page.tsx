"use client";

import React, { useEffect, useState } from "react";
import { V2PageHeader } from "@/components/V2PageHeader";
import { v2Fetch, type V2Batch, type V2Level } from "@/lib/v2-api";

interface TimetableRow {
  id: string;
  examDate: string;
  startTime: string;
  endTime: string;
  level?: V2Level;
  batch?: V2Batch | null;
  subject?: { subjectCode: string; subjectName: string };
  classRoom?: { classCode: string };
}
interface MarkRow {
  id: string;
  score: string | number;
  grade?: string | null;
  student?: { studentCode: string; user: { name: string } };
  examTimetable?: { examDate: string; subject?: { subjectName: string } };
}
interface Option { id: string; label: string; }

export default function V2ExamsPage() {
  const [timetables, setTimetables] = useState<TimetableRow[]>([]);
  const [marks, setMarks] = useState<MarkRow[]>([]);
  const [levels, setLevels] = useState<Option[]>([]);
  const [subjects, setSubjects] = useState<Option[]>([]);
  const [rooms, setRooms] = useState<Option[]>([]);
  const [students, setStudents] = useState<Option[]>([]);
  const [teachers, setTeachers] = useState<Option[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [levelId, setLevelId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [classId, setClassId] = useState("");
  const [examDate, setExamDate] = useState("2027-03-10");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("11:00");

  const [markExamId, setMarkExamId] = useState("");
  const [markStudentId, setMarkStudentId] = useState("");
  const [markTeacherId, setMarkTeacherId] = useState("");
  const [score, setScore] = useState("85");
  const [grade, setGrade] = useState("A");

  async function loadAll() {
    const [tt, mk, lv, sb, cr, st, tc] = await Promise.all([
      v2Fetch<TimetableRow[]>("exams/timetables").catch(() => []),
      v2Fetch<MarkRow[]>("exams/marks").catch(() => []),
      v2Fetch<V2Level[]>("resources/levels").catch(() => []),
      v2Fetch<Array<{ id: string; subjectCode: string; subjectName: string }>>("resources/subjects").catch(() => []),
      v2Fetch<Array<{ id: string; classCode: string }>>("resources/classrooms").catch(() => []),
      v2Fetch<Array<{ id: string; studentCode: string; user: { name: string } }>>("users/students").catch(() => []),
      v2Fetch<Array<{ id: string; user: { name: string } }>>("resources/teachers").catch(() => []),
    ]);
    setTimetables(tt); setMarks(mk);
    setLevels(lv.map((x) => ({ id: x.id, label: x.levelCode })));
    setSubjects(sb.map((x) => ({ id: x.id, label: `${x.subjectCode} - ${x.subjectName}` })));
    setRooms(cr.map((x) => ({ id: x.id, label: x.classCode })));
    setStudents(st.map((x) => ({ id: x.id, label: `${x.studentCode} - ${x.user.name}` })));
    setTeachers(tc.map((x) => ({ id: x.id, label: x.user.name })));
    if (lv[0]) setLevelId((p) => p || lv[0].id);
    if (sb[0]) setSubjectId((p) => p || sb[0].id);
    if (cr[0]) setClassId((p) => p || cr[0].id);
    if (tt[0]) setMarkExamId((p) => p || tt[0].id);
    if (st[0]) setMarkStudentId((p) => p || st[0].id);
    if (tc[0]) setMarkTeacherId((p) => p || tc[0].id);
  }

  useEffect(() => {
    void Promise.resolve().then(() => void loadAll());
  }, []);

  async function runAction(fn: () => Promise<unknown>, okText: string) {
    setMsg(null); setErr(null);
    try { await fn(); setMsg(okText); await loadAll(); } catch (e) { setErr((e as Error).message); }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B]">
      <V2PageHeader title="Exam Timetables & Marks" subtitle="Swimlanes 6 & 7 • Schedule Exams by Level & Record Student Marks" />
      <main className="max-w-6xl mx-auto px-6 py-6 space-y-6">
        {msg && <div className="rounded-lg bg-[#ECFDF5] border border-[#10B981] text-[#065F46] px-4 py-3 text-sm font-medium">{msg}</div>}
        {err && <div className="rounded-lg bg-[#FEF2F2] border border-[#EF4444] text-[#991B1B] px-4 py-3 text-sm font-medium">{err}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <form onSubmit={(e) => { e.preventDefault(); void runAction(() => v2Fetch("exams/timetables", { method: "POST", body: JSON.stringify({ levelId, subjectId, classId, examDate, startTime, endTime }) }), "Exam timetable created."); }} className="bg-white rounded-xl border border-[#E2E8F0] p-5 space-y-3">
            <h2 className="font-bold text-[#0F1F4B]">Create Exam Timetable (Academic)</h2>
            <div className="grid grid-cols-3 gap-2">
              <select value={levelId} onChange={(e) => setLevelId(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2 py-2 text-sm bg-white">{levels.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
              <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2 py-2 text-sm bg-white">{subjects.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
              <select value={classId} onChange={(e) => setClassId(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2 py-2 text-sm bg-white">{rooms.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2 py-2 text-sm" />
              <input value={startTime} onChange={(e) => setStartTime(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2 py-2 text-sm" />
              <input value={endTime} onChange={(e) => setEndTime(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2 py-2 text-sm" />
            </div>
            <button type="submit" className="w-full rounded-lg py-2 text-sm font-semibold bg-[#1E3A8A] text-white hover:bg-[#1E40AF] cursor-pointer">Save Exam Date</button>
          </form>

          <form onSubmit={(e) => { e.preventDefault(); void runAction(() => v2Fetch("exams/marks", { method: "POST", body: JSON.stringify({ examTimetableId: markExamId, studentId: markStudentId, gradedByTeacherId: markTeacherId, score: Number(score), grade }) }), "Exam mark saved."); }} className="bg-white rounded-xl border border-[#E2E8F0] p-5 space-y-3">
            <h2 className="font-bold text-[#0F1F4B]">Enter Exam Mark (Teacher)</h2>
            <select value={markExamId} onChange={(e) => setMarkExamId(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">{timetables.map((t) => <option key={t.id} value={t.id}>{t.examDate} • {t.level?.levelCode} • {t.subject?.subjectName}</option>)}</select>
            <div className="grid grid-cols-2 gap-2">
              <select value={markStudentId} onChange={(e) => setMarkStudentId(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2 py-2 text-sm bg-white">{students.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
              <select value={markTeacherId} onChange={(e) => setMarkTeacherId(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2 py-2 text-sm bg-white">{teachers.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input value={score} onChange={(e) => setScore(e.target.value)} placeholder="Score" className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
              <input value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="Grade" className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="w-full rounded-lg py-2 text-sm font-semibold bg-[#D4AF37] text-[#0F1F4B] hover:bg-[#B8941F] cursor-pointer">Save Mark</button>
          </form>
        </div>

        <section className="bg-white rounded-xl border border-[#E2E8F0] p-5 space-y-3">
          <h2 className="font-bold text-[#0F1F4B]">Recorded Exam Marks ({marks.length})</h2>
          <table className="w-full text-sm border-collapse">
            <thead><tr className="bg-[#0F1F4B] text-white text-left"><th className="p-3">Student</th><th className="p-3">Subject</th><th className="p-3">Date</th><th className="p-3">Score</th><th className="p-3">Grade</th></tr></thead>
            <tbody>
              {marks.map((m) => (
                <tr key={m.id} className="border-b border-[#E2E8F0]">
                  <td className="p-3 font-semibold">{m.student?.user.name}</td>
                  <td className="p-3">{m.examTimetable?.subject?.subjectName}</td>
                  <td className="p-3">{m.examTimetable?.examDate}</td>
                  <td className="p-3">{String(m.score)}</td>
                  <td className="p-3 font-bold text-[#1E3A8A]">{m.grade || "-"}</td>
                </tr>
              ))}
              {!marks.length && <tr><td colSpan={5} className="p-4 text-center text-[#64748B]">No exam marks recorded yet.</td></tr>}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}
