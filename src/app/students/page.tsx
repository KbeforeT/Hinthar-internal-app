"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";

const YEAR_TABS = ["All", "Year 7", "Year 8", "Year 9", "O Level", "A Level"] as const;
type YearTab = (typeof YEAR_TABS)[number];

function toSafeText(val: unknown): string {
  if (typeof val === "string") return val;
  if (typeof val === "number") return String(val);
  if (val && typeof val === "object") {
    const obj = val as Record<string, unknown>;
    if (typeof obj.title === "string") return obj.title;
    if (typeof obj.name === "string") return obj.name;
    if (typeof obj.label === "string") return obj.label;
  }
  return "";
}

function normalizeYear(student: Record<string, unknown>): string {
  const raw = toSafeText(
    student?.year_group ||
      student?.year ||
      student?.academicYear ||
      student?.level_name ||
      student?.level ||
      ""
  )
    .trim()
    .toLowerCase();

  if (raw === "7" || raw === "year 7" || raw === "y7") return "Year 7";
  if (raw === "8" || raw === "year 8" || raw === "y8") return "Year 8";
  if (raw === "9" || raw === "year 9" || raw === "y9") return "Year 9";
  if (raw.includes("o level") || raw === "o-level" || raw === "olevel") return "O Level";
  if (raw.includes("a level") || raw === "a-level" || raw === "alevel") return "A Level";

  const fallback = toSafeText(
    student?.year_group ||
      student?.year ||
      student?.academicYear ||
      student?.level_name ||
      student?.level ||
      ""
  );
  return fallback || "Unassigned";
}

function resolveClassDisplay(student: Record<string, unknown>, classes: Record<string, unknown>[]): string {
  const rawClass = student?.className ?? student?.class_name ?? student?.class;
  const rawClassId = student?.classId ?? student?.class_id ?? student?.cohort_id ?? student?.cohortId;
  const textVal = toSafeText(rawClass).trim();
  const idVal = toSafeText(rawClassId || (typeof rawClass === "object" && rawClass !== null ? (rawClass as Record<string, unknown>).id : "")).trim();

  if (!textVal && !idVal) return "-";

  const matched = classes.find((c) => {
    const cId = toSafeText(c?.id).trim();
    const cCode = toSafeText(c?.classCode ?? c?.class_code ?? c?.code).trim().toLowerCase();
    const cTitle = toSafeText(c?.title ?? c?.name).trim().toLowerCase();
    const idMatch = idVal !== "" && cId === idVal;
    const textMatch = textVal !== "" && (cTitle === textVal.toLowerCase() || (cCode !== "" && cCode === textVal.toLowerCase()));
    return idMatch || textMatch;
  });

  if (!matched) return "-";
  return toSafeText(matched?.title ?? matched?.name) || textVal || "-";
}

