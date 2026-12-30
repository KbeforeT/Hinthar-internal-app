"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { schoolDate } from "@/lib/date-utils";

type LevelItem = { id: string; levelCode?: string; levelName?: string; title?: string };
type SubjectItem = { id: string; subjectCode?: string; subjectName?: string; title?: string; levelId?: string };
type ClassRoomItem = { id: string; classCode?: string; title?: string; levelId?: string };
type TeacherItem = { id: string; teacherCode?: string; fullName?: string; name?: string };
type StudentItem = { id: string; studentCode?: string; name?: string };

type TimetableItem = {
  id: string;
  levelId: string;
  batchId?: string | null;
  subjectId: string;
  classId: string;
  examDate: string;
  startTime: string;
  endTime: string;
  level?: { id: string; levelCode?: string; levelName?: string } | null;
  batch?: { id: string; batchCode?: string } | null;
  subject?: { id: string; subjectCode?: string; subjectName?: string } | null;
  classRoom?: { id: string; classCode?: string } | null;
};

type ExamMarkItem = {
  id: string;
  examTimetableId: string;
  studentId: string;
  gradedByTeacherId: string;
  score: string | number;
  grade?: string | null;
  gradedDate: string;
  student?: { id: string; studentCode?: string; user?: { name?: string } } | null;
  gradedBy?: { id: string; teacherCode?: string; user?: { name?: string } } | null;
  examTimetable?: TimetableItem | null;
};

function extractError(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object") return fallback;
  const msg = (data as { message?: unknown; error?: unknown }).message ?? (data as { error?: unknown }).error;
  if (Array.isArray(msg)) return msg.join(", ");
  if (typeof msg === "string" && msg.trim()) return msg;
  return fallback;
}

