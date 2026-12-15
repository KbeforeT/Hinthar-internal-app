"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { schoolDate } from "@/lib/date-utils";

type GradeRule = {
  id: string;
  grade: string;
  minPct: number;
  maxPct: number;
  gradePoint?: number | null;
};

type GradeSystemItem = {
  id: string;
  name: string;
  isDefault: boolean;
  level?: { id: string; title: string } | null;
  rules: GradeRule[];
};

type ExamItem = {
  id: string;
  title: string;
  examDate: string;
  maxMarks: number;
  isLocked: boolean;
  classGroup?: { id: string; title: string } | null;
  course?: { id: string; title: string } | null;
  _count?: { marks: number };
};

type ExamMarkRow = {
  studentId: number;
  uniqueCode: string;
  name: string;
  obtainedMarks: string;
  gradeLabel?: string | null;
  remark?: string;
};

export default function GradingPage() {
  const [tab, setTab] = useState<"exams" | "systems">("exams");
  const [systems, setSystems] = useState<GradeSystemItem[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [classes, setClasses] = useState<{ id: string; title: string }[]>([]);
  const [courses, setCourses] = useState<{ id: string; title: string }[]>([]);
  const [levels, setLevels] = useState<{ id: string; title: string }[]>([]);

  const [selectedExam, setSelectedExam] = useState<ExamItem | null>(null);
  const [markRows, setMarkRows] = useState<ExamMarkRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  const [examForm, setExamForm] = useState({
    title: "",
    classId: "",
    courseId: "",
    levelId: "",
    examDate: schoolDate(),
    maxMarks: "100",
  });

  const [sysForm, setSysForm] = useState({
    name: "IGCSE O Level Scale",
    levelId: "",
    rulesText: "A*:90-100, A:80-89.99, B:70-79.99, C:60-69.99, D:50-59.99, E:40-49.99, U:0-39.99",
  });

  const loadAll = useCallback(async () => {
    setError("");
    try {
      const [sysRes, exRes, stRes] = await Promise.all([
        fetch("/api/grading/systems", { cache: "no-store" }),
        fetch("/api/grading/exams", { cache: "no-store" }),
        fetch("/api/students", { cache: "no-store" }),
      ]);
      const [sysData, exData, stData] = await Promise.all([
        sysRes.json().catch(() => []),
        exRes.json().catch(() => []),
        stRes.json().catch(() => ({})),
      ]);
      setSystems(Array.isArray(sysData) ? sysData : []);
      setExams(Array.isArray(exData) ? exData : []);
      const meta = stData?.meta || {};
      setClasses(Array.isArray(meta.classes) ? meta.classes : []);
      setCourses(Array.isArray(meta.courses) ? meta.courses : []);
      setLevels(Array.isArray(meta.levels) ? meta.levels : []);
    } catch {
      setError("Failed to load grading data.");
    }
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      void loadAll();
    });
    return () => cancelAnimationFrame(raf);
  }, [loadAll]);

  async function handleCreateExam(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setBanner("");
    try {
      const res = await fetch("/api/grading/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...examForm,
          maxMarks: Number(examForm.maxMarks || 100),
          classId: examForm.classId || undefined,
          courseId: examForm.courseId || undefined,
          levelId: examForm.levelId || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.message || "Could not create exam.");
      } else {
        setBanner("Exam created.");
        setExamForm((p) => ({ ...p, title: "" }));
        await loadAll();
      }
    } finally {
      setBusy(false);
    }
  }

  async function openMarksEditor(exam: ExamItem) {
    setSelectedExam(exam);
    setError("");
    try {
      const res = await fetch(`/api/grading/exams/${encodeURIComponent(exam.id)}/marks`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        setError(data?.message || "Failed to load exam roster.");
        return;
      }
      const existingByStudent = new Map<number, { obtainedMarks: number; gradeLabel?: string | null; remark?: string | null }>();
      for (const m of data.marks || []) {
        existingByStudent.set(m.studentId, m);
      }
      const enrolled = (data.classGroup?.enrollments || [])
        .map((enr: { student?: { id: number; uniqueCode: string; name: string; isFrozen?: boolean; deletedAt?: string | null } }) => enr.student)
        .filter((s: { id: number; isFrozen?: boolean; deletedAt?: string | null } | undefined) => s && !s.isFrozen && !s.deletedAt);

      const rows: ExamMarkRow[] = enrolled.map((s: { id: number; uniqueCode: string; name: string }) => {
        const prev = existingByStudent.get(s.id);
        return {
          studentId: s.id,
          uniqueCode: s.uniqueCode,
          name: s.name,
          obtainedMarks: prev ? String(prev.obtainedMarks) : "",
          gradeLabel: prev?.gradeLabel || null,
          remark: prev?.remark || "",
        };
      });
      setMarkRows(rows);
    } catch {
      setError("Network error while loading exam marks.");
    }
  }

  async function handleSaveMarks(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedExam) return;
    const payloadMarks = markRows
      .filter((r) => r.obtainedMarks.trim() !== "")
      .map((r) => ({
        studentId: r.studentId,
        obtainedMarks: Number(r.obtainedMarks),
        remark: r.remark?.trim() || undefined,
      }));
    setBusy(true);
    setError("");
    setBanner("");
    try {
      const res = await fetch(`/api/grading/exams/${encodeURIComponent(selectedExam.id)}/marks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ marks: payloadMarks }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.message || "Could not save marks.");
      } else {
        setBanner("Exam marks saved & grades resolved.");
        await openMarksEditor(selectedExam);
        await loadAll();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateGradeSystem(e: React.FormEvent) {
    e.preventDefault();
    const rules = sysForm.rulesText
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((item) => {
        const [grade, range] = item.split(":").map((x) => x.trim());
        const [minStr, maxStr] = (range || "").split("-").map((x) => x.trim());
        return { grade, minPct: Number(minStr), maxPct: Number(maxStr) };
      })
      .filter((r) => r.grade && !Number.isNaN(r.minPct) && !Number.isNaN(r.maxPct));

    setBusy(true);
    setError("");
    setBanner("");
    try {
      const res = await fetch("/api/grading/systems", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: sysForm.name,
          levelId: sysForm.levelId || undefined,
          isDefault: systems.length === 0,
          rules,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.message || "Could not save grading system.");
      } else {
        setBanner("Grading system created.");
        await loadAll();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell title="Exams & Grades">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-zinc-900">Exams &amp; Data-Driven Grading</h1>
            <p className="text-xs text-zinc-500">
              Define IGCSE / IAL grade rules, schedule exams, enter marks, and lock results.
            </p>
          </div>
          <div className="flex gap-2">
            {(["exams", "systems"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  tab === t
                    ? "bg-zinc-900 text-white"
                    : "border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
                }`}
              >
                {t === "exams" ? "Exams & Marks" : "Grading Systems"}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {banner && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {banner}
          </div>
        )}

        {tab === "exams" && (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateExam}
              className="grid gap-3 rounded-2xl border border-zinc-200 bg-white p-5 sm:grid-cols-6 sm:items-end"
            >
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-zinc-600">Exam Title *</label>
                <input
                  required
                  placeholder="e.g. Term 1 Physics Mock"
                  value={examForm.title}
                  onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Class</label>
                <select
                  value={examForm.classId}
                  onChange={(e) => setExamForm({ ...examForm, classId: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">-- Class --</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Subject</label>
                <select
                  value={examForm.courseId}
                  onChange={(e) => setExamForm({ ...examForm, courseId: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">-- Subject --</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Max Marks</label>
                <input
                  type="number"
                  min={1}
                  value={examForm.maxMarks}
                  onChange={(e) => setExamForm({ ...examForm, maxMarks: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-black"
              >
                + Add Exam
              </button>
            </form>

            <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold uppercase text-zinc-500">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Exam</th>
                    <th className="px-4 py-3">Class</th>
                    <th className="px-4 py-3">Subject</th>
                    <th className="px-4 py-3">Max</th>
                    <th className="px-4 py-3">Marks</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {exams.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-xs text-zinc-500">
                        No exams created yet.
                      </td>
                    </tr>
                  ) : (
                    exams.map((ex) => (
                      <tr key={ex.id} className="hover:bg-zinc-50">
                        <td className="px-4 py-3 font-mono text-xs">{ex.examDate}</td>
                        <td className="px-4 py-3 font-medium text-zinc-900">
                          {ex.title}
                          {ex.isLocked && (
                            <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                              Locked
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs">{ex.classGroup?.title || "-"}</td>
                        <td className="px-4 py-3 text-xs">{ex.course?.title || "-"}</td>
                        <td className="px-4 py-3 font-mono text-xs">{ex.maxMarks}</td>
                        <td className="px-4 py-3 font-mono text-xs">{ex._count?.marks ?? 0}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => void openMarksEditor(ex)}
                            className="rounded border border-zinc-300 px-2.5 py-1 text-xs font-medium hover:bg-zinc-100"
                          >
                            Enter Marks
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {selectedExam && (
              <form
                onSubmit={handleSaveMarks}
                className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <div>
                    <h2 className="text-sm font-bold text-zinc-900">
                      Marks Entry: {selectedExam.title} (Max {selectedExam.maxMarks})
                    </h2>
                  </div>
                  <button
                    type="submit"
                    disabled={busy || selectedExam.isLocked}
                    className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-black disabled:opacity-50"
                  >
                    {busy ? "Saving..." : "Save Marks & Compute Grades"}
                  </button>
                </div>
                {markRows.length === 0 ? (
                  <p className="text-xs text-zinc-500">
                    No active students enrolled in this exam&apos;s class.
                  </p>
                ) : (
                  <div className="divide-y divide-zinc-100">
                    {markRows.map((row, idx) => (
                      <div key={row.studentId} className="grid grid-cols-12 items-center gap-3 py-2 text-xs">
                        <div className="col-span-5 font-medium text-zinc-900">
                          {row.name}{" "}
                          <span className="font-mono text-zinc-400">{row.uniqueCode}</span>
                        </div>
                        <div className="col-span-3">
                          <input
                            type="number"
                            step="0.5"
                            min={0}
                            max={selectedExam.maxMarks}
                            value={row.obtainedMarks}
                            onChange={(e) => {
                              const next = [...markRows];
                              next[idx] = { ...row, obtainedMarks: e.target.value };
                              setMarkRows(next);
                            }}
                            placeholder={`0 - ${selectedExam.maxMarks}`}
                            className="w-full rounded border border-zinc-300 px-2.5 py-1.5 font-mono"
                          />
                        </div>
                        <div className="col-span-2 font-mono font-bold text-zinc-800">
                          Grade: {row.gradeLabel || "-"}
                        </div>
                        <div className="col-span-2">
                          <input
                            value={row.remark || ""}
                            onChange={(e) => {
                              const next = [...markRows];
                              next[idx] = { ...row, remark: e.target.value };
                              setMarkRows(next);
                            }}
                            placeholder="Remark"
                            className="w-full rounded border border-zinc-300 px-2.5 py-1.5"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </form>
            )}
          </div>
        )}

        {tab === "systems" && (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateGradeSystem}
              className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-3"
            >
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600">Scale Name *</label>
                  <input
                    required
                    value={sysForm.name}
                    onChange={(e) => setSysForm({ ...sysForm, name: e.target.value })}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-600">Education Level</label>
                  <select
                    value={sysForm.levelId}
                    onChange={(e) => setSysForm({ ...sysForm, levelId: e.target.value })}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">All Levels (Default)</option>
                    {levels.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-black"
                  >
                    + Save Grade System
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">
                  Grade Bands (Grade:Min-Max, comma separated)
                </label>
                <input
                  value={sysForm.rulesText}
                  onChange={(e) => setSysForm({ ...sysForm, rulesText: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono text-xs"
                />
              </div>
            </form>

            <div className="grid gap-4 md:grid-cols-2">
              {systems.map((sys) => (
                <div key={sys.id} className="rounded-2xl border border-zinc-200 bg-white p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-zinc-900">{sys.name}</h3>
                    <span className="text-xs text-zinc-500">{sys.level?.title || "All Levels"}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {sys.rules.map((r) => (
                      <span
                        key={r.id}
                        className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 font-mono text-xs"
                      >
                        <strong>{r.grade}</strong>: {r.minPct}–{r.maxPct}%
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
