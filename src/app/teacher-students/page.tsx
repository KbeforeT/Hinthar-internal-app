"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";

type SubjectOpt = { id: string; subjectCode: string; subjectName: string };
type LevelOpt = { id: string; levelCode: string; levelName: string };
type EnrollmentInfo = {
  id: string;
  batch?: { batchCode?: string } | null;
  level?: { levelName?: string; levelCode?: string } | null;
  major?: { majorName?: string } | null;
};
type TeacherStudent = {
  id: string;
  studentCode: string;
  user?: { id: string; name: string; email: string; phoneNumber?: string | null } | null;
  enrollments?: EnrollmentInfo[];
};

export default function TeacherStudentsPage() {
  const [subjectId, setSubjectId] = useState("");
  const [levelId, setLevelId] = useState("");
  const [subjects, setSubjects] = useState<SubjectOpt[]>([]);
  const [levels, setLevels] = useState<LevelOpt[]>([]);
  const [students, setStudents] = useState<TeacherStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async (subj: string, lvl: string) => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams();
      if (subj) qs.set("subjectId", subj);
      if (lvl) qs.set("levelId", lvl);
      const qStr = qs.toString() ? `?${qs.toString()}` : "";
      const res = await fetch(`/api/backend/users/students/my-classes${qStr}`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = Array.isArray(data?.message) ? data.message.join(", ") : data?.message;
        setError(msg || "Could not load students.");
        setStudents([]);
        return;
      }
      setSubjects(Array.isArray(data?.subjects) ? data.subjects : []);
      setLevels(Array.isArray(data?.levels) ? data.levels : []);
      setStudents(Array.isArray(data?.students) ? data.students : []);
    } catch {
      setError("Network error while loading students.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(() => void loadData(subjectId, levelId));
    return () => cancelAnimationFrame(raf);
  }, [loadData, subjectId, levelId]);

  return (
    <AdminShell title="My Students">
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3 rounded-none border border-black/[0.07] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04),0_6px_16px_rgba(0,0,0,0.03)]">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-[var(--hinthar-text)]">My Students</h1>
            <p className="text-xs text-[var(--hinthar-muted)]">
              Students in subjects you are scheduled to teach. Filter by Subject first, then Level.
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--hinthar-muted)]">Subject</label>
              <select
                value={subjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value);
                  setLevelId("");
                }}
                className="min-w-44 rounded-none border border-black/[0.1] bg-white px-3 py-2 text-xs text-[var(--hinthar-text)]"
              >
                <option value="">All Subjects</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.subjectName} ({s.subjectCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--hinthar-muted)]">Level</label>
              <select
                value={levelId}
                onChange={(e) => setLevelId(e.target.value)}
                disabled={!subjectId && levels.length === 0}
                className="min-w-40 rounded-none border border-black/[0.1] bg-white px-3 py-2 text-xs text-[var(--hinthar-text)] disabled:opacity-50"
              >
                <option value="">All Levels</option>
                {levels.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.levelName} ({l.levelCode})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-4 py-3 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="overflow-hidden rounded-none border border-black/[0.07] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] shadow-[0_1px_3px_rgba(0,0,0,0.04),0_6px_16px_rgba(0,0,0,0.03)]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-black/[0.06] bg-[var(--hinthar-navy-light)] text-[11px] font-semibold uppercase text-[var(--hinthar-muted)]">
              <tr>
                <th className="px-4 py-3">Student Code</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Active Batch / Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[var(--hinthar-muted)]">
                    Loading students…
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[var(--hinthar-muted)]">
                    No students found for the selected subject and level.
                  </td>
                </tr>
              ) : (
                students.map((st) => (
                  <tr key={st.id} className="hover:bg-black/[0.015]">
                    <td className="px-4 py-3 font-mono text-[var(--hinthar-navy)]">{st.studentCode}</td>
                    <td className="px-4 py-3 font-medium text-[var(--hinthar-text)]">
                      {st.user?.name || "—"}
                    </td>
                    <td className="px-4 py-3 text-[var(--hinthar-muted)]">{st.user?.email || "—"}</td>
                    <td className="px-4 py-3 text-[var(--hinthar-muted)]">{st.user?.phoneNumber || "—"}</td>
                    <td className="px-4 py-3 text-[var(--hinthar-muted)]">
                      {(st.enrollments || [])
                        .map(
                          (enr) =>
                            `${enr.level?.levelName || enr.level?.levelCode || ""} ${enr.batch?.batchCode ? `(${enr.batch.batchCode})` : ""}`.trim(),
                        )
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
