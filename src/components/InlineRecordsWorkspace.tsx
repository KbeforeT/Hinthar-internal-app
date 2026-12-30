"use client";

import React, { useEffect, useState } from "react";
import { useBrowserSyncStore } from "@/components/BrowserSyncStoreProvider";

type FormMode = "none" | "student" | "class" | "parent";

type ParentOption = {
  id: string;
  parentCode: string;
  name: string;
};

type StudentOption = {
  id: number | string;
  uniqueCode?: string;
  name?: string;
  full_name?: string;
};

type TeacherOption = {
  id: string;
  teacherCode?: string;
  name: string;
};

interface InlineRecordsWorkspaceProps {
  onUpdated?: () => void | Promise<void>;
}

export function InlineRecordsWorkspace({
  onUpdated,
}: InlineRecordsWorkspaceProps) {
  const { enqueueRequest } = useBrowserSyncStore();
  const [activeForm, setActiveForm] = useState<FormMode>("none");
  const [parents, setParents] = useState<ParentOption[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Student form state
  const [studentName, setStudentName] = useState("");
  const [studentCode, setStudentCode] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [studentPhone, setStudentPhone] = useState("");
  const [academicYear, setAcademicYear] = useState("2026");
  const [classLabel, setClassLabel] = useState("");
  const [studentParentId, setStudentParentId] = useState("");

  // Class form state
  const [className, setClassName] = useState("");
  const [classCode, setClassCode] = useState("");
  const [classLevel, setClassLevel] = useState("");
  const [classTeacherId, setClassTeacherId] = useState("");

  // Parent form state
  const [parentCode, setParentCode] = useState("");
  const [parentName, setParentName] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [parentEmail, setParentEmail] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [parentStudentIds, setParentStudentIds] = useState<number[]>([]);

  async function refreshLookups() {
    try {
      const [pRes, sRes, tRes] = await Promise.all([
        fetch("/api/parents", { cache: "no-store" }).catch(() => null),
        fetch("/api/students", { cache: "no-store" }).catch(() => null),
        fetch("/api/teachers", { cache: "no-store" }).catch(() => null),
      ]);

      if (pRes && pRes.ok) {
        const pJson = await pRes.json().catch(() => ({}));
        setParents(Array.isArray(pJson.parents) ? pJson.parents : []);
      }
      if (sRes && sRes.ok) {
        const sJson = await sRes.json().catch(() => ({}));
        const sList = Array.isArray(sJson.students)
          ? sJson.students
          : Array.isArray(sJson.results)
            ? sJson.results
            : Array.isArray(sJson)
              ? sJson
              : [];
        setStudents(sList);
      }
      if (tRes && tRes.ok) {
        const tJson = await tRes.json().catch(() => ({}));
        const tList = Array.isArray(tJson.teachers)
          ? tJson.teachers
          : Array.isArray(tJson)
            ? tJson
            : [];
        setTeachers(tList);
      }
    } catch {
      // Ignore lookup errors
    }
  }

  useEffect(() => {
    if (activeForm !== "none") {
      const timer = setTimeout(() => {
        setError("");
        setMessage("");
        void refreshLookups();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [activeForm]);

  function toggleForm(mode: Exclude<FormMode, "none">) {
    setActiveForm((prev) => (prev === mode ? "none" : mode));
  }

  function addStudentToParent() {
    const numId = Number(selectedStudentId);
    if (!numId) return;
    setParentStudentIds((prev) => (prev.includes(numId) ? prev : [...prev, numId]));
    setSelectedStudentId("");
  }

  function removeStudentFromParent(id: number) {
    setParentStudentIds((prev) => prev.filter((item) => item !== id));
  }

  async function handleStudentSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      enqueueRequest({
        url: "/api/students",
        method: "POST",
        body: JSON.stringify({
          name: studentName.trim(),
          uniqueCode: studentCode.trim() || undefined,
          email: studentEmail.trim() || undefined,
          phone: studentPhone.trim() || undefined,
          academicYear: academicYear.trim() || undefined,
          className: classLabel.trim() || undefined,
          parentId: studentParentId || undefined,
        }),
      });
      setStudentName("");
      setStudentCode("");
      setStudentEmail("");
      setStudentPhone("");
      setClassLabel("");
      setStudentParentId("");
      setMessage("Student staged in browser (auto-saves on screen switch or refresh).");
      if (onUpdated) await onUpdated();
    } finally {
      setSaving(false);
    }
  }

  async function handleClassSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      enqueueRequest({
        url: "/api/classes",
        method: "POST",
        body: JSON.stringify({
          name: className.trim(),
          code: classCode.trim() || undefined,
          levelName: classLevel.trim() || undefined,
          teacherId: classTeacherId || undefined,
        }),
      });
      setClassName("");
      setClassCode("");
      setClassLevel("");
      setClassTeacherId("");
      setMessage("Class staged in browser (auto-saves on screen switch or refresh).");
      if (onUpdated) await onUpdated();
    } finally {
      setSaving(false);
    }
  }

  async function handleParentSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      enqueueRequest({
        url: "/api/parents",
        method: "POST",
        body: JSON.stringify({
          parentCode: parentCode.trim() || undefined,
          name: parentName.trim(),
          phone: parentPhone.trim() || undefined,
          email: parentEmail.trim() || undefined,
          studentIds: parentStudentIds.map(Number),
        }),
      });
      setParentCode("");
      setParentName("");
      setParentPhone("");
      setParentEmail("");
      setParentStudentIds([]);
      setMessage("Parent staged in browser (auto-saves on screen switch or refresh).");
      if (onUpdated) await onUpdated();
    } finally {
      setSaving(false);
    }
  }

  const cardClass = "border rounded-none p-5 space-y-4 bg-white border-zinc-200 text-zinc-900";

  const inputClass =
    "w-full border border-zinc-300 rounded-none px-3 py-2 text-sm text-zinc-900 bg-white";

  if (activeForm === "none" && !error && !message) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2.5">

        {activeForm !== "none" && (
          <button
            type="button"
            onClick={() => setActiveForm("none")}
            className="px-3 py-2 rounded-none border border-zinc-300 bg-white text-zinc-900 text-xs font-medium hover:bg-zinc-100"
          >
            Hide Form
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {message && (
        <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          {message}
        </div>
      )}

      {activeForm === "student" && (
        <form onSubmit={handleStudentSubmit} className={cardClass}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500">
              Create Student
            </h3>
            <button
              type="button"
              onClick={() => setActiveForm("none")}
              className="text-xs text-zinc-500 hover:underline"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">
                Student Name *
              </label>
              <input
                required
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">
                Student Code
              </label>
              <input
                value={studentCode}
                onChange={(e) => setStudentCode(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">
                Academic Year
              </label>
              <input
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">
                Class Label
              </label>
              <input
                value={classLabel}
                onChange={(e) => setClassLabel(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">
                Phone
              </label>
              <input
                value={studentPhone}
                onChange={(e) => setStudentPhone(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">
                Email
              </label>
              <input
                type="email"
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div className="max-w-sm">
            <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">
              Parent / Guardian
            </label>
            <select
              value={studentParentId}
              onChange={(e) => setStudentParentId(e.target.value)}
              className={inputClass}
            >
              <option value="">-- Choose a parent --</option>
              {parents.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.parentCode})
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-none bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50"
            >
              {saving ? "Saving..." : "+ Save Student"}
            </button>
          </div>
        </form>
      )}

      {activeForm === "class" && (
        <form onSubmit={handleClassSubmit} className={cardClass}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500">
              Create Class
            </h3>
            <button
              type="button"
              onClick={() => setActiveForm("none")}
              className="text-xs text-zinc-500 hover:underline"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">
                Class Name *
              </label>
              <input
                required
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">
                Class Code
              </label>
              <input
                value={classCode}
                onChange={(e) => setClassCode(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">
                Level / Year
              </label>
              <input
                value={classLevel}
                onChange={(e) => setClassLevel(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">
                Teacher
              </label>
              <select
                value={classTeacherId}
                onChange={(e) => setClassTeacherId(e.target.value)}
                className={inputClass}
              >
                <option value="">-- Choose a teacher --</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} {t.teacherCode ? `(${t.teacherCode})` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-none bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50"
            >
              {saving ? "Saving..." : "+ Save Class"}
            </button>
          </div>
        </form>
      )}

      {activeForm === "parent" && (
        <form onSubmit={handleParentSubmit} className={cardClass}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500">
              Create Parent / Guardian
            </h3>
            <button
              type="button"
              onClick={() => setActiveForm("none")}
              className="text-xs text-zinc-500 hover:underline"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">
                Parent ID
              </label>
              <input
                value={parentCode}
                onChange={(e) => setParentCode(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">
                Parent Name *
              </label>
              <input
                required
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">
                Phone
              </label>
              <input
                value={parentPhone}
                onChange={(e) => setParentPhone(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">
                Email
              </label>
              <input
                type="email"
                value={parentEmail}
                onChange={(e) => setParentEmail(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="block text-xs font-mono uppercase text-zinc-500">
              Link Son / Daughter ({parentStudentIds.length} Selected)
            </label>
            <div className="flex items-center gap-2 max-w-lg">
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className={inputClass}
              >
                <option value="">-- Choose a student --</option>
                {students.map((st) => (
                  <option key={String(st.id)} value={String(st.id)}>
                    {st.name || st.full_name || "Student"}{" "}
                    {st.uniqueCode ? `(${st.uniqueCode})` : ""}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={addStudentToParent}
                disabled={!selectedStudentId}
                className="px-3.5 py-2 rounded-none border border-zinc-300 bg-white text-zinc-900 text-xs font-semibold hover:bg-zinc-100 disabled:opacity-40"
              >
                + Add
              </button>
            </div>
            {parentStudentIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {parentStudentIds.map((id) => {
                  const match = students.find((s) => Number(s.id) === id);
                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-900 text-white text-xs"
                    >
                      <span>{match?.name || match?.full_name || `ID #${id}`}</span>
                      <button
                        type="button"
                        onClick={() => removeStudentFromParent(id)}
                        className="text-zinc-300 hover:text-white"
                      >
                        &times;
                      </button>
                    </span>
                  );
                })}
              </div>
            )}
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-none bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50"
            >
              {saving ? "Saving..." : "+ Save Parent"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}