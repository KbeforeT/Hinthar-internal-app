"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { InlineRecordsWorkspace } from "@/components/InlineRecordsWorkspace";

type StudentRecord = {
  id: string | number;
  uniqueCode?: unknown;
  studentCode?: unknown;
  studentId?: unknown;
  student_id?: unknown;
  code?: unknown;
  fullName?: unknown;
  full_name?: unknown;
  name?: unknown;
  levelTitle?: unknown;
  level_name?: unknown;
  level?: unknown;
  year_group?: unknown;
  year?: unknown;
  academicYear?: unknown;
  majorTitle?: unknown;
  major?: unknown;
  classTitle?: unknown;
  class_name?: unknown;
  className?: unknown;
  section?: unknown;
  phone?: unknown;
  email?: unknown;
  accountStatus?: unknown;
  parentName?: unknown;
  guardianName?: unknown;
  parentId?: unknown;
  parent_id?: unknown;
  guardianId?: unknown;
  guardian_id?: unknown;
  parentCode?: unknown;
  guardianCode?: unknown;
  parentPhone?: unknown;
  guardianPhone?: unknown;
  parentEmail?: unknown;
  guardianEmail?: unknown;
  guardian?: Record<string, unknown> | null;
  parent?: (Record<string, unknown> & { name?: string; parentCode?: string }) | null;
  status?: unknown;
  qrCode?: unknown;
  qrCodeData?: unknown;
};

function levelSortRank(label: string): number {
  const norm = label.trim().toLowerCase();
  if (norm === "all") return -1000;
  if (norm.includes("a level") || norm === "a-level") return -500;
  if (norm.includes("o level") || norm === "o-level") return -400;
  const yrMatch = norm.match(/year\s*(\d+)/i);
  if (yrMatch) return -Number(yrMatch[1]); // Higher Year numbers first, down to Year 1
  return 0;
}

function toSafeText(val: unknown): string {
  if (typeof val === "string") return val;
  if (typeof val === "number") return String(val);
  if (val && typeof val === "object") {
    const obj = val as Record<string, unknown>;
    if (typeof obj.title === "string") return obj.title;
    if (typeof obj.name === "string") return obj.name;
    if (typeof obj.label === "string") return obj.label;
    if (typeof obj.code === "string") return obj.code;
  }
  return "";
}

function getStudentCode(s: StudentRecord): string {
  return (
    toSafeText(s.uniqueCode) ||
    toSafeText(s.student_id) ||
    toSafeText(s.studentCode) ||
    toSafeText(s.studentId) ||
    toSafeText(s.code) ||
    toSafeText(s.id) ||
    "-"
  );
}

function getStudentName(s: StudentRecord): string {
  return (
    toSafeText(s.name) ||
    toSafeText(s.full_name) ||
    toSafeText(s.fullName) ||
    "Unnamed Student"
  );
}

function findMatchedClass(
  s: StudentRecord,
  activeClasses: Record<string, unknown>[] = []
): Record<string, unknown> | undefined {
  const rawClass =
    s.className ?? s.class_name ?? s.classTitle ?? s.section ?? (s as Record<string, unknown>).class;
  const rec = s as Record<string, unknown>;
  const rawClassId = rec.classId ?? rec.class_id ?? rec.cohortId ?? rec.cohort_id;
  const textVal = toSafeText(rawClass).trim();
  const idVal = toSafeText(
    rawClassId ||
      (typeof rawClass === "object" && rawClass !== null
        ? (rawClass as Record<string, unknown>).id
        : "")
  ).trim();

  if ((!textVal && !idVal) || activeClasses.length === 0) return undefined;

  return activeClasses.find((c) => {
    const cId = toSafeText(c?.id).trim();
    const cCode = toSafeText(c?.classCode ?? c?.class_code ?? c?.code).trim().toLowerCase();
    const cTitle = toSafeText(c?.title ?? c?.name).trim().toLowerCase();
    const idMatch = idVal !== "" && cId === idVal;
    const textMatch =
      textVal !== "" &&
      (cTitle === textVal.toLowerCase() || (cCode !== "" && cCode === textVal.toLowerCase()));
    return idMatch || textMatch;
  });
}

