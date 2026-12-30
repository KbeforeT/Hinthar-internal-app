"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { Drawer } from "@/components/Drawer";
import { ImportDrawer } from "@/components/ImportDrawer";
import { CoverCard } from "@/components/CoverCard";
import { getStatusChipClass } from "@/constant/resources/status-badge";
import { cachedFetchJson, invalidateClientCache } from "@/lib/client-cache";
import { InlineRecordsWorkspace } from "@/components/InlineRecordsWorkspace";
import { DashboardSummaryStrip } from "@/features/dashboard/DashboardSummaryStrip";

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

function formatLevelDisplay(raw: string): string {
  return raw.trim();
}

function getLevelTitle(
  s: StudentRecord,
  activeClasses: Record<string, unknown>[] = []
): string {
  const directLevel = toSafeText(s.level) || toSafeText(s.levelTitle) || toSafeText(s.level_name);
  if (directLevel) return formatLevelDisplay(directLevel);

  const matchedClass = findMatchedClass(s, activeClasses);
  if (!matchedClass) return "";

  const cohortLevel =
    toSafeText(matchedClass.level) ||
    toSafeText(matchedClass.levelTitle) ||
    toSafeText(matchedClass.level_name) ||
    toSafeText(matchedClass.educationLevel) ||
    toSafeText(matchedClass.education_level);
  return formatLevelDisplay(cohortLevel);
}

function getMajorTitle(s: StudentRecord): string {
  return toSafeText(s.majorTitle) || toSafeText(s.major) || "-";
}

function getCourseTitles(s: StudentRecord): string[] {
  const raw = (s as Record<string, unknown>).courses;
  if (Array.isArray(raw) && raw.length > 0) {
    return raw.map((item) => toSafeText(item)).filter(Boolean);
  }
  const primary = toSafeText((s as Record<string, unknown>).course);
  return primary ? [primary] : [];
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
  const levelNorm = getLevelTitle(s, activeClasses).trim().toLowerCase();
  const target = tab.trim().toLowerCase();
  if (levelNorm && levelNorm === target) return true;
  const combined = `${levelNorm} ${getClassTitle(s, activeClasses)} ${toSafeText(s.academicYear)}`.toLowerCase();
  if (target === "igcse o level" || target === "igcse") {
    return (
      !levelNorm.includes("a level") &&
      !levelNorm.includes("ial") &&
      !levelNorm.includes("lal") &&
      (combined.includes("igcse") || combined.includes("o level"))
    );
  }
  if (target === "ial" || target === "a level" || target === "igcse lal level ( a level )") {
    return (
      combined.includes("ial") ||
      combined.includes("lal") ||
      combined.includes("a level")
    );
  }
  return combined.includes(target);
}