export default function GradingPage() {
  const [activeLevelId, setActiveLevelId] = useState<string>("ALL");
  const [timetables, setTimetables] = useState<TimetableItem[]>([]);
  const [levels, setLevels] = useState<LevelItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [classRooms, setClassRooms] = useState<ClassRoomItem[]>([]);
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);

  const [selectedTimetable, setSelectedTimetable] = useState<TimetableItem | null>(null);
  const [marks, setMarks] = useState<ExamMarkItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  const [ttForm, setTtForm] = useState({
    levelId: "",
    subjectId: "",
    classId: "",
    examDate: schoolDate(),
    startTime: "09:00",
    endTime: "11:00",
  });

  const [markForm, setMarkForm] = useState({
    studentId: "",
    gradedByTeacherId: "",
    score: "",
    grade: "",
  });

  const loadAll = useCallback(async () => {
    setError("");
    try {
      const [ttRes, lvRes, sbRes, clRes, tcRes, stRes] = await Promise.all([
        fetch("/api/grading/timetables", { cache: "no-store" }),
        fetch("/api/levels", { cache: "no-store" }),
        fetch("/api/courses", { cache: "no-store" }),
        fetch("/api/classes", { cache: "no-store" }),
        fetch("/api/teachers", { cache: "no-store" }),
        fetch("/api/students", { cache: "no-store" }),
      ]);
      const [ttData, lvData, sbData, clData, tcData, stData] = await Promise.all([
        ttRes.json().catch(() => []),
        lvRes.json().catch(() => []),
        sbRes.json().catch(() => []),
        clRes.json().catch(() => []),
        tcRes.json().catch(() => ({ teachers: [] })),
        stRes.json().catch(() => []),
      ]);
      setTimetables(Array.isArray(ttData) ? ttData : []);
      setLevels(Array.isArray(lvData) ? lvData : []);
      setSubjects(Array.isArray(sbData) ? sbData : []);
      setClassRooms(Array.isArray(clData) ? clData : []);
      setTeachers(Array.isArray(tcData?.teachers) ? tcData.teachers : Array.isArray(tcData) ? tcData : []);
      setStudents(Array.isArray(stData) ? stData : []);
    } catch {
      setError("Failed to load exam data.");
    }
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      void loadAll();
    });
    return () => cancelAnimationFrame(raf);
  }, [loadAll]);

  const loadMarksForTimetable = useCallback(async (tt: TimetableItem) => {
    setSelectedTimetable(tt);
    setError("");
    try {
      const res = await fetch(
        `/api/grading/marks?examTimetableId=${encodeURIComponent(tt.id)}`,
        { cache: "no-store" },
      );
      const data = await res.json().catch(() => []);
      if (!res.ok) {
        setError(extractError(data, "Failed to load exam marks."));
        setMarks([]);
        return;
      }
      setMarks(Array.isArray(data) ? data : []);
    } catch {
      setError("Network error while loading exam marks.");
    }
  }, []);

  async function handleCreateTimetable(e: React.FormEvent) {
    e.preventDefault();
    const levelId = ttForm.levelId || (activeLevelId !== "ALL" ? activeLevelId : "");
    if (!levelId || !ttForm.subjectId || !ttForm.classId) {
      setError("Level, subject, and classroom are required.");
      return;
    }
    setBusy(true);
    setError("");
    setBanner("");
    try {
      const res = await fetch("/api/grading/timetables", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          levelId,
          subjectId: ttForm.subjectId,
          classId: ttForm.classId,
          examDate: ttForm.examDate,
          startTime: ttForm.startTime,
          endTime: ttForm.endTime,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(extractError(data, "Could not create exam timetable."));
      } else {
        setBanner("Exam timetable created.");
        await loadAll();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveMark(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTimetable) return;
    if (!markForm.studentId || markForm.score.trim() === "") {
      setError("Student and score are required.");
      return;
    }
    setBusy(true);
    setError("");
    setBanner("");
    try {
      const payload: Record<string, unknown> = {
        examTimetableId: selectedTimetable.id,
        studentId: markForm.studentId,
        score: Number(markForm.score),
      };
      if (markForm.gradedByTeacherId) payload.gradedByTeacherId = markForm.gradedByTeacherId;
      if (markForm.grade.trim()) payload.grade = markForm.grade.trim();

      const res = await fetch("/api/grading/marks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(extractError(data, "Could not save exam mark."));
      } else {
        setBanner("Exam mark saved.");
        setMarkForm((prev) => ({ ...prev, studentId: "", score: "", grade: "" }));
        await loadMarksForTimetable(selectedTimetable);
      }
    } finally {
      setBusy(false);
    }
  }

  const effectiveLevelId = ttForm.levelId || (activeLevelId !== "ALL" ? activeLevelId : "");
  const visibleClasses = effectiveLevelId
    ? classRooms.filter((c) => !c.levelId || c.levelId === effectiveLevelId)
    : classRooms;
  const visibleSubjects = effectiveLevelId
    ? subjects.filter((s) => !s.levelId || s.levelId === effectiveLevelId)
    : subjects;
  const visibleTimetables =
    activeLevelId === "ALL"
      ? timetables
      : timetables.filter((ex) => ex.levelId === activeLevelId);

  return (
    <AdminShell title="Exams & Marks">
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold text-zinc-900">Exams &amp; Marks</h1>
          <p className="text-xs text-zinc-500">
            Schedule exam timetables and enter marks. Letter grades (A*–U) are auto-computed if left blank.
          </p>
        </div>

        {error && (
          <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {banner && (
          <div className="rounded-none border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] px-4 py-3 text-sm text-emerald-700">
            {banner}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 rounded-none border border-zinc-200 bg-white p-3">
          <span className="px-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Level:
          </span>
          <button
            type="button"
            onClick={() => {
              setActiveLevelId("ALL");
              setTtForm((p) => ({ ...p, levelId: "" }));
            }}
            className={`rounded-none px-3 py-1.5 text-xs font-semibold transition ${
              activeLevelId === "ALL"
                ? "bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] text-white"
                : "border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100"
            }`}
          >
            All ({timetables.length})
          </button>
          {levels.map((lv) => {
            const count = timetables.filter((t) => t.levelId === lv.id).length;
            const label = lv.levelName || lv.title || lv.levelCode || lv.id;
            return (
              <button
                key={lv.id}
                type="button"
                onClick={() => {
                  setActiveLevelId(lv.id);
                  setTtForm((p) => ({ ...p, levelId: lv.id, classId: "", subjectId: "" }));
                }}
                className={`rounded-none px-3 py-1.5 text-xs font-semibold transition ${
                  activeLevelId === lv.id
                    ? "bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] text-white"
                    : "border border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100"
                }`}
              >
                {label} ({count})
              </button>
            );
          })}
        </div>

        <form
          onSubmit={handleCreateTimetable}
          className="grid gap-3 rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 sm:grid-cols-3 lg:grid-cols-6 sm:items-end"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600">Level *</label>
            <select
              required
              value={effectiveLevelId}
              onChange={(e) =>
                setTtForm({ ...ttForm, levelId: e.target.value, subjectId: "", classId: "" })
              }
              className="w-full rounded-none border border-zinc-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">-- Level --</option>
              {levels.map((lv) => (
                <option key={lv.id} value={lv.id}>
                  {lv.levelName || lv.title || lv.levelCode}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600">Subject *</label>
            <select
              required
              value={ttForm.subjectId}
              onChange={(e) => setTtForm({ ...ttForm, subjectId: e.target.value })}
              className="w-full rounded-none border border-zinc-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">-- Subject --</option>
              {visibleSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.subjectName || s.title || s.subjectCode}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600">Classroom *</label>
            <select
              required
              value={ttForm.classId}
              onChange={(e) => setTtForm({ ...ttForm, classId: e.target.value })}
              className="w-full rounded-none border border-zinc-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">-- Classroom --</option>
              {visibleClasses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.classCode || c.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600">Exam Date *</label>
            <input
              type="date"
              required
              value={ttForm.examDate}
              onChange={(e) => setTtForm({ ...ttForm, examDate: e.target.value })}
              className="w-full rounded-none border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600">Start – End *</label>
            <div className="flex gap-1">
              <input
                type="time"
                required
                value={ttForm.startTime}
                onChange={(e) => setTtForm({ ...ttForm, startTime: e.target.value })}
                className="w-1/2 rounded-none border border-zinc-300 px-2 py-2 text-xs"
              />
              <input
                type="time"
                required
                value={ttForm.endTime}
                onChange={(e) => setTtForm({ ...ttForm, endTime: e.target.value })}
                className="w-1/2 rounded-none border border-zinc-300 px-2 py-2 text-xs"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--hinthar-navy-hover)] disabled:opacity-50"
          >
            + Add Timetable
          </button>
        </form>

        <div className="overflow-hidden rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold uppercase text-zinc-500">
              <tr>
                <th className="px-4 py-3">Date &amp; Time</th>
                <th className="px-4 py-3">Level</th>
                <th className="px-4 py-3">Subject</th>
                <th className="px-4 py-3">Classroom</th>
                <th className="px-4 py-3">Batch</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {visibleTimetables.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-zinc-500">
                    No exam timetables scheduled yet.
                  </td>
                </tr>
              ) : (
                visibleTimetables.map((tt) => (
                  <tr
                    key={tt.id}
                    className={`hover:bg-zinc-50 ${
                      selectedTimetable?.id === tt.id ? "bg-[var(--hinthar-navy)]/5" : ""
                    }`}
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">
                      <div>{tt.examDate}</div>
                      <div className="text-[11px] text-zinc-500">
                        {tt.startTime} – {tt.endTime}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-[var(--hinthar-navy)]">
                      {tt.level?.levelName || tt.level?.levelCode || tt.levelId}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-zinc-900">
                      {tt.subject?.subjectName || tt.subject?.subjectCode || tt.subjectId}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono">
                      {tt.classRoom?.classCode || tt.classId}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-500">
                      {tt.batch?.batchCode || "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void loadMarksForTimetable(tt)}
                        className="rounded border border-zinc-300 px-2.5 py-1 text-xs font-medium hover:bg-zinc-100"
                      >
                        Marks
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {selectedTimetable && (
          <div className="space-y-4 rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-3">
              <div>
                <h2 className="text-sm font-bold text-zinc-900">
                  Marks: {selectedTimetable.subject?.subjectName || selectedTimetable.subjectId} (
                  {selectedTimetable.level?.levelName || selectedTimetable.levelId})
                </h2>
                <p className="text-xs text-zinc-500">
                  {selectedTimetable.examDate} · {selectedTimetable.startTime}–
                  {selectedTimetable.endTime} · Room{" "}
                  {selectedTimetable.classRoom?.classCode || selectedTimetable.classId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTimetable(null)}
                className="rounded border border-zinc-200 px-2.5 py-1 text-xs text-zinc-600 hover:bg-zinc-100"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSaveMark} className="grid gap-3 sm:grid-cols-5 sm:items-end">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Student *</label>
                <select
                  required
                  value={markForm.studentId}
                  onChange={(e) => setMarkForm({ ...markForm, studentId: e.target.value })}
                  className="w-full rounded-none border border-zinc-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="">-- Student --</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name || s.studentCode || s.id}
                      {s.studentCode ? ` (${s.studentCode})` : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">
                  Graded By Teacher *
                </label>
                <select
                  required
                  value={markForm.gradedByTeacherId}
                  onChange={(e) => setMarkForm({ ...markForm, gradedByTeacherId: e.target.value })}
                  className="w-full rounded-none border border-zinc-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="">-- Teacher --</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName || t.name || t.teacherCode || t.id}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Score *</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={100}
                  required
                  placeholder="0 - 100"
                  value={markForm.score}
                  onChange={(e) => setMarkForm({ ...markForm, score: e.target.value })}
                  className="w-full rounded-none border border-zinc-300 px-3 py-2 font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">
                  Grade (optional)
                </label>
                <input
                  placeholder="Auto (A*–U)"
                  value={markForm.grade}
                  onChange={(e) => setMarkForm({ ...markForm, grade: e.target.value })}
                  className="w-full rounded-none border border-zinc-300 px-3 py-2 font-mono text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="rounded-none bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-black disabled:opacity-50"
              >
                {busy ? "Saving..." : "Save Mark"}
              </button>
            </form>

            <div className="overflow-hidden rounded-none border border-zinc-200">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold uppercase text-zinc-500">
                  <tr>
                    <th className="px-4 py-2.5">Student</th>
                    <th className="px-4 py-2.5">Score</th>
                    <th className="px-4 py-2.5">Grade</th>
                    <th className="px-4 py-2.5">Graded By</th>
                    <th className="px-4 py-2.5">Graded Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {marks.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-zinc-500">
                        No marks recorded for this exam yet.
                      </td>
                    </tr>
                  ) : (
                    marks.map((m) => (
                      <tr key={m.id}>
                        <td className="px-4 py-2.5 font-medium text-zinc-900">
                          {m.student?.user?.name || m.studentId}
                        </td>
                        <td className="px-4 py-2.5 font-mono">{String(m.score)}</td>
                        <td className="px-4 py-2.5 font-mono font-bold text-[var(--hinthar-navy)]">
                          {m.grade || "—"}
                        </td>
                        <td className="px-4 py-2.5 text-zinc-600">
                          {m.gradedBy?.user?.name || m.gradedByTeacherId}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-zinc-500">
                          {new Date(m.gradedDate).toLocaleDateString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
