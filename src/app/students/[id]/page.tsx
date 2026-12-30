"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import QRCode from "qrcode";
import { AdminShell } from "@/components/AdminShell";
import { ConfirmModal } from "@/components/confirm-modal";
import { StudentNoticePanel } from "@/features/communications/components/StudentNoticePanel";
import { StudentYearlyReportPanel } from "@/features/reports/StudentYearlyReportPanel";
import { StudentImportHistoryPanel } from "@/features/academic-setup/components/StudentImportHistoryPanel";

type CourseItem = {
  id: string;
  courseCode?: string;
  title: string;
};

type EnrollmentItem = {
  id: string;
  classId: string;
  status: string;
  classGroup?: {
    id: string;
    title: string;
    classCode: string;
    level?: { id: string; title: string } | null;
  } | null;
};

type StudentDetail = {
  id: number;
  uniqueCode: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  dateOfBirth?: string | null;
  enrollmentDate?: string | null;
  createdAt?: string | null;
  guardianContact?: string | null;
  examCandidateNumber?: string | null;
  academicYear?: string | null;
  academicYearId?: string | null;
  className?: string | null;
  checkInToken?: string;
  isFrozen?: boolean;
  accountStatus?: string;
  level?: { id: string; title: string } | null;
  major?: { id: string; title: string; majorCode?: string } | null;
  campus?: { id: string; name: string; campusCode?: string } | null;
  parent?: { id: string; parentCode: string; name: string; phone?: string | null; email?: string | null } | null;
  courses?: CourseItem[];
  enrollments?: EnrollmentItem[];
  studentEnrollments?: {
    id: string;
    academicYearId: string;
    className?: string | null;
    status: string;
    academicYear?: { id: string; label: string; isClosed?: boolean } | null;
    campus?: { id: string; name: string } | null;
    level?: { id: string; title: string } | null;
    classGroup?: { id: string; title: string } | null;
    major?: { id: string; title: string } | null;
  }[];
};

type ScheduleItem = {
  id: string;
  classId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room: string;
  subject?: string | null;
  isActive?: boolean;
  course?: { id: string; title: string } | null;
  classSubject?: { subject?: { id: string; title: string } | null } | null;
  teacher?: { id: string; fullName?: string; name?: string | null } | null;
  classGroup?: { id: string; title: string } | null;
};

type AttendanceRow = {
  id: string;
  status: string;
  score: number;
  note?: string | null;
  session?: {
    date?: string;
    schedule?: {
      startTime?: string;
      endTime?: string;
      subject?: string | null;
      course?: { id: string; title: string } | null;
      classSubject?: { subject?: { id: string; title: string } | null } | null;
    } | null;
  } | null;
};

type AttendanceReport = {
  total: number;
  presentCount: number;
  leaveCount: number;
  absentCount: number;
  attendanceRate: number | null;
  rows: AttendanceRow[];
};

const DAYS = [
  { num: 1, label: "Monday" },
  { num: 2, label: "Tuesday" },
  { num: 3, label: "Wednesday" },
  { num: 4, label: "Thursday" },
  { num: 5, label: "Friday" },
  { num: 6, label: "Saturday" },
  { num: 7, label: "Sunday" },
];

const SUBJECT_PALETTE = [
  "bg-purple-200 text-zinc-900",
  "bg-purple-400 text-white",
  "bg-yellow-200 text-zinc-900",
  "bg-sky-200 text-zinc-900",
  "bg-sky-500 text-white",
  "bg-amber-400 text-zinc-900",
  "bg-lime-400 text-zinc-900",
  "bg-rose-200 text-zinc-900",
];

function subjectColor(label: string) {
  let h = 0;
  for (let i = 0; i < label.length; i++) h = label.charCodeAt(i) + ((h << 5) - h);
  return SUBJECT_PALETTE[Math.abs(h) % SUBJECT_PALETTE.length];
}