export default function StudentsPage() {
  const [darkMode, setDarkMode] = useState(false);
  const [selectedYear, setSelectedYear] = useState<YearTab>("All");
  const [search, setSearch] = useState("");
  const [students, setStudents] = useState<Record<string, unknown>[]>([]);
  const [activeClasses, setActiveClasses] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleThemeChange = (event: Event) => {
      const customEvent = event as CustomEvent<{ darkMode?: boolean }>;
      if (typeof customEvent.detail?.darkMode === "boolean") {
        setDarkMode(customEvent.detail.darkMode);
      }
    };
    window.addEventListener("hinthar:theme-changed", handleThemeChange);
    return () => window.removeEventListener("hinthar:theme-changed", handleThemeChange);
  }, []);

  const loadStudents = async () => {
    setLoading(true);
    setError(null);
    try {
      const [res, classesRes] = await Promise.all([
        fetch("/api/students", { cache: "no-store" }),
        fetch("/api/classes", { cache: "no-store" }).catch(() => null),
      ]);
      if (!res.ok) {
        throw new Error(`Request failed with status ${res.status}`);
      }
      const json = await res.json();
      const rows = Array.isArray(json?.students)
        ? json.students
        : Array.isArray(json?.results)
          ? json.results
          : Array.isArray(json)
            ? json
            : [];
      setStudents(rows);
      if (classesRes && classesRes.ok) {
        const classJson = await classesRes.json().catch(() => ({}));
        const classRows = Array.isArray(classJson?.classes)
          ? classJson.classes
          : Array.isArray(classJson?.results)
            ? classJson.results
            : Array.isArray(classJson)
              ? classJson
              : [];
        setActiveClasses(classRows);
      } else {
        setActiveClasses([]);
      }
    } catch (err: unknown) {
      setStudents([]);
      setActiveClasses([]);
      setError(err instanceof Error ? err.message : "Could not load student list.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStudents();
  }, []);

  const filtered = students.filter((s) => {
    const yr = normalizeYear(s);
    const matchesYear = selectedYear === "All" || yr === selectedYear;
    const name = toSafeText(s?.full_name || s?.name || "").toLowerCase();
    const code = toSafeText(s?.uniqueCode || s?.student_id || s?.code || s?.id || "").toLowerCase();
    const q = search.trim().toLowerCase();
    return matchesYear && (!q || name.includes(q) || code.includes(q));
  });

  return (
    <AdminShell title="Student Lists">
      <div className={`max-w-6xl mx-auto space-y-6 ${darkMode ? "text-white" : "text-zinc-900"}`}>
        <div
          className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b pb-5 ${
            darkMode ? "border-zinc-800" : "border-zinc-200"
          }`}
        >
          <div>
            <p
              className={`text-xs font-mono uppercase tracking-wider ${
                darkMode ? "text-white" : "text-zinc-600"
              }`}
            >
              Admin Hub &bull; Student Lists
            </p>
            <h1
              className={`text-2xl md:text-3xl font-bold mt-1 ${
                darkMode ? "text-white" : "text-zinc-900"
              }`}
            >
              Student Lists
            </h1>
            <p className={`text-sm mt-1 ${darkMode ? "text-white" : "text-zinc-700"}`}>
              Year 7, Year 8, Year 9, O Level, and A Level student lists.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start">
            <Link
              href="/"
              className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                darkMode
                  ? "border-zinc-700 bg-black text-white hover:bg-zinc-900"
                  : "border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100"
              }`}
            >
              &larr; Admin Hub
            </Link>
            <button
              type="button"
              onClick={() => void loadStudents()}
              className="rounded-lg bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              Refresh
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {YEAR_TABS.map((tab) => {
            const active = selectedYear === tab;
            const count =
              tab === "All"
                ? students.length
                : students.filter((s) => normalizeYear(s) === tab).length;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setSelectedYear(tab)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-zinc-950 text-white"
                    : darkMode
                      ? "border border-zinc-700 bg-black text-white hover:bg-zinc-900"
                      : "border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100"
                }`}
              >
                <span>{tab}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[11px] font-mono ${
                    active
                      ? "bg-zinc-800 text-white"
                      : darkMode
                        ? "bg-zinc-900 text-white"
                        : "bg-zinc-200 text-zinc-900"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search student name or ID..."
          className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition ${
            darkMode
              ? "border-zinc-700 bg-black text-white placeholder:text-zinc-400 focus:border-white"
              : "border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-500 focus:border-black"
          }`}
        />

        {error && (
          <div className="rounded-lg border border-zinc-400 bg-zinc-100 px-4 py-3 text-xs text-zinc-900">
            {error}
          </div>
        )}

        <div
          className={`overflow-x-auto rounded-xl border ${
            darkMode ? "border-zinc-800 bg-black text-white" : "border-zinc-300 bg-white text-zinc-900"
          }`}
        >
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-950 text-xs uppercase text-white">
              <tr>
                <th className="px-4 py-3">Student ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Year / Level</th>
                <th className="px-4 py-3">Class</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${darkMode ? "divide-zinc-800" : "divide-zinc-200"}`}>
              {loading ? (
                <tr>
                  <td colSpan={4} className={`p-8 text-center ${darkMode ? "text-white" : "text-zinc-600"}`}>
                    Loading students...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className={`p-8 text-center ${darkMode ? "text-white" : "text-zinc-600"}`}>
                    No students found for {selectedYear}.
                  </td>
                </tr>
              ) : (
                filtered.map((s, i) => (
                  <tr
                    key={String(s.id ?? i)}
                    className={darkMode ? "hover:bg-zinc-900 text-white" : "hover:bg-zinc-50 text-zinc-900"}
                  >
                    <td className={`px-4 py-3 font-mono text-xs ${darkMode ? "text-white" : "text-zinc-700"}`}>
                      {toSafeText(s.uniqueCode || s.student_id || s.code || s.id) || "-"}
                    </td>
                    <td className="px-4 py-3">
                      {(() => {
                        const dob = toSafeText(s.dateOfBirth || s.date_of_birth).trim();
                        const enrolled = toSafeText(s.enrollmentDate || s.enrollment_date).trim();
                        const guardian = toSafeText(s.guardianContact || s.guardian_contact).trim();
                        const uci = toSafeText(
                          s.examCandidateNumber || s.exam_candidate_number || s.uci
                        ).trim();
                        const metaParts = [
                          dob ? `DOB: ${dob}` : "",
                          enrolled ? `Enrolled: ${enrolled}` : "",
                          guardian ? `Guardian: ${guardian}` : "",
                          uci ? `UCI: ${uci}` : "",
                        ].filter(Boolean);

                        return (
                          <>
                            <div className="font-medium">
                              {toSafeText(s.name || s.full_name) || "-"}
                            </div>
                            {metaParts.length > 0 && (
                              <div
                                className={`mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs ${
                                  darkMode ? "text-zinc-400" : "text-zinc-500"
                                }`}
                              >
                                {metaParts.map((item) => (
                                  <span key={item}>{item}</span>
                                ))}
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </td>
                    <td className="px-4 py-3">{normalizeYear(s)}</td>
                    <td className="px-4 py-3">
                      {resolveClassDisplay(s, activeClasses)}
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