function getLevelTitle(
  s: StudentRecord,
  activeClasses: Record<string, unknown>[] = []
): string {
  const matchedClass = findMatchedClass(s, activeClasses);
  if (!matchedClass) return "";

  const cohortLevel =
    toSafeText(matchedClass.level) ||
    toSafeText(matchedClass.levelTitle) ||
    toSafeText(matchedClass.level_name) ||
    toSafeText(matchedClass.educationLevel) ||
    toSafeText(matchedClass.education_level);
  return cohortLevel.trim();
}

function getMajorTitle(s: StudentRecord): string {
  return toSafeText(s.majorTitle) || toSafeText(s.major) || "-";
}

function extractClassList(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    return payload.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"));
  }
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of ["classes", "results", "data", "items"]) {
      if (obj[key] !== undefined) {
        const nested = extractClassList(obj[key]);
        if (nested.length > 0 || Array.isArray(obj[key])) return nested;
      }
    }
  }
  return [];
}

function getClassTitle(
  s: StudentRecord,
  activeClasses: Record<string, unknown>[] = []
): string {
  const rawClass = s.className ?? s.class_name ?? s.classTitle ?? s.section ?? (s as Record<string, unknown>).class;
  const rec = s as Record<string, unknown>;
  const rawClassId = rec.classId ?? rec.class_id ?? rec.cohortId ?? rec.cohort_id;
  const textVal = toSafeText(rawClass).trim();
  const idVal = toSafeText(
    rawClassId || (typeof rawClass === "object" && rawClass !== null ? (rawClass as Record<string, unknown>).id : "")
  ).trim();

  if (!textVal && !idVal) return "-";
  if (activeClasses.length === 0) return "-";

  const matched = activeClasses.find((c) => {
    const cId = toSafeText(c?.id).trim();
    const cCode = toSafeText(c?.classCode ?? c?.class_code ?? c?.code).trim().toLowerCase();
    const cTitle = toSafeText(c?.title ?? c?.name).trim().toLowerCase();
    const idMatch = idVal !== "" && cId === idVal;
    const textMatch =
      textVal !== "" &&
      (cTitle === textVal.toLowerCase() || (cCode !== "" && cCode === textVal.toLowerCase()));
    return idMatch || textMatch;
  });

  if (!matched) return "-";
  return toSafeText(matched?.title ?? matched?.name) || textVal || "-";
}

function getStatusText(s: StudentRecord): string {
  return toSafeText(s.accountStatus) || toSafeText(s.status) || "ACTIVE";
}

function getParentName(s: StudentRecord): string {
  return (
    toSafeText(s.parentName) ||
    toSafeText(s.guardianName) ||
    toSafeText(s.parent?.name) ||
    "-"
  );
}
type GuardianRecord = Record<string, unknown>;

function getGuardianName(g: GuardianRecord | null | undefined, fallbackStudent?: StudentRecord | null): string {
  if (g) {
    const n = toSafeText(g.name) || toSafeText(g.fullName) || toSafeText(g.full_name);
    if (n) return n;
  }
  return fallbackStudent ? getParentName(fallbackStudent) : "-";
}

function getGuardianCode(g: GuardianRecord | null | undefined, fallbackStudent?: StudentRecord | null): string {
  return (
    toSafeText(g?.parentCode) ||
    toSafeText(g?.parent_code) ||
    toSafeText(g?.code) ||
    toSafeText(fallbackStudent?.parentCode) ||
    toSafeText(fallbackStudent?.guardianCode) ||
    "-"
  );
}

function getGuardianPhone(g: GuardianRecord | null | undefined, fallbackStudent?: StudentRecord | null): string {
  return (
    toSafeText(g?.phone) ||
    toSafeText(g?.phoneNumber) ||
    toSafeText(g?.phone_number) ||
    toSafeText(fallbackStudent?.parentPhone) ||
    toSafeText(fallbackStudent?.guardianPhone) ||
    "-"
  );
}

