"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";

const YEAR_TABS = ["All", "Year 7", "Year 8", "Year 9", "O Level", "A Level"] as const;
type YearTab = (typeof YEAR_TABS)[number];
type StatusFilter = "ACTIVE" | "FROZEN" | "ALL";

function isStudentFrozen(s: Record<string, unknown>): boolean {
  return Boolean(s?.isFrozen) || String(s?.accountStatus || "").toUpperCase() === "FROZEN";
}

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
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ACTIVE");
  const [selectedYear, setSelectedYear] = useState<YearTab>("All");
  const [search, setSearch] = useState("");
  const [students, setStudents] = useState<Record<string, unknown>[]>([]);
  const [activeClasses, setActiveClasses] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStudents = async () => {
    setLoading(true);
    setError(null);
    try {
      // `/api/students` returns classes in `meta`, so no separate `/api/classes`
      // request is needed here.
      const res = await fetch("/api/students", { cache: "no-store" });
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
      setActiveClasses(Array.isArray(json?.meta?.classes) ? json.meta.classes : []);
    } catch (err: unknown) {
      setStudents([]);
      setActiveClasses([]);
      setError(err instanceof Error ? err.message : "Could not load student list.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadStudents();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const frozenCount = students.filter(isStudentFrozen).length;
  const activeCount = students.length - frozenCount;

  const statusScoped = students.filter((s) => {
    if (statusFilter === "FROZEN") return isStudentFrozen(s);
    if (statusFilter === "ACTIVE") return !isStudentFrozen(s);
    return true;
  });

  const filtered = statusScoped.filter((s) => {
    const yr = normalizeYear(s);
    const matchesYear = selectedYear === "All" || yr === selectedYear;
    const name = toSafeText(s?.full_name || s?.name || "").toLowerCase();
    const code = toSafeText(s?.uniqueCode || s?.student_id || s?.code || s?.id || "").toLowerCase();
    const q = search.trim().toLowerCase();
    return matchesYear && (!q || name.includes(q) || code.includes(q));
  });

  return (
    <AdminShell title="Student Lists">
      <div className={`max-w-6xl mx-auto space-y-6 ${"text-zinc-900"}`}>
        <div
          className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b pb-5 ${
            "border-zinc-200"
          }`}
        >
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-zinc-900">
              Student Lists
            </h1>
          </div>
          <div className="flex items-center gap-2 self-start">
            <Link
              href="/"
              aria-label="Back"
              title="Back"
              className="inline-flex h-9 w-9 items-center justify-center rounded-none border border-zinc-300 bg-white text-sm font-semibold text-zinc-900 hover:bg-zinc-100 transition"
            >
              &larr;
            </Link>
            <button
              type="button"
              onClick={() => void loadStudents()}
              className="rounded-none bg-zinc-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              Refresh
            </button>
          </div>
        </div>

        <div className="inline-flex rounded-none border border-black/[0.08] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-1 shadow-2xs">
          {(
            [
              { key: "ACTIVE", label: "Active", count: activeCount },
              { key: "FROZEN", label: "Frozen", count: frozenCount },
              { key: "ALL", label: "All", count: students.length },
            ] as const
          ).map((tab) => {
            const isSelected = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`inline-flex items-center gap-2 rounded-none px-4 py-1.5 text-xs font-semibold transition ${
                  isSelected
                    ? tab.key === "FROZEN"
                      ? "bg-sky-600 text-white"
                      : "bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] text-white"
                    : "text-zinc-700 hover:bg-zinc-100"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[11px] font-mono ${
                    isSelected ? "bg-white/20 text-white" : "bg-zinc-100 text-zinc-700"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2">
          {YEAR_TABS.map((tab) => {
            const active = selectedYear === tab;
            const count =
              tab === "All"
                ? statusScoped.length
                : statusScoped.filter((s) => normalizeYear(s) === tab).length;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setSelectedYear(tab)}
                className={`inline-flex items-center gap-2 rounded-none px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-zinc-950 text-white"
                    : "border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100"
                }`}
              >
                <span>{tab}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[11px] font-mono ${
                    active
                      ? "bg-zinc-800 text-white"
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
          className={`w-full rounded-none border px-4 py-2.5 text-sm outline-none transition ${
            "border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-500 focus:border-black"
          }`}
        />

        {error && (
          <div className="rounded-none border border-zinc-400 bg-zinc-100 px-4 py-3 text-xs text-zinc-900">
            {error}
          </div>
        )}

        <div
          className={`overflow-x-auto rounded-none border ${
            "border-zinc-300 bg-white text-zinc-900"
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
            <tbody className={`divide-y ${"divide-zinc-200"}`}>
              {loading ? (
                <tr>
                  <td colSpan={4} className={`p-8 text-center ${"text-zinc-600"}`}>
                    Loading students...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className={`p-8 text-center ${"text-zinc-600"}`}>
                    No students found for {selectedYear}.
                  </td>
                </tr>
              ) : (
                filtered.map((s, i) => (
                  <tr
                    key={String(s.id ?? i)}
                    className={"hover:bg-zinc-50 text-zinc-900"}
                  >
                    <td className={`px-4 py-3 font-mono text-xs ${"text-zinc-700"}`}>
                      <Link href={`/students/${String(s.id ?? "")}`} className="hover:underline">
                        {toSafeText(s.uniqueCode || s.student_id || s.code || s.id) || "-"}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      {(() => {
                        const frozen = isStudentFrozen(s);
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
                            <div className="flex items-center gap-2 font-medium">
                              <Link
                                href={`/students/${String(s.id ?? "")}`}
                                className="hover:text-[var(--hinthar-navy)] hover:underline transition"
                              >
                                {toSafeText(s.name || s.full_name) || "-"}
                              </Link>
                              {frozen && (
                                <span className="inline-block rounded-none border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[10px] font-mono font-semibold uppercase text-sky-700">
                                  FROZEN
                                </span>
                              )}
                            </div>
                            {metaParts.length > 0 && (
                              <div
                                className={`mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs ${
                                  "text-zinc-500"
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