export default function StudentInformationPage() {
  const router = useRouter();
  const [view, setView] = useState<"hub" | "students">("students");
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [activeClasses, setActiveClasses] = useState<Record<string, unknown>[]>([]);
  const [dbLevels, setDbLevels] = useState<{ id: string; title: string; sortOrder?: number }[]>([]);
  const [loading, setLoading] = useState(false);
  const [showImportStudents, setShowImportStudents] = useState(false);
  const [importNotice, setImportNotice] = useState("");
  const [selectedYear, setSelectedYear] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "FROZEN" | "LEFT" | "INACTIVE">("ACTIVE");
  const [studentStep, setStudentStep] = useState<"levels" | "list">("levels");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(null);
  const [fetchedQr, setFetchedQr] = useState<{
    studentId: string;
    src: string;
    failed?: boolean;
  } | null>(null);
  const [parents, setParents] = useState<GuardianRecord[]>([]);
  const [selectedGuardian, setSelectedGuardian] = useState<{
    guardian: GuardianRecord | null;
    student: StudentRecord;
  } | null>(null);

  async function loadStudents(force = false) {
    setLoading(true);
    try {
      if (force) {
        invalidateClientCache("/api/students");
      }
      // `/api/students` already includes classes and parents in `meta`, so a
      // single request is enough for the hub instead of three parallel calls.
      const { ok, data } = await cachedFetchJson<Record<string, unknown>>("/api/students", {
        ttlMs: 120_000,
        force,
      });
      if (ok && data) {
        const rawList: StudentRecord[] = Array.isArray(data?.students)
          ? (data.students as StudentRecord[])
          : Array.isArray(data?.results)
            ? (data.results as StudentRecord[])
            : Array.isArray(data)
              ? (data as StudentRecord[])
              : [];
        const list = rawList.filter((st) => {
          const rec = st as Record<string, unknown>;
          return !rec.deletedAt;
        });
        const meta = data?.meta as Record<string, unknown> | undefined;
        setStudents(list);
        setParents(Array.isArray(meta?.parents) ? (meta.parents as GuardianRecord[]) : []);
        setActiveClasses(extractClassList(meta?.classes));
        setDbLevels(
          Array.isArray(meta?.levels)
            ? (meta.levels as { id: string; title: string; sortOrder?: number }[])
            : []
        );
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
    const timer = setTimeout(() => {
      void loadStudents();
    }, 0);
    const onSync = (e: Event) => {
      const entity = (e as CustomEvent<{ entity?: string }>).detail?.entity || "";
      if (["students", "classes", "majors", "courses", "parents", "levels"].includes(entity)) {
        void loadStudents(true);
      }
    };
    window.addEventListener("hinthar:sync", onSync);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("hinthar:sync", onSync);
    };
  }, []);

  const yearTabs = useMemo(() => {
    const unique = new Set<string>(
      dbLevels.map((l) => (l.title || "").trim()).filter(Boolean)
    );
    return ["All", ...Array.from(unique)];
  }, [dbLevels]);

  const statusCounts = useMemo(() => {
    const counts = { ALL: students.length, ACTIVE: 0, FROZEN: 0, LEFT: 0, INACTIVE: 0 };
    for (const s of students) {
      const st = getStatusText(s).toUpperCase();
      if (st === "FROZEN" || (s as Record<string, unknown>).isFrozen) counts.FROZEN++;
      else if (st === "LEFT" || st === "TRANSFERRED") counts.LEFT++;
      else if (st === "INACTIVE") counts.INACTIVE++;
      else counts.ACTIVE++;
    }
    return counts;
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (!matchesYearTab(s, selectedYear, activeClasses)) return false;
      const st = getStatusText(s).toUpperCase();
      const isFroz = st === "FROZEN" || Boolean((s as Record<string, unknown>).isFrozen);
      if (statusFilter === "ACTIVE" && (isFroz || st === "LEFT" || st === "TRANSFERRED" || st === "INACTIVE")) return false;
      if (statusFilter === "FROZEN" && !isFroz) return false;
      if (statusFilter === "LEFT" && st !== "LEFT" && st !== "TRANSFERRED") return false;
      if (statusFilter === "INACTIVE" && st !== "INACTIVE") return false;
      if (!q) return true;
      const hay = [
        getStudentCode(s),
        getStudentName(s),
        getClassTitle(s, activeClasses),
        toSafeText(s.className),
        getLevelTitle(s, activeClasses),
        toSafeText(s.academicYear),
        getMajorTitle(s),
        getStatusText(s),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [students, selectedYear, statusFilter, searchQuery, activeClasses]);

  useEffect(() => {
    if (!selectedStudent) return;
    const existingQr = toSafeText(selectedStudent.qrCode || selectedStudent.qrCodeData);
    if (existingQr.startsWith("data:image")) return;

    const studentId = String(selectedStudent.id);
    let active = true;
    void cachedFetchJson<{ qrCodeData?: string; qrCode?: string }>(
      `/api/students/${encodeURIComponent(studentId)}/qr`,
      { ttlMs: 300_000 }
    ).then(({ ok, data }) => {
      if (!active) return;
      const fetched = ok && data ? toSafeText(data.qrCodeData || data.qrCode) : "";
      if (fetched.startsWith("data:image")) {
        setFetchedQr({ studentId, src: fetched });
      } else {
        setFetchedQr({ studentId, src: "", failed: true });
      }
    });
    return () => {
      active = false;
    };
  }, [selectedStudent]);

  const drawerQrSrc = useMemo(() => {
    if (!selectedStudent) return "";
    const rawQr = toSafeText(selectedStudent.qrCode || selectedStudent.qrCodeData);
    if (rawQr.startsWith("data:image")) {
      return rawQr;
    }
    const studentId = String(selectedStudent.id);
    if (fetchedQr && fetchedQr.studentId === studentId) {
      if (fetchedQr.src.startsWith("data:image")) {
        return fetchedQr.src;
      }
      // Never send check-in bearer tokens to third-party QR services (e.g. api.qrserver.com).
      return "";
    }
    return "";
  }, [selectedStudent, fetchedQr]);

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
    <AdminShell title={view === "hub" ? "Hinthar Education Dashboard" : "Student Information"}>
      <div className={"space-y-6 text-zinc-900"}>
        <InlineRecordsWorkspace onUpdated={loadStudents} />

        {view === "hub" ? (
          <div className="space-y-6">
            <DashboardSummaryStrip />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 max-w-3xl mx-auto pt-2">
            <CoverCard
              cardKey="admin:hub:students"
              title="Student Information"
              subtitle={`${students.length} students`}
              footerText="Student Directory"
              defaultPreset="sky-plaid"
              onClick={() => {
                setView("students");
                setStudentStep("levels");
                setSelectedYear("All");
                setSelectedStudent(null);
              }}
            />
            <CoverCard
              cardKey="admin:hub:teacher-timetable"
              title="Teacher Timetable"
              subtitle="Master Schedule"
              footerText="Faculty Timetable"
              defaultPreset="cobalt-pixels"
              href="/teacher-timetable"
            />
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {studentStep === "list" ? (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search students"
                    aria-label="Search students"
                    className="h-9 w-64 rounded-none border border-black/[0.1] bg-white px-3 text-xs outline-none"
                  />
                  <div className="inline-flex flex-wrap items-center gap-1 rounded-none border border-black/[0.08] bg-white p-1">
                    {(["ALL", "ACTIVE", "FROZEN", "LEFT", "INACTIVE"] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`rounded-none px-2.5 py-1 text-[11px] font-semibold transition ${
                          statusFilter === st
                            ? "bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] text-white"
                            : "text-[var(--hinthar-muted)] hover:bg-black/[0.04]"
                        }`}
                      >
                        {st[0] + st.slice(1).toLowerCase()} ({statusCounts[st]})
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div />
              )}
              <div className="flex items-center gap-2">
                {studentStep === "list" && (
                  <button
                    type="button"
                    onClick={() => {
                      setStudentStep("levels");
                      setSelectedStudent(null);
                      setSearchQuery("");
                    }}
                    aria-label="Back"
                    title="Back"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-none border border-zinc-300 bg-white text-sm font-semibold text-zinc-900 hover:bg-zinc-100 transition"
                  >
                    &larr;
                  </button>
                )}
                {studentStep === "list" && (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="print:hidden inline-flex h-9 items-center justify-center rounded-none border border-zinc-300 bg-white px-3.5 text-xs font-semibold text-zinc-900 hover:bg-zinc-100 transition"
                  >
                    Print
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowImportStudents(true)}
                  className="print:hidden inline-flex h-9 items-center justify-center rounded-none border border-[var(--hinthar-navy)] bg-white px-3.5 text-xs font-semibold text-[var(--hinthar-navy)] hover:bg-[var(--hinthar-navy)]/5 transition"
                >
                  Import CSV
                </button>
                <button
                  type="button"
                  onClick={() => void loadStudents(true)}
                  className="inline-flex h-9 items-center justify-center rounded-none border border-black bg-black px-3.5 text-xs font-semibold text-white hover:bg-zinc-800 transition"
                >
                  {loading ? "Refreshing..." : "Refresh"}
                </button>
              </div>
            </div>

            {importNotice && (
              <div className="rounded-none border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] px-4 py-2.5 text-xs font-medium text-emerald-800">
                {importNotice}
              </div>
            )}

            {studentStep === "levels" ? (
              <div className="w-full overflow-hidden rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)]">
                <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  <span>Education Levels / Year Filter</span>
                  <span>Students</span>
                </div>

                <div className="divide-y divide-zinc-200">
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
                            ? "bg-zinc-900 text-white"
                            : "bg-white text-zinc-800 hover:bg-zinc-50"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <span
                            className={`h-2 w-2 rounded-full ${
                              active ? "bg-white" : "bg-zinc-300"
                            }`}
                          />
                          <span>{tab}</span>
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 font-mono text-[11px] ${
                            active
                              ? "bg-zinc-800 text-white"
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
              <div className="overflow-x-auto rounded-none border border-black/[0.08] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] text-[var(--hinthar-text)] shadow-2xs">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-black/[0.06] bg-[var(--hinthar-navy-light)] text-[11px] font-semibold text-[var(--hinthar-muted)]">
                    <tr>
                      <th className="px-4 py-3">Student ID</th>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Level</th>
                      <th className="px-4 py-3">Class</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Source</th>
                      <th className="px-4 py-3">Updated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.05]">
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-[var(--hinthar-muted)]">
                          {loading ? "Loading students..." : "No matching students found."}
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((s) => {
                        const rec = s as Record<string, unknown>;
                        const batchId = typeof rec.lastImportBatchId === "string" ? rec.lastImportBatchId : null;
                        const updatedRaw = typeof rec.updatedAt === "string" ? rec.updatedAt : null;
                        return (
                          <tr
                            key={String(s.id)}
                            onClick={() => setSelectedStudent(s)}
                            className="cursor-pointer hover:bg-black/[0.02] transition"
                          >
                            <td className="px-4 py-3 font-mono font-semibold">{getStudentCode(s)}</td>
                            <td className="px-4 py-3 font-medium">{getStudentName(s)}</td>
                            <td className="px-4 py-3 text-[var(--hinthar-muted)]">{getLevelTitle(s, activeClasses) || "-"}</td>
                            <td className="px-4 py-3 font-medium">{getClassTitle(s, activeClasses)}</td>
                            <td className="px-4 py-3">
                              <span className={getStatusChipClass(getStatusText(s))}>
                                {getStatusText(s)}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-[var(--hinthar-muted)]">
                              {batchId ? "Imported" : "Manual"}
                            </td>
                            <td className="px-4 py-3 text-[var(--hinthar-muted)] whitespace-nowrap">
                              {updatedRaw ? new Date(updatedRaw).toLocaleDateString() : "-"}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}

            <Drawer
              open={Boolean(selectedStudent)}
              onClose={() => setSelectedStudent(null)}
              title={selectedStudent ? getStudentName(selectedStudent) : "Student"}
              subtitle={selectedStudent ? getStudentCode(selectedStudent) : undefined}
              badge={selectedStudent ? <span className={getStatusChipClass(getStatusText(selectedStudent))}>{getStatusText(selectedStudent)}</span> : undefined}
              widthClass="max-w-md"
              footer={selectedStudent ? (
                <div className="flex w-full items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => { const id = selectedStudent.id; setSelectedStudent(null); router.push("/students/" + encodeURIComponent(String(id))); }}
                    className="h-9 rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-4 text-xs font-semibold text-white hover:bg-[var(--hinthar-navy-hover)]"
                  >
                    Open profile
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedStudent(null)}
                    className="h-9 rounded-none border border-black/[0.1] bg-white px-4 text-xs font-semibold text-[var(--hinthar-text)]"
                  >
                    Close
                  </button>
                </div>
              ) : undefined}
            >
              {selectedStudent && (
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between border-b border-black/[0.06] py-2"><span className="text-[var(--hinthar-muted)]">Level</span><span className="font-medium">{getLevelTitle(selectedStudent, activeClasses) || "-"}</span></div>
                  <div className="flex justify-between border-b border-black/[0.06] py-2"><span className="text-[var(--hinthar-muted)]">Class</span><span className="font-medium">{getClassTitle(selectedStudent, activeClasses)}</span></div>
                  <div className="flex justify-between border-b border-black/[0.06] py-2"><span className="text-[var(--hinthar-muted)]">Academic Year</span><span className="font-medium">{toSafeText(selectedStudent.academicYear) || "-"}</span></div>
                  <div className="flex justify-between border-b border-black/[0.06] py-2"><span className="text-[var(--hinthar-muted)]">Guardian</span><span className="font-medium">{getParentName(selectedStudent)}</span></div>
                  <div className="flex justify-between border-b border-black/[0.06] py-2"><span className="text-[var(--hinthar-muted)]">Phone</span><span className="font-medium">{toSafeText(selectedStudent.phone) || "-"}</span></div>
                  <div className="flex justify-between border-b border-black/[0.06] py-2"><span className="text-[var(--hinthar-muted)]">Email</span><span className="font-medium">{toSafeText(selectedStudent.email) || "-"}</span></div>
                </div>
              )}
            </Drawer>
          </div>
        )}
        {showImportStudents && (
          <ImportDrawer
            open={showImportStudents}
            kind="STUDENTS"
            endpoint="/api/academics/import/students"
            title="Import Students"
            onClose={() => setShowImportStudents(false)}
            onImported={(_batchId, summary) => {
              setImportNotice(
                `Imported ${summary.create} created, ${summary.update} updated, ${summary.noop} skipped.`,
              );
              invalidateClientCache();
              for (const entity of ["students", "classes", "courses", "levels"]) {
                window.dispatchEvent(new CustomEvent("hinthar:sync", { detail: { entity } }));
              }
              void loadStudents(true);
            }}
          />
        )}
      </div>
    </AdminShell>
  );
}