function format12h(hhmm: string) {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  if (Number.isNaN(h)) return hhmm;
  const suffix = h >= 12 ? "pm" : "am";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr || "00"} ${suffix}`;
}

function parseEnrollmentStart(raw?: string | null, fallbackIso?: string | null): Date {
  const clean = (raw || "").trim();
  if (clean) {
    // Handle MM/DD/YYYY (e.g. "11/26/2026")
    const slashMatch = clean.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (slashMatch) {
      return new Date(Number(slashMatch[3]), Number(slashMatch[1]) - 1, 1);
    }
    // Handle YYYY-MM-DD or YYYY-MM
    const isoMatch = clean.match(/^(\d{4})-(\d{1,2})/);
    if (isoMatch) {
      return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, 1);
    }
    const parsed = new Date(clean);
    if (!Number.isNaN(parsed.getTime())) {
      return new Date(parsed.getFullYear(), parsed.getMonth(), 1);
    }
  }
  if (fallbackIso) {
    const fb = new Date(fallbackIso);
    if (!Number.isNaN(fb.getTime())) {
      return new Date(fb.getFullYear(), fb.getMonth(), 1);
    }
  }
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

function parseEnrollmentIsoDate(raw?: string | null, fallbackIso?: string | null): string | null {
  const clean = (raw || "").trim();
  if (clean) {
    const slashMatch = clean.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (slashMatch) {
      return `${slashMatch[3]}-${slashMatch[1].padStart(2, "0")}-${slashMatch[2].padStart(2, "0")}`;
    }
    const isoMatch = clean.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (isoMatch) {
      return `${isoMatch[1]}-${isoMatch[2].padStart(2, "0")}-${isoMatch[3].padStart(2, "0")}`;
    }
  }
  if (fallbackIso && /^\d{4}-\d{2}-\d{2}/.test(fallbackIso)) {
    return fallbackIso.slice(0, 10);
  }
  return null;
}

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split("-");
  const d = new Date(Number(y), Number(m) - 1, 1);
  if (Number.isNaN(d.getTime())) return ym;
  return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function resolveRowSubject(r: AttendanceRow): string {
  const sched = r.session?.schedule;
  return (
    sched?.classSubject?.subject?.title ||
    sched?.course?.title ||
    sched?.subject ||
    "General Session"
  );
}

function classifyStatus(status: string): "present" | "leave" | "absent" {
  const s = (status || "").toUpperCase();
  if (s === "PRESENT" || s === "LATE") return "present";
  if (s === "LEAVE" || s === "EXCUSED") return "leave";
  return "absent";
}

export default function StudentProfilePage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const studentId = Number(params?.id);

  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [academicYears, setAcademicYears] = useState<
    { id: string; label: string; startDate: string; endDate: string }[]
  >([]);
  const [report, setReport] = useState<AttendanceReport | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [regeneratingQr, setRegeneratingQr] = useState(false);
  const [freezeModalOpen, setFreezeModalOpen] = useState(false);
  const [freezeBusy, setFreezeBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [monthFilter, setMonthFilter] = useState<string>("ALL");
  const [subjectFilter, setSubjectFilter] = useState<string>("ALL");

  const isValidStudentId = Number.isFinite(studentId) && studentId > 0;

  useEffect(() => {
    if (!isValidStudentId) return;

    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [studentsRes, schedulesRes, reportRes, yearsRes] = await Promise.all([
          fetch("/api/students", { cache: "no-store" }),
          fetch("/api/schedules", { cache: "no-store" }),
          fetch(
            `/api/academics/reports/student/${studentId}?from=2020-01-01&to=2035-12-31`,
            { cache: "no-store" }
          ),
          fetch("/api/academics/years", { cache: "no-store" }),
        ]);

        if (!active) return;

        const studentsJson = await studentsRes.json().catch(() => ({}));
        const list: StudentDetail[] = Array.isArray(studentsJson?.students)
          ? studentsJson.students
          : Array.isArray(studentsJson)
            ? studentsJson
            : [];
        const found = list.find((item) => Number(item.id) === studentId) || null;
        if (!found) {
          setError("Student record not found.");
          setLoading(false);
          return;
        }
        setStudent(found);

        const schedJson = await schedulesRes.json().catch(() => ({}));
        const schedList: ScheduleItem[] = Array.isArray(schedJson?.schedules)
          ? schedJson.schedules
          : Array.isArray(schedJson)
            ? schedJson
            : [];
        setSchedules(schedList);

        if (reportRes.ok) {
          const repJson = await reportRes.json().catch(() => null);
          if (repJson && Array.isArray(repJson.rows)) {
            setReport(repJson);
          }
        }
        if (yearsRes.ok) {
          const yearsJson = await yearsRes.json().catch(() => []);
          if (Array.isArray(yearsJson)) {
            setAcademicYears(yearsJson);
          }
        }
      } catch {
        if (active) setError("Could not load student profile.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    const onSync = (e: Event) => {
      const entity = (e as CustomEvent<{ entity?: string }>).detail?.entity || "";
      if (["students", "classes", "schedules", "attendance"].includes(entity)) {
        void load();
      }
    };
    window.addEventListener("hinthar:sync", onSync);
    return () => {
      active = false;
      window.removeEventListener("hinthar:sync", onSync);
    };
  }, [studentId]);

  useEffect(() => {
    if (!student) return;
    let cancelled = false;
    const token = student.checkInToken || student.uniqueCode;
    QRCode.toDataURL(token, { width: 220, margin: 1 })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [student]);

  const studentTimetable = useMemo(() => {
    if (!student) return [];
    const enrolledClassIds = new Set(
      (student.enrollments || []).map((e) => e.classId).filter(Boolean)
    );
    const enrolledCourseIds = new Set((student.courses || []).map((c) => c.id));
    const enrolledCourseTitles = new Set(
      (student.courses || []).map((c) => c.title.trim().toLowerCase())
    );
    if (enrolledCourseIds.size === 0 && enrolledCourseTitles.size === 0) return [];

    return schedules
      .filter((sch) => {
        if (sch.isActive === false) return false;
        const matchesClass =
          (enrolledClassIds.size > 0 && enrolledClassIds.has(sch.classId)) ||
          (student.className &&
            sch.classGroup?.title?.trim().toLowerCase() ===
              student.className.trim().toLowerCase());
        if (!matchesClass) return false;

        const cId = sch.course?.id || sch.classSubject?.subject?.id;
        const subTitle = (
          sch.classSubject?.subject?.title ||
          sch.course?.title ||
          sch.subject ||
          ""
        )
          .trim()
          .toLowerCase();
        if (cId && enrolledCourseIds.has(cId)) return true;
        if (subTitle && enrolledCourseTitles.has(subTitle)) return true;
        return false;
      })
      .sort((a, b) => {
        if (a.dayOfWeek !== b.dayOfWeek) return a.dayOfWeek - b.dayOfWeek;
        return a.startTime.localeCompare(b.startTime);
      });
  }, [student, schedules]);

  const matchedAcademicYear = useMemo(() => {
    if (!student) return null;
    return (
      academicYears.find(
        (y) =>
          (student.academicYearId && y.id === student.academicYearId) ||
          (student.academicYear && y.label.trim() === student.academicYear.trim())
      ) || null
    );
  }, [student, academicYears]);

  const enrollmentIsoDate = useMemo(
    () => parseEnrollmentIsoDate(student?.enrollmentDate, student?.createdAt),
    [student]
  );

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    const start = parseEnrollmentStart(student?.enrollmentDate, student?.createdAt);
    const now = new Date();
    let end = new Date(now.getFullYear(), now.getMonth(), 1);
    if (matchedAcademicYear?.endDate && /^\d{4}-\d{2}/.test(matchedAcademicYear.endDate)) {
      const [ey, em] = matchedAcademicYear.endDate.split("-");
      const yearEndMonth = new Date(Number(ey), Number(em) - 1, 1);
      if (!Number.isNaN(yearEndMonth.getTime()) && yearEndMonth > end) {
        end = yearEndMonth;
      }
    }
    const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
    let guard = 0;
    while (cursor <= end && guard < 48) {
      const ym = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`;
      set.add(ym);
      cursor.setMonth(cursor.getMonth() + 1);
      guard++;
    }
    for (const r of report?.rows || []) {
      const d = r.session?.date || "";
      if (d.length >= 7) set.add(d.slice(0, 7));
    }
    return Array.from(set).sort().reverse();
  }, [student, matchedAcademicYear, report]);

  const availableSubjects = useMemo(() => {
    const set = new Set<string>();
    for (const c of student?.courses || []) {
      if (c.title?.trim()) set.add(c.title.trim());
    }
    for (const r of report?.rows || []) {
      set.add(resolveRowSubject(r));
    }
    return Array.from(set).sort();
  }, [student, report]);

  const filteredRows = useMemo(() => {
    const endIso = matchedAcademicYear?.endDate || null;
    return (report?.rows || []).filter((r) => {
      const d = r.session?.date || "";
      if (enrollmentIsoDate && d && d < enrollmentIsoDate) return false;
      if (endIso && d && d > endIso) return false;
      if (monthFilter !== "ALL" && !d.startsWith(monthFilter)) return false;
      if (subjectFilter !== "ALL" && resolveRowSubject(r) !== subjectFilter) return false;
      return true;
    });
  }, [report, enrollmentIsoDate, matchedAcademicYear, monthFilter, subjectFilter]);

  const stats = useMemo(() => {
    let present = 0;
    let leave = 0;
    let absent = 0;
    let scoreSum = 0;
    const bySubject = new Map<
      string,
      { subject: string; total: number; present: number; leave: number; absent: number; scoreSum: number }
    >();

    for (const r of filteredRows) {
      const bucket = classifyStatus(r.status);
      const score = typeof r.score === "number" ? r.score : bucket === "present" ? 1 : 0;
      scoreSum += score;
      if (bucket === "present") present += 1;
      else if (bucket === "leave") leave += 1;
      else absent += 1;

      const sub = resolveRowSubject(r);
      const entry = bySubject.get(sub) || {
        subject: sub,
        total: 0,
        present: 0,
        leave: 0,
        absent: 0,
        scoreSum: 0,
      };
      entry.total += 1;
      entry.scoreSum += score;
      if (bucket === "present") entry.present += 1;
      else if (bucket === "leave") entry.leave += 1;
      else entry.absent += 1;
      bySubject.set(sub, entry);
    }

    for (const c of student?.courses || []) {
      const sub = c.title?.trim();
      if (!sub) continue;
      if (subjectFilter !== "ALL" && sub !== subjectFilter) continue;
      if (!bySubject.has(sub)) {
        bySubject.set(sub, {
          subject: sub,
          total: 0,
          present: 0,
          leave: 0,
          absent: 0,
          scoreSum: 0,
        });
      }
    }

    const total = filteredRows.length;
    const rate = total > 0 ? Math.round((scoreSum / total) * 1000) / 10 : 0;
    const subjectBreakdown = Array.from(bySubject.values())
      .map((item) => ({
        ...item,
        rate: item.total > 0 ? Math.round((item.scoreSum / item.total) * 1000) / 10 : 0,
      }))
      .sort((a, b) => a.subject.localeCompare(b.subject));

    return { total, present, leave, absent, rate, subjectBreakdown };
  }, [filteredRows, student, subjectFilter]);

  const levelTitle =
    student?.level?.title ||
    student?.enrollments?.[0]?.classGroup?.level?.title ||
    "-";

  async function handleRegenerateQr() {
    if (!student || regeneratingQr) return;
    if (!confirm(`Generate a new QR code for ${student.name}? The old QR card will stop working.`)) {
      return;
    }
    setRegeneratingQr(true);
    try {
      const res = await fetch(`/api/students/${encodeURIComponent(String(student.id))}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ regenerateQr: true, regenerate_qr: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data && typeof data === "object" && data.checkInToken) {
        setStudent((prev) =>
          prev ? { ...prev, checkInToken: String(data.checkInToken) } : prev
        );
      }
    } finally {
      setRegeneratingQr(false);
    }
  }

  async function handleDownloadQrCard() {
    if (!student || !qrDataUrl) return;
    const canvas = document.createElement("canvas");
    const w = 720;
    const h = 400;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clean solid card frame (no dashed margin)
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "#E4E4E7";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(2, 2, w - 4, h - 4, 20);
    ctx.stroke();

    // HINTHAR EDUCATION badge
    ctx.fillStyle = "#18181B";
    ctx.beginPath();
    ctx.roundRect(36, 36, 178, 32, 8);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 13px system-ui, -apple-system, sans-serif";
    ctx.fillText("HINTHAR EDUCATION", 48, 57);

    // Academic year next to badge
    ctx.fillStyle = "#52525B";
    ctx.font = "600 15px system-ui, -apple-system, sans-serif";
    ctx.fillText(student.academicYear || "-", 226, 57);

    // Student Name
    ctx.fillStyle = "#18181B";
    ctx.font = "bold 28px system-ui, -apple-system, sans-serif";
    const nameText = student.name.length > 26 ? `${student.name.slice(0, 25)}…` : student.name;
    ctx.fillText(nameText, 36, 118);

    // Unique Code
    ctx.fillStyle = "#18181B";
    ctx.font = "bold 19px monospace";
    ctx.fillText(student.uniqueCode, 36, 154);

    // Level, Class, Major (high-contrast, clear typography)
    const rows: [string, string][] = [
      ["LEVEL", levelTitle],
      ["CLASS", student.className || "-"],
      ...(student.major?.title ? [["MAJOR", student.major.title] as [string, string]] : []),
    ];
    let y = 212;
    for (const [lbl, val] of rows) {
      ctx.fillStyle = "#71717A";
      ctx.font = "bold 13px system-ui, -apple-system, sans-serif";
      ctx.fillText(lbl, 36, y);
      ctx.fillStyle = "#18181B";
      ctx.font = "600 16px system-ui, -apple-system, sans-serif";
      const valText = val.length > 34 ? `${val.slice(0, 33)}…` : val;
      ctx.fillText(valText, 110, y);
      y += 36;
    }

    // QR box on the right
    const qrBoxX = 460;
    const qrBoxY = 72;
    const qrBoxSize = 224;
    ctx.strokeStyle = "#E4E4E7";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 14);
    ctx.stroke();

    const img = new Image();
    img.src = qrDataUrl;
    await new Promise<void>((resolve) => {
      img.onload = () => resolve();
      img.onerror = () => resolve();
    });
    ctx.drawImage(img, qrBoxX + 12, qrBoxY + 12, qrBoxSize - 24, qrBoxSize - 24);

    const safeCode = (student.uniqueCode || `student-${student.id}`).replace(/[^a-zA-Z0-9_-]/g, "_");
    const link = document.createElement("a");
    link.download = `${safeCode}-qr-card.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  const presentPct = stats.total > 0 ? (stats.present / stats.total) * 100 : 0;
  const leavePct = stats.total > 0 ? (stats.leave / stats.total) * 100 : 0;
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const presentArc = (presentPct / 100) * circumference;
  const leaveArc = (leavePct / 100) * circumference;

  const isFrozen = Boolean(student?.isFrozen) || (student?.accountStatus || "").toUpperCase() === "FROZEN";

  async function handleToggleFreeze() {
    if (!student) return;
    setFreezeBusy(true);
    setError("");
    try {
      const nextFrozen = !isFrozen;
      const res = await fetch(`/api/students/${student.id}/freeze`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isFrozen: nextFrozen }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || data?.error || "Failed to update student status.");
        return;
      }
      setStudent((prev) =>
        prev
          ? {
              ...prev,
              isFrozen: nextFrozen,
              accountStatus: nextFrozen ? "FROZEN" : "ACTIVE",
            }
          : prev
      );
      setFreezeModalOpen(false);
    } catch {
      setError("Network error updating student status.");
    } finally {
      setFreezeBusy(false);
    }
  }

  return (
    <AdminShell title="Student Profile">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined" && window.history.length > 1) {
                router.back();
              } else {
                router.push(isFrozen ? "/frozen-students" : "/academic-setup");
              }
            }}
            className="inline-flex h-9 w-9 items-center justify-center rounded-none border border-zinc-300 bg-white text-sm font-semibold text-zinc-900 hover:border-black hover:bg-zinc-100 transition"
            title="Go Back"
          >
            &larr;
          </button>
          <div className="flex items-center gap-2">
            {student && (
              <button
                type="button"
                onClick={() => setFreezeModalOpen(true)}
                className={`rounded-none border px-3.5 py-2 text-xs font-semibold transition ${
                  isFrozen
                    ? "border-emerald-300 bg-[var(--hinthar-green-light)] text-[var(--hinthar-green)] hover:bg-emerald-100"
                    : "border-sky-300 bg-sky-50 text-sky-700 hover:bg-sky-100"
                }`}
              >
                {isFrozen ? "Unfreeze Student" : "Freeze Student"}
              </button>
            )}
            <Link
              href="/academic-setup"
              className="rounded-none border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 transition"
            >
              Directory
            </Link>
          </div>
        </div>

        {!isValidStudentId ? (
          <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] p-6 text-sm text-red-700">
            Invalid student ID.
          </div>
        ) : loading ? (
          <div className="rounded-none border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
            Loading student profile...
          </div>
        ) : error || !student ? (
          <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] p-6 text-sm text-red-700">
            {error || "Student not found."}
          </div>
        ) : (
          <>
            {/* Top Row: Student Info + QR Display */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2 rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-100 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-block rounded bg-zinc-900 px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-white">
                        {student.uniqueCode}
                      </span>
                      {isFrozen && (
                        <span className="inline-block rounded-none border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-sky-700">
                          FROZEN
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-xl font-bold text-zinc-900">{student.name}</h3>
                  </div>
                  <div className="text-right text-xs font-mono text-zinc-500">
                    <div>{student.academicYear || "-"}</div>
                    <div>{levelTitle}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Class</p>
                    <p className="mt-0.5 font-semibold text-zinc-900">{student.className || "-"}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Major</p>
                    <p className="mt-0.5 font-semibold text-zinc-900">{student.major?.title || "-"}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Email</p>
                    <p className="mt-0.5 font-semibold text-zinc-900 break-all">{student.email || "-"}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Phone</p>
                    <p className="mt-0.5 font-semibold text-zinc-900">{student.phone || "-"}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Guardian</p>
                    <p className="mt-0.5 font-semibold text-zinc-900">
                      {student.parent
                        ? `${student.parent.name}${student.parent.phone ? ` (${student.parent.phone})` : ""}`
                        : student.guardianContact || "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Campus</p>
                    <p className="mt-0.5 font-semibold text-zinc-900">
                      {student.campus?.name || "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Candidate No. (UCI)</p>
                    <p className="mt-0.5 font-mono font-semibold text-zinc-900">
                      {student.examCandidateNumber || "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Date of Birth</p>
                    <p className="mt-0.5 font-semibold text-zinc-900">{student.dateOfBirth || "-"}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Enrollment Date</p>
                    <p className="mt-0.5 font-semibold text-zinc-900">{student.enrollmentDate || "-"}</p>
                  </div>
                </div>

                <div className="pt-1">
                  <p className="font-mono text-[10px] uppercase text-zinc-400 mb-1.5">
                    Enrolled Subjects ({student.courses?.length ?? 0})
                  </p>
                  {Array.isArray(student.courses) && student.courses.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {student.courses.map((c) => (
                        <span
                          key={c.id}
                          className="inline-flex items-center rounded-none border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-800"
                        >
                          {c.title}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-400">No subjects assigned.</p>
                  )}
                </div>

                {Array.isArray(student.studentEnrollments) && student.studentEnrollments.length > 0 && (
                  <div className="pt-2 border-t border-zinc-100">
                    <p className="font-mono text-[10px] uppercase text-zinc-400 mb-1.5">
                      Enrollment History ({student.studentEnrollments.length})
                    </p>
                    <div className="space-y-1.5">
                      {student.studentEnrollments.map((enr) => (
                        <div
                          key={enr.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-none border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-zinc-900">
                              {enr.academicYear?.label || "-"}
                            </span>
                            {enr.level?.title && <span className="text-zinc-500">· {enr.level.title}</span>}
                            {(enr.classGroup?.title || enr.className) && (
                              <span className="font-medium text-zinc-700">
                                · {enr.classGroup?.title || enr.className}
                              </span>
                            )}
                            {enr.campus?.name && <span className="text-zinc-500">· {enr.campus.name}</span>}
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              enr.status === "ACTIVE"
                                ? "bg-emerald-100 text-emerald-700"
                                : enr.status === "PROMOTED"
                                  ? "bg-blue-100 text-blue-700"
                                  : "bg-zinc-200 text-zinc-700"
                            }`}
                          >
                            {enr.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Clean QR Display Card (Download QR Card exports the full framed ID card) */}
              <div className="rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 flex flex-col items-center justify-center gap-3 text-center">
                <div className="h-44 w-44 rounded-none border border-zinc-200 bg-white p-2 flex items-center justify-center">
                  {qrDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={qrDataUrl}
                      alt={`QR for ${student.name}`}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <span className="text-xs font-mono text-zinc-400">Generating QR...</span>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleDownloadQrCard()}
                    disabled={!qrDataUrl}
                    className="rounded-none border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-900 hover:bg-zinc-100 disabled:opacity-50 transition"
                  >
                    Download QR Card
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRegenerateQr()}
                    disabled={regeneratingQr}
                    className="rounded-none border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 disabled:opacity-50 transition"
                  >
                    {regeneratingQr ? "Regenerating..." : "Regenerate QR"}
                  </button>
                </div>
              </div>
            </div>

            {/* 7-Day Timetable (assigned subjects only) */}
            <div className="rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50/70 px-4 py-3">
                <div>
                  <div className="text-xs font-bold tracking-wide text-zinc-900 uppercase">
                    7-Day Timetable &middot; {student.className || "-"} ({levelTitle})
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">
                    Showing only subjects assigned to {student.name}
                  </div>
                </div>
                <span className="text-xs font-mono text-zinc-500">
                  {studentTimetable.length} session(s) / week
                </span>
              </div>

              {studentTimetable.length === 0 ? (
                <p className="text-xs text-zinc-500 p-5">
                  No timetable slots found for {student.name}&apos;s assigned subjects.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200">
                  {DAYS.map((day) => {
                    const daySlots = studentTimetable.filter(
                      (sch) => (Number(sch.dayOfWeek) === 0 ? 7 : Number(sch.dayOfWeek)) === day.num
                    );
                    const isWeekend = day.num === 6 || day.num === 7;
                    const shortDay = day.label.slice(0, 3).toUpperCase();

                    return (
                      <div key={day.num} className="flex flex-col min-h-[200px] bg-white">
                        <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50/50 px-3 py-2">
                          <span className="text-[11px] font-bold tracking-wider text-zinc-800">
                            {shortDay}
                            {isWeekend && (
                              <span className="ml-1 rounded bg-zinc-200 px-1 py-0.5 text-[9px] font-semibold text-zinc-600">
                                WKND
                              </span>
                            )}
                          </span>
                          <span className="text-[10px] font-mono text-zinc-500">
                            {daySlots.length} {daySlots.length === 1 ? "SLOT" : "SLOTS"}
                          </span>
                        </div>

                        <div className="flex-1 p-2 space-y-2">
                          {daySlots.length === 0 ? (
                            <div className="flex h-20 items-center justify-center text-center text-[11px] text-zinc-400">
                              No slots
                            </div>
                          ) : (
                            daySlots.map((sch) => {
                              const subName =
                                sch.classSubject?.subject?.title ||
                                sch.course?.title ||
                                sch.subject ||
                                "Subject";
                              const teacherName =
                                sch.teacher?.fullName || sch.teacher?.name || "-";
                              const colorCls = subjectColor(subName);
                              return (
                                <div
                                  key={sch.id}
                                  className={`w-full text-left rounded-none border border-black/10 p-2 shadow-2xs ${colorCls}`}
                                >
                                  <div className="text-[13px] font-bold leading-snug">
                                    {subName}
                                  </div>
                                  <div className="mt-1 text-[10px] font-mono font-semibold tracking-tight whitespace-nowrap">
                                    {format12h(sch.startTime)} &ndash; {format12h(sch.endTime)}
                                  </div>
                                  <div className="mt-1.5 truncate text-[11px] opacity-85">
                                    {teacherName}
                                  </div>
                                  {sch.room && (
                                    <div className="mt-0.5 truncate text-[10px] font-mono opacity-75">
                                      Rm: {sch.room}
                                    </div>
                                  )}
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Attendance per Subject by Month & All Months */}
            <div className="rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-900">
                    Attendance per Subject
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Filter by month or view all months combined.
                  </p>
                </div>
                <div className="print:hidden flex flex-wrap items-center gap-2">
                  <select
                    value={monthFilter}
                    onChange={(e) => setMonthFilter(e.target.value)}
                    className="rounded-none border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
                  >
                    <option value="ALL">From Enrolled to Now</option>
                    {availableMonths.map((m) => (
                      <option key={m} value={m}>
                        {formatMonthLabel(m)}
                      </option>
                    ))}
                  </select>
                  <select
                    value={subjectFilter}
                    onChange={(e) => setSubjectFilter(e.target.value)}
                    className="rounded-none border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
                  >
                    <option value="ALL">All Subjects</option>
                    {availableSubjects.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="rounded-none border border-zinc-200 bg-zinc-50 p-3">
                  <p className="text-[10px] font-mono uppercase text-zinc-500">Total</p>
                  <p className="mt-1 text-xl font-bold text-zinc-900">{stats.total}</p>
                </div>
                <div className="rounded-none border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)]/60 p-3">
                  <p className="text-[10px] font-mono uppercase text-emerald-700">Present</p>
                  <p className="mt-1 text-xl font-bold text-emerald-700">{stats.present}</p>
                </div>
                <div className="rounded-none border border-amber-200 bg-amber-50/60 p-3">
                  <p className="text-[10px] font-mono uppercase text-amber-700">On Leave</p>
                  <p className="mt-1 text-xl font-bold text-amber-700">{stats.leave}</p>
                </div>
                <div className="rounded-none border border-rose-200 bg-rose-50/60 p-3">
                  <p className="text-[10px] font-mono uppercase text-rose-700">Absent</p>
                  <p className="mt-1 text-xl font-bold text-rose-700">{stats.absent}</p>
                </div>
                <div className="rounded-none border border-zinc-200 bg-zinc-900 p-3 text-white">
                  <p className="text-[10px] font-mono uppercase text-zinc-300">Rate</p>
                  <p className="mt-1 text-xl font-bold">{stats.rate}%</p>
                </div>
              </div>

              {/* Donut + Per-Subject Bars */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                <div className="flex flex-col items-center justify-center rounded-none border border-zinc-100 bg-zinc-50/60 p-4">
                  <svg viewBox="0 0 120 120" className="h-32 w-32 -rotate-90">
                    <circle
                      cx="60"
                      cy="60"
                      r={radius}
                      fill="transparent"
                      stroke="#FECDD3"
                      strokeWidth="14"
                    />
                    {stats.total > 0 && (
                      <>
                        <circle
                          cx="60"
                          cy="60"
                          r={radius}
                          fill="transparent"
                          stroke="var(--hinthar-green)"
                          strokeWidth="14"
                          strokeDasharray={`${presentArc} ${circumference}`}
                          strokeDashoffset={0}
                        />
                        <circle
                          cx="60"
                          cy="60"
                          r={radius}
                          fill="transparent"
                          stroke="#F59E0B"
                          strokeWidth="14"
                          strokeDasharray={`${leaveArc} ${circumference}`}
                          strokeDashoffset={-presentArc}
                        />
                      </>
                    )}
                  </svg>
                  <div className="mt-2 flex items-center gap-3 text-[11px] font-mono text-zinc-600">
                    <span className="flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" /> Present
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-amber-500" /> Leave
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-rose-300" /> Absent
                    </span>
                  </div>
                </div>

                <div className="md:col-span-2 space-y-2.5">
                  {stats.subjectBreakdown.length === 0 ? (
                    <p className="text-xs text-zinc-500 py-4">
                      No attendance sessions recorded for the selected period.
                    </p>
                  ) : (
                    stats.subjectBreakdown.map((item) => (
                      <div key={item.subject} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-zinc-900">{item.subject}</span>
                          <span className="font-mono text-[11px] text-zinc-500">
                            {item.present}P · {item.leave}L · {item.absent}A ({item.rate}%)
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-100">
                          <div
                            className="h-full rounded-full bg-zinc-900 transition-all"
                            style={{ width: `${Math.min(100, Math.max(0, item.rate))}%` }}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Date-by-date Subject Attendance Log */}
              <div className="pt-3 border-t border-zinc-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-600">
                    Subject Attendance Log
                  </h4>
                  <span className="text-[11px] font-mono text-zinc-500">
                    {filteredRows.length} record(s)
                  </span>
                </div>
                {filteredRows.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-2">
                    No subject attendance logs for this filter.
                  </p>
                ) : (
                  <div className="max-h-72 overflow-y-auto rounded-none border border-zinc-200">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-zinc-50 border-b border-zinc-200 text-[10px] font-mono uppercase text-zinc-500">
                        <tr>
                          <th className="px-3 py-2">Date</th>
                          <th className="px-3 py-2">Time</th>
                          <th className="px-3 py-2">Subject</th>
                          <th className="px-3 py-2">Status</th>
                          <th className="px-3 py-2">Note</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {[...filteredRows]
                          .sort((a, b) =>
                            (b.session?.date || "").localeCompare(a.session?.date || "")
                          )
                          .map((r) => {
                            const bucket = classifyStatus(r.status);
                            const badgeClass =
                              bucket === "present"
                                ? "border-emerald-200 bg-[var(--hinthar-green-light)] text-[var(--hinthar-green)]"
                                : bucket === "leave"
                                  ? "border-amber-200 bg-amber-50 text-amber-700"
                                  : "border-rose-200 bg-rose-50 text-rose-700";
                            const label =
                              bucket === "present"
                                ? r.status === "LATE"
                                  ? "Late"
                                  : "Present"
                                : bucket === "leave"
                                  ? "On Leave"
                                  : "Absent";
                            const start = r.session?.schedule?.startTime;
                            const end = r.session?.schedule?.endTime;
                            return (
                              <tr key={r.id} className="hover:bg-zinc-50/80">
                                <td className="px-3 py-2 font-mono text-zinc-700">
                                  {r.session?.date || "-"}
                                </td>
                                <td className="px-3 py-2 font-mono text-zinc-500">
                                  {start && end ? `${start}–${end}` : "-"}
                                </td>
                                <td className="px-3 py-2 font-medium text-zinc-900">
                                  {resolveRowSubject(r)}
                                </td>
                                <td className="px-3 py-2">
                                  <span
                                    className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-mono font-medium ${badgeClass}`}
                                  >
                                    {label}
                                  </span>
                                </td>
                                <td className="px-3 py-2 text-zinc-500">{r.note || "-"}</td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6">
              <StudentYearlyReportPanel
                studentId={student.id}
                studentName={student.name}
                defaultAcademicYearId={student.academicYearId}
                enrollments={student.enrollments}
                studentEnrollments={student.studentEnrollments}
              />
            </div>

            <div className="mt-6">
              <StudentNoticePanel
                studentId={student.id}
                studentName={student.name}
                parentName={student.parent?.name}
              />
            </div>

            <div className="mt-6">
              <StudentImportHistoryPanel studentId={student.id} />
            </div>
          </>
        )}
      </div>

      <ConfirmModal
        open={freezeModalOpen && Boolean(student)}
        title={isFrozen ? "Unfreeze Student Account" : "Freeze Student Account"}
        description={
          student
            ? isFrozen
              ? `Restore active status for ${student.name} (${student.uniqueCode})? They will be allowed to scan QR at the gate and appear in active rolls again.`
              : `Freeze ${student.name} (${student.uniqueCode})? Their profile, enrollment, and attendance history will stay safely saved, while gate QR check-in is blocked.`
            : ""
        }
        confirmLabel={isFrozen ? "Unfreeze" : "Freeze"}
        loading={freezeBusy}
        onCancel={() => setFreezeModalOpen(false)}
        onConfirm={handleToggleFreeze}
      />
    </AdminShell>
  );
}