function getGuardianEmail(g: GuardianRecord | null | undefined, fallbackStudent?: StudentRecord | null): string {
  return (
    toSafeText(g?.email) ||
    toSafeText(fallbackStudent?.parentEmail) ||
    toSafeText(fallbackStudent?.guardianEmail) ||
    "-"
  );
}

function matchesYearTab(s: StudentRecord, tab: string, activeClasses: Record<string, unknown>[] = []): boolean {
  if (tab === "All") return true;
  const combined = `${getLevelTitle(s, activeClasses)} ${getClassTitle(s, activeClasses)} ${toSafeText(s.academicYear)}`.toLowerCase();
  const target = tab.trim().toLowerCase();
  if (target === "igcse") {
    return combined.includes("igcse") || combined.includes("o level");
  }
  if (target === "ial") {
    return combined.includes("ial") || combined.includes("a level");
  }
  return combined.includes(target);
}

export default function AdminHubPage() {
  const [darkMode, setDarkMode] = useState(false);
  const [view, setView] = useState<"hub" | "students">("hub");
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [activeClasses, setActiveClasses] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedYear, setSelectedYear] = useState<string>("All");
  const [studentStep, setStudentStep] = useState<"levels" | "list">("levels");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(null);
  const [parents, setParents] = useState<GuardianRecord[]>([]);
  const [selectedGuardian, setSelectedGuardian] = useState<{
    guardian: GuardianRecord | null;
    student: StudentRecord;
  } | null>(null);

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

  async function loadStudents() {
    setLoading(true);
    try {
      const [res, classesRes, parentsRes] = await Promise.all([
        fetch("/api/students", { cache: "no-store" }),
        fetch("/api/classes", { cache: "no-store" }).catch(() => null),
        fetch("/api/parents", { cache: "no-store" }).catch(() => null),
      ]);
      if (parentsRes && parentsRes.ok) {
        const parentsJson = await parentsRes.json().catch(() => ({}));
        const parentList: GuardianRecord[] = Array.isArray(parentsJson?.parents)
          ? parentsJson.parents
          : Array.isArray(parentsJson?.results)
            ? parentsJson.results
            : Array.isArray(parentsJson)
              ? parentsJson
              : [];
        setParents(parentList);
      }
      if (res.ok) {
        const data = await res.json();
        const list: StudentRecord[] = Array.isArray(data?.students)
          ? data.students
          : Array.isArray(data?.results)
            ? data.results
            : Array.isArray(data)
              ? data
              : [];
        setStudents(list);
        if (classesRes && classesRes.ok) {
          const classJson = await classesRes.json().catch(() => ({}));
          setActiveClasses(extractClassList(classJson));
        } else {
          setActiveClasses([]);
        }
        if (list.length > 0) {
          setSelectedStudent((prev) => {
            if (!prev) return null;
            const stillExists = list.find((item) => String(item.id) === String(prev.id));
            return stillExists || list[0];
          });
        } else {
          setSelectedStudent(null);
        }
      }
    } catch {
      // Keep existing list on transient error
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadStudents();
  }, []);

  const yearTabs = useMemo(() => {
    const baseLevels = [
      "A Level",
      "IGCSE",
      "Year 9",
      "Year 8",
      "Year 7",
      "Year 6",
      "Year 5",
      "Year 4",
      "Year 3",
      "Year 2",
      "Year 1",
    ];
    const unique = new Set<string>(baseLevels);
    for (const c of activeClasses) {
      const rec = c as Record<string, unknown>;
      const lvlObj = rec.level && typeof rec.level === "object" ? (rec.level as Record<string, unknown>) : null;
      const lbl =
        toSafeText(lvlObj?.title) ||
        toSafeText(rec.levelTitle) ||
        (typeof rec.level === "string" ? rec.level : "");
      const clean = lbl.trim();
      if (clean && !/^(o\s*level|ial)$/i.test(clean)) unique.add(clean);
    }
    for (const s of students) {
      const lbl = getLevelTitle(s, activeClasses).trim();
      if (lbl && lbl !== "-" && !/^(o\s*level|ial)$/i.test(lbl)) unique.add(lbl);
    }
    return ["All", ...Array.from(unique)];
  }, [activeClasses, students]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (!matchesYearTab(s, selectedYear, activeClasses)) return false;
      if (!q) return true;
      const hay = [
        getStudentCode(s),
        getStudentName(s),
        getLevelTitle(s),
        toSafeText(s.academicYear),
        getMajorTitle(s),
        getStatusText(s),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [students, selectedYear, searchQuery]);

  const drawerQrSrc = useMemo(() => {
    if (!selectedStudent) return "";
    const rawQr = toSafeText(selectedStudent.qrCode || selectedStudent.qrCodeData);
    if (rawQr.startsWith("data:image")) {
      return rawQr;
    }
    const payload = encodeURIComponent(
      JSON.stringify({
        id: selectedStudent.id,
        code: getStudentCode(selectedStudent),
        name: getStudentName(selectedStudent),
      })
    );
    return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${payload}`;
  }, [selectedStudent]);

  function openGuardianDetails(student: StudentRecord) {
    const parentObj =
      (student.parent && typeof student.parent === "object" ? (student.parent as GuardianRecord) : null) ||
      (student.guardian && typeof student.guardian === "object" ? (student.guardian as GuardianRecord) : null);

    const candidateId = toSafeText(
      student.parentId ??
        student.parent_id ??
        student.guardianId ??
        student.guardian_id ??
        parentObj?.id
    ).toLowerCase();

    const candidateName = getParentName(student).toLowerCase();

    const matched =
      parents.find((p) => candidateId && toSafeText(p.id).toLowerCase() === candidateId) ||
      parents.find((p) => {
        const pName = (toSafeText(p.name) || toSafeText(p.fullName) || toSafeText(p.full_name)).toLowerCase();
        return candidateName && candidateName !== "-" && pName === candidateName;
      }) ||
      parentObj ||
      null;

    setSelectedGuardian({ guardian: matched, student });
  }

  function handleDownloadQr(student: StudentRecord) {
    if (!drawerQrSrc) return;
    const studentCode = getStudentCode(student);
    const studentName = getStudentName(student);

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const width = 360;
      const height = 435;
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);

      ctx.drawImage(img, 30, 24, 300, 300);

      ctx.fillStyle = "#18181b";
      ctx.textAlign = "center";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText(studentName, width / 2, 362);

      ctx.fillStyle = "#52525b";
      ctx.font = "600 16px monospace";
      ctx.fillText(studentCode, width / 2, 394);

      const link = document.createElement("a");
      link.download = `${studentCode}-qr.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    };
    img.src = drawerQrSrc;
  }


  return (
    <AdminShell title={view === "hub" ? "Student Service Admin Hub" : "Student Lists"}>
      <div className={darkMode ? "space-y-6 text-white" : "space-y-6 text-zinc-900"}>
        <InlineRecordsWorkspace darkMode={darkMode} onUpdated={loadStudents} />

        {view === "hub" ? (
          <>
            <div className={`border-b pb-5 ${darkMode ? "border-zinc-800" : "border-zinc-200"}`}>
              <p
                className={`text-xs font-mono uppercase tracking-wider ${
                  darkMode ? "text-white" : "text-zinc-600"
                }`}
              >
                Hinthar Core &bull; Overview
              </p>
              <h1
                className={`text-2xl md:text-3xl font-bold mt-1 ${
                  darkMode ? "text-white" : "text-zinc-900"
                }`}
              >
                Welcome back, Admin
              </h1>
              <p className={`text-sm mt-1 ${darkMode ? "text-white" : "text-zinc-700"}`}>
                Student Service Admin Hub - quick access to student lists, gate check-in, and core modules.
              </p>
            </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto pt-2">
              {[
                {
                  tag: `Student Directory (${students.length})`,
                  code: "DIR-01",
                  title: "Student Lists",
                  desc: "Open cohort and level student information lists from A Level down to Year 1.",
                  onClick: () => { setView("students"); setStudentStep("levels"); setSelectedStudent(null); },
                },
                {
                  tag: "Structure",
                  code: "SYS-02",
                  title: "Directory",
                  desc: "Manage levels, majors, courses, and class sections.",
                  href: "/academic-setup",
                },
                {
                  tag: "Timetable",
                  code: "SCH-03",
                  title: "Schedules",
                  desc: "View and organize weekly timetables and class slots.",
                  href: "/schedule",
                },
                {
                  tag: "Faculty",
                  code: "FAC-04",
                  title: "Teachers",
                  desc: "Manage faculty profiles and teaching assignments.",
                  href: "/teachers",
                },
                {
                  tag: "Attendance",
                  code: "ATT-05",
                  title: "Teacher Attendance",
                  desc: "Track daily instructor check-ins and attendance logs.",
                  href: "/teacher-attendance",
                },
              ].map((card) => {
                const cardClass = `group w-full h-[248px] rounded-xl border overflow-hidden flex flex-col text-left transition ${
                  darkMode
                    ? "border-zinc-800 bg-zinc-950 text-white hover:border-white"
                    : "border-zinc-300 bg-white text-zinc-900 hover:border-black"
                }`;

                const inner = (
                  <>
                    {/* Top Visual Block (matches wireframe upper frame) */}
                    <div
                      className={`h-[144px] w-full border-b px-5 py-4 flex flex-col justify-between ${
                        darkMode
                          ? "border-zinc-800 bg-zinc-900/70"
                          : "border-zinc-200 bg-zinc-100/80"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-[11px] font-mono uppercase tracking-wider ${
                            darkMode ? "text-zinc-400" : "text-zinc-500"
                          }`}
                        >
                          {card.tag}
                        </span>
                        <span
                          className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                            darkMode
                              ? "border-zinc-700 text-zinc-300"
                              : "border-zinc-300 bg-white text-zinc-600"
                          }`}
                        >
                          {card.code}
                        </span>
                      </div>
                      <div className="flex items-end justify-between">
                        <span className="text-2xl font-bold tracking-tight">
                          {card.title}
                        </span>
                        <span className="text-sm font-semibold transition-transform group-hover:translate-x-1">
                          &rarr;
                        </span>
                      </div>
                    </div>

                    {/* Bottom Description Block (matches wireframe lower frame) */}
                    <div className="flex-1 px-5 py-3.5 flex flex-col justify-center">
                      <p
                        className={`text-xs leading-relaxed line-clamp-2 ${
                          darkMode ? "text-zinc-300" : "text-zinc-600"
                        }`}
                      >
                        {card.desc}
                      </p>
                    </div>
                      </>
                );

                return card.onClick ? (
                  <button
                    key={card.title}
                    type="button"
                    onClick={card.onClick}
                    className={cardClass}
                  >
                    {inner}
                  </button>
                ) : (
                  <Link key={card.title} href={card.href!} className={cardClass}>
                    {inner}
                  </Link>
                );
              })}
            </div>
          
          </>
        ) : (
          <>
            <div
              className={`flex flex-wrap items-center justify-between gap-4 border-b pb-5 ${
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
                  {studentStep === "levels" ? "Select an education level or year to view its student list." : `Showing students for ${selectedYear}. Tap any row for student details and QR download.`}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                {studentStep === "list" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setStudentStep("levels");
                      setSelectedStudent(null);
                      setSearchQuery("");
                    }}
                    className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                      darkMode
                        ? "border-zinc-700 bg-black text-white hover:bg-zinc-900"
                        : "border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100"
                    }`}
                  >
                    &larr; Back to Levels
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setView("hub")}
                    className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                      darkMode
                        ? "border-zinc-700 bg-black text-white hover:bg-zinc-900"
                        : "border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100"
                    }`}
                  >
                    &larr; Back to Admin Hub
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void loadStudents()}
                  className="rounded-lg border border-black bg-black text-white px-3.5 py-2 text-xs font-semibold hover:bg-zinc-800 transition"
                >
                  {loading ? "Refreshing..." : "Refresh"}
                </button>
              </div>
            </div>

            {studentStep === "levels" ? (
            <div
              className={`w-full overflow-hidden rounded-xl border ${
                darkMode ? "border-zinc-800 bg-zinc-950" : "border-zinc-200 bg-white"
              }`}
            >
              {/* Panel Header */}
              <div
                className={`flex items-center justify-between border-b px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider ${
                  darkMode
                    ? "border-zinc-800 bg-zinc-900/70 text-zinc-400"
                    : "border-zinc-200 bg-zinc-50 text-zinc-500"
                }`}
              >
                <span>Education Levels / Year Filter</span>
                <span>Students</span>
              </div>

              {/* Full-width Rows */}
              <div className={`divide-y ${darkMode ? "divide-zinc-800" : "divide-zinc-200"}`}>
                {yearTabs.map((tab) => {
                  const active = selectedYear === tab;
                  const count = students.filter((s) => matchesYearTab(s, tab, activeClasses)).length;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => {
                        setSelectedYear(tab);
                        setSearchQuery("");
                        setSelectedStudent(null);
                        setStudentStep("list");
                      }}
                      className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold transition ${
                        active
                          ? darkMode
                            ? "bg-white text-black"
                            : "bg-zinc-900 text-white"
                          : darkMode
                            ? "bg-zinc-950 text-zinc-200 hover:bg-zinc-900"
                            : "bg-white text-zinc-800 hover:bg-zinc-50"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            active
                              ? darkMode
                                ? "bg-black"
                                : "bg-white"
                              : darkMode
                                ? "bg-zinc-700"
                                : "bg-zinc-300"
                          }`}
                        />
                        <span>{tab}</span>
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 font-mono text-[11px] ${
                          active
                            ? darkMode
                              ? "bg-zinc-200 text-black"
                              : "bg-zinc-800 text-white"
                            : darkMode
                              ? "bg-zinc-900 text-zinc-300"
                              : "bg-zinc-100 text-zinc-700"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            ) : (
              <>
            <div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Student ID, name, year, major, or class..."
                className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition ${
                  darkMode
                    ? "border-zinc-700 bg-black text-white placeholder:text-zinc-400 focus:border-white"
                    : "border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-500 focus:border-black"
                }`}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <div
                className={`lg:col-span-3 overflow-x-auto rounded-xl border transition ${
                  darkMode
                    ? "border-zinc-800 bg-black text-white"
                    : "border-zinc-300 bg-white text-zinc-900"
                }`}
              >
                <table className="w-full text-left text-xs">
                  <thead
                    className={`border-b ${
                      darkMode ? "border-zinc-800 text-white" : "border-zinc-200 text-zinc-700"
                    }`}
                  >
                    <tr>
                      <th className="px-4 py-3 font-mono uppercase">Student ID</th>
                      <th className="px-4 py-3 font-mono uppercase">Name</th>
                      <th className="px-4 py-3 font-mono uppercase">Level</th>
                      <th className="px-4 py-3 font-mono uppercase">Year</th>
                      <th className="px-4 py-3 font-mono uppercase">Major</th>
                      <th className="px-4 py-3 font-mono uppercase">Class</th>
                      <th className="px-4 py-3 font-mono uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center">
                          {loading ? "Loading students..." : "No matching students found."}
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((s) => {
                        const isSelected = selectedStudent && String(selectedStudent.id) === String(s.id);
                        return (
                          <tr
                            key={String(s.id)}
                            onClick={() => setSelectedStudent(s)}
                            className={`cursor-pointer border-b last:border-b-0 transition ${
                              isSelected
                                ? darkMode
                                  ? "bg-zinc-800 text-white"
                                  : "bg-zinc-200 text-zinc-900"
                                : darkMode
                                  ? "border-zinc-800 bg-black text-white hover:bg-zinc-900"
                                  : "border-zinc-200 bg-white text-zinc-900 hover:bg-zinc-100"
                            }`}
                          >
                            <td className="px-4 py-3 font-mono font-semibold">{getStudentCode(s)}</td>
                            <td className="px-4 py-3 font-medium">{getStudentName(s)}</td>
                            <td className="px-4 py-3">{getLevelTitle(s, activeClasses) || "-"}</td>
                            <td className="px-4 py-3">{toSafeText(s.academicYear) || "-"}</td>
                            <td className="px-4 py-3">{getMajorTitle(s)}</td>
                            <td className="px-4 py-3 font-medium">{getClassTitle(s, activeClasses)}</td>
                            <td className="px-4 py-3">
                              <span className="inline-block rounded px-2 py-0.5 text-[10px] font-mono uppercase bg-black text-white">
                                {getStatusText(s)}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>


            {selectedStudent && (
                <>
                  <div
                    onClick={() => setSelectedStudent(null)}
                    className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] transition-opacity"
                    aria-hidden="true"
                  />
                  <aside
                    className={`fixed inset-y-0 right-0 z-50 w-full max-w-md overflow-y-auto border-l p-6 shadow-2xl flex flex-col justify-between gap-6 ${
                      darkMode
                        ? "border-zinc-800 bg-zinc-950 text-white"
                        : "border-zinc-200 bg-white text-zinc-900"
                    }`}
                  >
                    <div className="space-y-6">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p
                            className={`text-[11px] font-mono uppercase tracking-widest ${
                              darkMode ? "text-zinc-400" : "text-zinc-500"
                            }`}
                          >
                            Student Details
                          </p>
                          <h2 className="text-2xl font-bold mt-1">{getStudentName(selectedStudent)}</h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedStudent(null)}
                          title="Close"
                          aria-label="Close student details"
                          className={`h-8 w-8 flex items-center justify-center rounded-md border text-sm font-medium transition ${
                            darkMode
                              ? "border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
                              : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
                          }`}
                        >
                          &times;
                        </button>
                      </div>

                      <div className="space-y-3 text-sm">
                        <div className="flex items-center justify-between py-2 border-b border-zinc-200 dark:border-zinc-800">
                          <span className={darkMode ? "text-zinc-400" : "text-zinc-500"}>Level</span>
                          <span className="font-medium">{getLevelTitle(selectedStudent, activeClasses) || "-"}</span>
                        </div>
                        <div className="flex items-center justify-between py-2 border-b border-zinc-200 dark:border-zinc-800">
                          <span className={darkMode ? "text-zinc-400" : "text-zinc-500"}>
                            Academic Year
                          </span>
                          <span className="font-medium">
                            {toSafeText(selectedStudent.academicYear) || "-"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between py-2 border-b border-zinc-200 dark:border-zinc-800">
                          <span className={darkMode ? "text-zinc-400" : "text-zinc-500"}>Major</span>
                          <span className="font-medium">{getMajorTitle(selectedStudent)}</span>
                        </div>
                        <div className="flex items-center justify-between py-2 border-b border-zinc-200 dark:border-zinc-800">
                          <span className={darkMode ? "text-zinc-400" : "text-zinc-500"}>
                            Assigned Class
                          </span>
                          <span className="font-medium">{getClassTitle(selectedStudent, activeClasses)}</span>
                        </div>
                        <div className="flex items-center justify-between py-2 border-b border-zinc-200 dark:border-zinc-800">
                          <span className={darkMode ? "text-zinc-400" : "text-zinc-500"}>Phone</span>
                          <span className="font-medium">
                            {toSafeText(selectedStudent.phone) || "-"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between py-2 border-b border-zinc-200 dark:border-zinc-800">
                          <span className={darkMode ? "text-zinc-400" : "text-zinc-500"}>
                            Parent / Guardian
                          </span>
                          {getParentName(selectedStudent) !== "-" ? (
                            <button
                              type="button"
                              onClick={() => openGuardianDetails(selectedStudent)}
                              className="font-medium underline underline-offset-2 hover:opacity-80 cursor-pointer text-right"
                              title={`View ${getParentName(selectedStudent)} details`}
                            >
                              {getParentName(selectedStudent)}
                            </button>
                          ) : (
                            <span className="font-medium">-</span>
                          )}
                        </div>
                      </div>

                      <div
                        className={`rounded-xl border p-4 text-center space-y-3 ${
                          darkMode
                            ? "border-zinc-800 bg-zinc-900 text-white"
                            : "border-zinc-200 bg-zinc-50 text-zinc-900"
                        }`}
                      >
                        <p className="text-[11px] font-mono uppercase tracking-widest">Gate Pass QR</p>
                        {drawerQrSrc && (
                          <img
                            src={drawerQrSrc}
                            alt={`${getStudentName(selectedStudent)} QR Code`}
                            className="mx-auto h-44 w-44 rounded-lg bg-white p-2 border border-zinc-300"
                          />
                        )}
                        <p className="text-xs font-mono">{getStudentCode(selectedStudent)}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-200 dark:border-zinc-800">
                      <button
                        type="button"
                        onClick={() => setSelectedStudent(null)}
                        className={`rounded-md border px-4 py-2 text-xs font-medium transition ${
                          darkMode
                            ? "border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
                            : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
                        }`}
                      >
                        Close
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadQr(selectedStudent)}
                        className="rounded-md bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 transition"
                      >
                        Download QR
                      </button>
                    </div>
                  </aside>
                </>
              )}

              {selectedGuardian && (
                <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
                  <div
                    onClick={() => setSelectedGuardian(null)}
                    className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
                    aria-hidden="true"
                  />
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Guardian Details"
                    className={`relative z-10 w-full max-w-md rounded-xl border p-6 shadow-2xl space-y-5 ${
                      darkMode
                        ? "border-zinc-800 bg-zinc-950 text-white"
                        : "border-zinc-200 bg-white text-zinc-900"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-4">
                      <div>
                        <p
                          className={`text-xs font-mono uppercase tracking-wider ${
                            darkMode ? "text-zinc-400" : "text-zinc-500"
                          }`}
                        >
                          Parent / Guardian Details
                        </p>
                        <h3 className="text-xl font-bold mt-1">
                          {getGuardianName(selectedGuardian.guardian, selectedGuardian.student)}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedGuardian(null)}
                        aria-label="Close guardian details"
                        className={`h-8 w-8 flex items-center justify-center rounded-md border text-sm font-medium transition ${
                          darkMode
                            ? "border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
                            : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
                        }`}
                      >
                        &times;
                      </button>
                    </div>

                    <div className="space-y-2.5 text-sm">
                      <div className="flex items-center justify-between py-2 border-b border-zinc-200 dark:border-zinc-800">
                        <span className={darkMode ? "text-zinc-400" : "text-zinc-500"}>
                          Guardian ID / Code
                        </span>
                        <span className="font-mono font-medium">
                          {getGuardianCode(selectedGuardian.guardian, selectedGuardian.student)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2 border-b border-zinc-200 dark:border-zinc-800">
                        <span className={darkMode ? "text-zinc-400" : "text-zinc-500"}>Phone</span>
                        <span className="font-medium">
                          {getGuardianPhone(selectedGuardian.guardian, selectedGuardian.student)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-2 border-b border-zinc-200 dark:border-zinc-800">
                        <span className={darkMode ? "text-zinc-400" : "text-zinc-500"}>Email</span>
                        <span className="font-medium">
                          {getGuardianEmail(selectedGuardian.guardian, selectedGuardian.student)}
                        </span>
                      </div>
                      <div className="pt-1">
                        <span
                          className={`block text-xs font-mono uppercase tracking-wider mb-2 ${
                            darkMode ? "text-zinc-400" : "text-zinc-500"
                          }`}
                        >
                          Associated Student
                        </span>
                        <div
                          className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                            darkMode
                              ? "border-zinc-800 bg-zinc-900"
                              : "border-zinc-200 bg-zinc-50"
                          }`}
                        >
                          {getStudentName(selectedGuardian.student)} (
                          {getStudentCode(selectedGuardian.student)})
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end pt-2 border-t border-zinc-200 dark:border-zinc-800">
                      <button
                        type="button"
                        onClick={() => setSelectedGuardian(null)}
                        className="rounded-md bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 transition"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
              </>
            )}
          </>
        )}
      </div>
    </AdminShell>
  );
}
