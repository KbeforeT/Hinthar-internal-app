"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CoverCard, type CoverPresetId } from "@/components/CoverCard";
import { useAttendanceStore } from "@/components/AttendanceStoreProvider";
import { cachedFetchJson, invalidateClientCache } from "@/lib/client-cache";

type TeacherOverviewCard = {
  id: string;
  teacherCode: string;
  fullName: string;
  specialty?: string | null;
  hourlyRate: number | null;
  cohorts: string[];
  subjects: string[];
  weeklySlotCount: number;
  weeklyMinutes: number;
  weeklyHoursLabel: string;
};

type CohortOption = {
  id: string;
  title: string;
};

type TeacherBasic = {
  id: string;
  teacherCode?: string;
  fullName: string;
  specialty?: string | null;
  hourlyRate?: number | null;
};

type SubjectBasic = {
  id: string;
  courseCode: string;
  title: string;
};

type SessionRow = {
  id: string;
  scheduleId: string;
  classId: string;
  cohortTitles?: string[];
  cohortLabel?: string;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  durationLabel: string;
  status: string;
  subjectTitle: string;
  courseId?: string | null;
  room: string;
  campus?: string;
  role: "REGULAR" | "COVER" | "SUBSTITUTED_OUT";
  teacher?: { id: string; fullName: string } | null;
  actualTeacher?: { id: string; fullName: string } | null;
  coveringForTeacher?: { id: string; fullName: string } | null;
  coveredByTeacher?: { id: string; fullName: string } | null;
  attendanceStatus: "PRESENT" | "LEAVE" | "ABSENT" | null;
  studentAttendanceCount: number;
  isExtraSession: boolean;
};

type CohortDateSlot = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  durationLabel: string;
  subjectTitle: string;
  teacher?: { id: string; fullName: string } | null;
  actualTeacher?: { id: string; fullName: string } | null;
};

type SessionSummary = {
  totalSessionCount: number;
  presentCount: number;
  leaveCount?: number;
  absentCount: number;
  unmarkedCount: number;
  attendancePercentage: number | null;
  taughtMinutes: number;
  exactHours: number;
  exactHoursLabel: string;
  scheduledMinutes: number;
  scheduledHoursLabel: string;
  totalPay: number | null;
};

type MonthOpt = { value: string; label: string };

type LevelReportRow = {
  levelId: string | null;
  levelTitle: string;
  sessions: number;
  minutes: number;
  hours: number;
  exactHoursLabel: string;
  hourlyRate: number | null;
  totalPay: number | null;
};

type TotalReport = {
  teacherId: string;
  name: string;
  hourlyRate: number | null;
  sessions: number;
  presentCount: number;
  leaveCount: number;
  absentCount: number;
  minutes: number;
  scheduledMinutes: number;
  hours: number;
  exactHoursLabel: string;
  scheduledHoursLabel: string;
  teachingHourRate: number | null;
  attendanceRate: number | null;
  totalPay: number | null;
  byLevel?: LevelReportRow[];
};

type CampusFinanceRow = {
  campus: string;
  sessions: number;
  minutes: number;
  hours: number;
  exactHoursLabel: string;
  teacherCost: number;
};

const DEFAULT_CAMPUS_OPTIONS = ["Shwe Padauk", "Shwe Hinthar", "Ywama"];
const GAIN_STORAGE_KEY = "hinthar.campusGain.v1";

const PRESETS: CoverPresetId[] = [
  "sky-plaid",
  "cobalt-pixels",
  "amber-hex",
  "slate-circles",
  "ochre-triangles",
  "cool-facets",
];

const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatLocalDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function formatMonthStart(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

function formatMonthEnd(yyyyMm: string): string {
  const [yStr, mStr] = yyyyMm.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) return `${yyyyMm}-28`;
  const lastDay = new Date(y, m, 0).getDate();
  return `${yStr}-${mStr}-${String(lastDay).padStart(2, "0")}`;
}

function buildPayrollMonthOptions(): { value: string; label: string }[] {
  const opts: { value: string; label: string }[] = [];
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth() + 3, 1);
  for (let i = 0; i < 24; i++) {
    const d = new Date(base.getFullYear(), base.getMonth() - i, 1);
    const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    opts.push({ value: val, label: `${monthNames[d.getMonth()]} ${d.getFullYear()}` });
  }
  return opts;
}

function weekdayLabel(dateStr: string): string {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  return WEEKDAY_NAMES[dt.getUTCDay()] ?? "";
}

function addMinutesToTime(hhmm: string, mins: number): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const total = Math.min(23 * 60 + 59, h * 60 + m + mins);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function TeacherCohortWorkspace({
  initialScreen = "cohorts",
  hidePayrollButton = false,
  hideBackFromPayroll = false,
  refreshNonce = 0,
}: {
  initialScreen?: "cohorts" | "payroll";
  hidePayrollButton?: boolean;
  hideBackFromPayroll?: boolean;
  refreshNonce?: number;
}) {
  // Mounted client dates (Next.js 16 cacheComponents safe — never call new Date() in render or useState init)
  const [todayStr, setTodayStr] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");

  // 2-step flow: Screen 1 ("cohorts" = Teacher Cards) -> Screen 2 ("sessions" = Teacher Attendance & Edit Session) | "payroll"
  const [screen, setScreen] = useState<"cohorts" | "sessions" | "payroll">(initialScreen);

  // Screen 1: Teacher Cards (with Teacher Name & editable Teacher Photo)
  const [teacherCards, setTeacherCards] = useState<TeacherOverviewCard[]>([]);
  const [loadingCards, setLoadingCards] = useState(true);
  const [cardsError, setCardsError] = useState("");
  const [needsLogin, setNeedsLogin] = useState(false);
  const [search, setSearch] = useState("");
  const [cohortFilter, setCohortFilter] = useState("");

  // Catalog lists for Edit/Cover modals
  const [allCohorts, setAllCohorts] = useState<CohortOption[]>([]);
  const [allTeachers, setAllTeachers] = useState<TeacherBasic[]>([]);
  const [allCourses, setAllCourses] = useState<SubjectBasic[]>([]);

  // Screen 2: Selected Teacher's Sessions & Attendance
  const [selectedTeacher, setSelectedTeacher] = useState<TeacherOverviewCard | null>(null);
  const [sessionClassFilter, setSessionClassFilter] = useState("");
  const [expandedClasses, setExpandedClasses] = useState<Record<string, boolean>>({});
  const [viewMode, setViewMode] = useState<"month" | "all">("month");
  const [availableMonths, setAvailableMonths] = useState<MonthOpt[]>([]);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [assignedCohorts, setAssignedCohorts] = useState<CohortOption[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const {
    pendingTeacherMarks,
    syncError: attendanceSyncError,
    stageTeacherMark,
    flushAttendance,
  } = useAttendanceStore();

  const [savingSessionId, setSavingSessionId] = useState<string | null>(null);
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [exportingTeacherId, setExportingTeacherId] = useState<string | null>(null);
  const [payrollPrintReport, setPayrollPrintReport] = useState<{
    teacherName: string;
    periodLabel: string;
    hourlyRate: number | null;
    classTables: {
      className: string;
      rows: SessionRow[];
      presentCount: number;
      taughtMinutes: number;
      exactHours: number;
      exactHoursLabel: string;
      subtotalPay: number | null;
    }[];
    totalHoursLabel: string;
    totalHours: number;
    totalPay: number | null;
  } | null>(null);
  const [msg, setMsg] = useState("");

  // Teacher hourly rate draft
  const [rateInput, setRateInput] = useState("");
  const [savingRate, setSavingRate] = useState(false);

  // Edit Session mode + modal
  const [editMode, setEditMode] = useState(false);
  const [modalMode, setModalMode] = useState<"closed" | "add" | "edit">("closed");
  const [addTab, setAddTab] = useState<"takeover" | "extra">("takeover");

  // Cover / Take Over cohort slot on a date
  const [coverClassId, setCoverClassId] = useState("");
  const [coverDate, setCoverDate] = useState("");
  const [cohortDateSlots, setCohortDateSlots] = useState<CohortDateSlot[]>([]);
  const [loadingDateSlots, setLoadingDateSlots] = useState(false);

  // Add extra / cover session fields
  const [extraClassId, setExtraClassId] = useState("");
  const [extraDate, setExtraDate] = useState("");
  const [extraSubject, setExtraSubject] = useState("");
  const [extraStart, setExtraStart] = useState("13:00");
  const [extraEnd, setExtraEnd] = useState("14:30");
  const [extraCoveringFor, setExtraCoveringFor] = useState("");
  const [extraRoom, setExtraRoom] = useState("Shwe Padauk");

  // Edit existing session fields
  const [editingSession, setEditingSession] = useState<SessionRow | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editStart, setEditStart] = useState("");
  const [editEnd, setEditEnd] = useState("");
  const [editActualTeacherId, setEditActualTeacherId] = useState("");
  const [editRoom, setEditRoom] = useState("Shwe Padauk");
  const [modalBusy, setModalBusy] = useState(false);
  const [modalError, setModalError] = useState("");

  // Optional School-Wide Payroll / Finance Report screen
  const [campusOptions, setCampusOptions] = useState<string[]>(DEFAULT_CAMPUS_OPTIONS);
  const [payrollMonth, setPayrollMonth] = useState("");
  const [repFrom, setRepFrom] = useState("");
  const [repTo, setRepTo] = useState("");
  const [repTeacherId, setRepTeacherId] = useState("");
  const [repCampus, setRepCampus] = useState("");
  const [repTotals, setRepTotals] = useState<TotalReport[]>([]);
  const [campusBreakdown, setCampusBreakdown] = useState<CampusFinanceRow[]>([]);
  const [campusGains, setCampusGains] = useState<Record<string, string>>({});
  const [repRateDrafts, setRepRateDrafts] = useState<Record<string, string>>({});
  const [repLevelRateDrafts, setRepLevelRateDrafts] = useState<Record<string, string>>({});
  const [loadingPayroll, setLoadingPayroll] = useState(initialScreen === "payroll");

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const now = new Date();
      const t = formatLocalDate(now);
      const ym = t.slice(0, 7);
      setTodayStr(t);
      setSelectedMonth(ym);
      setCoverDate(t);
      setExtraDate(t);
      setPayrollMonth(ym);
      setRepFrom(formatMonthStart(now));
      setRepTo(formatMonthEnd(ym));
      try {
        const rawGains = window.localStorage.getItem(GAIN_STORAGE_KEY);
        if (rawGains) {
          const parsed = JSON.parse(rawGains) as Record<string, string>;
          if (parsed && typeof parsed === "object") setCampusGains(parsed);
        }
      } catch {
        // Ignore storage read errors
      }
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    let active = true;
    void fetch("/api/campuses", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((rows) => {
        if (!active || !Array.isArray(rows) || rows.length === 0) return;
        const names = rows
          .map((c: { name?: string }) => String(c?.name || "").trim())
          .filter(Boolean);
        if (names.length > 0) setCampusOptions(names);
      })
      .catch(() => {
        // Keep default fallback campus options
      });
    return () => {
      active = false;
    };
  }, []);

  function updateCampusGain(campus: string, val: string) {
    setCampusGains((prev) => {
      const next = { ...prev, [campus]: val };
      try {
        window.localStorage.setItem(GAIN_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }

  // Load Screen 1: All Teachers Overview Cards (cached to avoid slow re-fetches on tab switch)
  useEffect(() => {
    let active = true;
    const force = refreshNonce > 0;
    if (force) invalidateClientCache("/api/academics/teachers/overview");
    void cachedFetchJson<{ teachers?: TeacherOverviewCard[]; message?: string | string[] }>(
      "/api/academics/teachers/overview",
      { ttlMs: 120_000, force }
    )
      .then(({ ok, status, data: d }) => {
        if (!active) return;
        if (status === 401) {
          setNeedsLogin(true);
          setCardsError("Your admin session is missing or expired. Please sign in again.");
          setTeacherCards([]);
          setLoadingCards(false);
          return;
        }
        if (!ok) {
          setNeedsLogin(false);
          setCardsError(
            Array.isArray(d?.message)
              ? d.message.join(", ")
              : d?.message || `Failed to load teachers (HTTP ${status}).`,
          );
          setLoadingCards(false);
          return;
        }
        setNeedsLogin(false);
        setCardsError("");
        setTeacherCards(Array.isArray(d?.teachers) ? d.teachers : []);
        setLoadingCards(false);
      })
      .catch(() => {
        if (active) {
          setCardsError("Cannot reach backend API.");
          setLoadingCards(false);
        }
      });
    return () => {
      active = false;
    };
  }, [refreshNonce]);

  // Reference lists for modals & filters (cached)
  useEffect(() => {
    const force = refreshNonce > 0;
    void cachedFetchJson<{ cohorts?: { id: string; title: string }[] }>("/api/academics/cohorts", { ttlMs: 120_000, force })
      .then(({ ok, data: d }) => {
        if (!ok) return;
        const list = Array.isArray(d?.cohorts) ? d.cohorts : [];
        setAllCohorts(list.map((c) => ({ id: c.id, title: c.title })));
      })
      .catch(() => undefined);
    void cachedFetchJson<{ teachers?: TeacherBasic[] }>("/api/teachers", { ttlMs: 120_000, force })
      .then(({ ok, data: d }) => {
        if (ok) setAllTeachers(Array.isArray(d?.teachers) ? d.teachers : []);
      })
      .catch(() => undefined);
    void cachedFetchJson<{ courses?: SubjectBasic[] }>("/api/courses", { ttlMs: 120_000, force })
      .then(({ ok, data: d }) => {
        if (ok) setAllCourses(Array.isArray(d?.courses) ? d.courses : []);
      })
      .catch(() => undefined);
  }, [refreshNonce]);

  const cohortNames = useMemo(() => {
    const s = new Set<string>();
    teacherCards.forEach((t) => t.cohorts.forEach((c) => s.add(c)));
    return [...s].sort();
  }, [teacherCards]);

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return teacherCards.filter((t) => {
      if (cohortFilter && !t.cohorts.includes(cohortFilter)) return false;
      if (!q) return true;
      return [t.fullName, t.teacherCode, t.specialty ?? "", ...t.cohorts, ...t.subjects]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [teacherCards, search, cohortFilter]);

  // Load Screen 2: Sessions for selected teacher across their cohorts
  const loadTeacherSessions = useCallback(
    async (
      tId: string,
      mode: "month" | "all",
      monthVal: string,
      untilVal: string,
      _classIdVal: string,
    ) => {
      void _classIdVal;
      if (!untilVal || (mode === "month" && !monthVal)) return;
      setLoadingSessions(true);
      try {
        const qs = new URLSearchParams({
          mode,
          month: monthVal,
          until: untilVal,
        });
        const res = await fetch(
          `/api/academics/teachers/${encodeURIComponent(tId)}/sessions-list?${qs}`,
          { cache: "no-store" },
        );
        const d = await res.json().catch(() => ({}));
        setSessions(Array.isArray(d?.sessions) ? d.sessions : []);
        setSummary(d?.summary ?? null);
        setAvailableMonths(Array.isArray(d?.availableMonths) ? d.availableMonths : []);
        setAssignedCohorts(Array.isArray(d?.assignedCohorts) ? d.assignedCohorts : []);
        if (d?.teacher) {
          setRateInput(d.teacher.hourlyRate != null ? String(d.teacher.hourlyRate) : "");
        }
      } catch {
        setSessions([]);
      } finally {
        setLoadingSessions(false);
      }
    },
    [],
  );

  function openTeacher(t: TeacherOverviewCard) {
    setSelectedTeacher(t);
    setRateInput(t.hourlyRate != null ? String(t.hourlyRate) : "");
    setSessionClassFilter("");
    setExtraSubject(t.subjects[0] ?? "");
    setViewMode("month");
    setEditMode(false);
    setMsg("");
    setScreen("sessions");
    void loadTeacherSessions(t.id, "month", selectedMonth, todayStr, "");
  }

  // Overlay browser-staged attendance marks onto fetched sessions (instant UI, no refresh)
  const effectiveSessions = useMemo(() => {
    return sessions.map((row) => {
      const staged = pendingTeacherMarks[row.id];
      if (!staged) return row;
      return { ...row, attendanceStatus: staged.status };
    });
  }, [sessions, pendingTeacherMarks]);

  const cohortFilterOptions = useMemo(() => {
    const set = new Set<string>();
    for (const row of effectiveSessions) {
      const label = (row.cohortLabel || "").trim();
      if (label) {
        label.split("+").forEach((part) => {
          const p = part.trim();
          if (p) set.add(p);
        });
      }
    }
    return [...set].sort();
  }, [effectiveSessions]);

  const displayedSessions = useMemo(() => {
    if (!sessionClassFilter) return effectiveSessions;
    return effectiveSessions.filter((row) => {
      const parts = (row.cohortLabel || "")
        .split("+")
        .map((p) => p.trim());
      return parts.includes(sessionClassFilter);
    });
  }, [effectiveSessions, sessionClassFilter]);

  function buildPerClassTables(rowsList: SessionRow[], rate: number | null) {
    const groups = new Map<string, SessionRow[]>();
    for (const row of rowsList) {
      const key = (row.cohortLabel || "").trim() || "Unassigned Class";
      const arr = groups.get(key) || [];
      arr.push(row);
      groups.set(key, arr);
    }
    return Array.from(groups.entries()).map(([className, rows]) => {
      let presentCount = 0;
      let taughtMinutes = 0;
      for (const r of rows) {
        if (r.role === "SUBSTITUTED_OUT" || r.status === "CANCELLED") continue;
        if (r.attendanceStatus === "PRESENT") {
          presentCount += 1;
          taughtMinutes += r.durationMinutes || 0;
        }
      }
      const exactHours = Math.round((taughtMinutes / 60) * 100) / 100;
      const h = Math.floor(taughtMinutes / 60);
      const m = taughtMinutes % 60;
      const exactHoursLabel = h > 0 ? (m > 0 ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
      const subtotalPay = rate != null ? Math.round(exactHours * rate) : null;
      return {
        className,
        rows,
        presentCount,
        taughtMinutes,
        exactHours,
        exactHoursLabel,
        subtotalPay,
      };
    });
  }

  const classTables = useMemo(
    () => buildPerClassTables(displayedSessions, selectedTeacher?.hourlyRate ?? null),
    [displayedSessions, selectedTeacher],
  );

  const teacherPendingCount = useMemo(() => {
    if (!selectedTeacher) return Object.keys(pendingTeacherMarks).length;
    return Object.values(pendingTeacherMarks).filter((m) => m.teacherId === selectedTeacher.id).length;
  }, [pendingTeacherMarks, selectedTeacher]);

  const effectiveSummary = useMemo(() => {
    if (!summary) return null;
    if (Object.keys(pendingTeacherMarks).length === 0) return summary;
    let totalSessionCount = 0;
    let presentCount = 0;
    let leaveCount = 0;
    let absentCount = 0;
    let unmarkedCount = 0;
    let taughtMinutes = 0;
    for (const row of effectiveSessions) {
      if (row.role === "SUBSTITUTED_OUT" || row.status === "CANCELLED") continue;
      totalSessionCount += 1;
      if (row.attendanceStatus === "PRESENT") {
        presentCount += 1;
        taughtMinutes += row.durationMinutes || 0;
      } else if (row.attendanceStatus === "LEAVE") {
        leaveCount += 1;
      } else if (row.attendanceStatus === "ABSENT") {
        absentCount += 1;
      } else {
        unmarkedCount += 1;
      }
    }
    const marked = presentCount + leaveCount + absentCount;
    const attendancePercentage = marked > 0 ? Math.round((presentCount / marked) * 1000) / 10 : null;
    const exactHours = Math.round((taughtMinutes / 60) * 100) / 100;
    const h = Math.floor(taughtMinutes / 60);
    const m = taughtMinutes % 60;
    const exactHoursLabel = h > 0 ? (m > 0 ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
    const rate = selectedTeacher?.hourlyRate ?? null;
    const totalPay = rate != null ? Math.round(exactHours * rate) : null;
    return {
      ...summary,
      totalSessionCount,
      presentCount,
      leaveCount,
      absentCount,
      unmarkedCount,
      attendancePercentage,
      taughtMinutes,
      exactHours,
      exactHoursLabel,
      totalPay,
    };
  }, [summary, pendingTeacherMarks, effectiveSessions, selectedTeacher]);

  // Mark Present / On Leave / Absent pill click: store in browser engine first
  function markAttendance(row: SessionRow, nextStatus: "PRESENT" | "LEAVE" | "ABSENT") {
    if (!selectedTeacher) return;
    if (row.role === "SUBSTITUTED_OUT" || row.status === "CANCELLED") return;
    setMsg("");
    stageTeacherMark(row.id, selectedTeacher.id, nextStatus);
  }

  async function savePendingAttendance() {
    if (!selectedTeacher || savingAttendance) return;
    setSavingAttendance(true);
    setMsg("");
    try {
      const res = await flushAttendance("teacher");
      if (!res.ok) {
        setMsg(res.message || "Could not save attendance.");
        return;
      }
      await loadTeacherSessions(
        selectedTeacher.id,
        viewMode,
        selectedMonth,
        todayStr,
        sessionClassFilter,
      );
      setMsg("Attendance saved and payroll recalculated.");
    } finally {
      setSavingAttendance(false);
    }
  }

  async function exportTeacherPayroll(t: TotalReport, format: "pdf" | "word") {
    if (exportingTeacherId) return;
    setExportingTeacherId(t.teacherId);
    try {
      const qs = new URLSearchParams({ mode: "all" });
      if (repTo) qs.set("until", repTo);
      const res = await fetch(
        `/api/academics/teachers/${encodeURIComponent(t.teacherId)}/sessions-list?${qs.toString()}`,
        { cache: "no-store" },
      );
      const data = await res.json().catch(() => ({}));
      const rawRows: SessionRow[] = Array.isArray(data?.sessions) ? data.sessions : [];
      const filtered = rawRows.filter((r) => {
        if (repFrom && r.date < repFrom) return false;
        if (repTo && r.date > repTo) return false;
        if (repCampus && (r.campus || "Shwe Padauk") !== repCampus) return false;
        return true;
      });
      const rate = t.hourlyRate ?? null;
      const tables = buildPerClassTables(filtered, rate);
      const totalMins = tables.reduce((acc, grp) => acc + grp.taughtMinutes, 0);
      const totalHours = Math.round((totalMins / 60) * 100) / 100;
      const th = Math.floor(totalMins / 60);
      const tm = totalMins % 60;
      const totalHoursLabel = th > 0 ? (tm > 0 ? `${th}h ${tm}m` : `${th}h`) : `${tm}m`;
      const totalPay = rate != null ? Math.round(totalHours * rate) : null;
      const periodLabel = `${repFrom || "Start"} to ${repTo || "Today"}${repCampus ? ` · ${repCampus}` : ""}`;

      if (format === "pdf") {
        setPayrollPrintReport({
          teacherName: t.name,
          periodLabel,
          hourlyRate: rate,
          classTables: tables,
          totalHoursLabel,
          totalHours,
          totalPay,
        });
        setTimeout(() => {
          window.print();
        }, 120);
        return;
      }

      const esc = (v: string) =>
        v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const rateStr = rate != null ? `${rate.toLocaleString()} MMK/hr` : "Not set";
      const totalHoursStr = `${totalHoursLabel} (${totalHours}h)`;
      const totalPayStr = totalPay != null ? `${totalPay.toLocaleString()} MMK` : "—";

      const tablesHtml = tables
        .map((grp) => {
          const subPayStr = grp.subtotalPay != null ? `${grp.subtotalPay.toLocaleString()} MMK` : "—";
          const bodyRows = grp.rows
            .map((r) => {
              const hrs =
                r.attendanceStatus === "PRESENT" &&
                r.role !== "SUBSTITUTED_OUT" &&
                r.status !== "CANCELLED"
                  ? `${Math.round(((r.durationMinutes || 0) / 60) * 100) / 100}h`
                  : "0h";
              const statusText =
                r.status === "CANCELLED"
                  ? "Cancelled"
                  : r.role === "SUBSTITUTED_OUT"
                    ? "Substituted"
                    : r.attendanceStatus === "PRESENT"
                      ? "Present"
                      : r.attendanceStatus === "LEAVE"
                        ? "On Leave"
                        : r.attendanceStatus === "ABSENT"
                          ? "Absent"
                          : "Unmarked";
              return `<tr>
                <td>${esc(r.date)} (${esc(weekdayLabel(r.date))})</td>
                <td>${esc(r.subjectTitle)}</td>
                <td>${esc(r.campus || "Shwe Padauk")}</td>
                <td>${esc(statusText)}</td>
                <td>${esc(r.startTime)}–${esc(r.endTime)} (${esc(r.durationLabel)})</td>
                <td style="text-align:right;">${hrs}</td>
              </tr>`;
            })
            .join("");
          return `
            <h3 style="margin:18px 0 6px;font-size:14px;">Class: ${esc(grp.className)}</h3>
            <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;font-size:12px;">
              <thead>
                <tr style="background:#f4f4f5;">
                  <th align="left">Date</th>
                  <th align="left">Subject</th>
                  <th align="left">Campus</th>
                  <th align="left">Status</th>
                  <th align="left">Assigned Time</th>
                  <th align="right">Paid Hours</th>
                </tr>
              </thead>
              <tbody>${bodyRows}</tbody>
              <tfoot>
                <tr style="background:#fafafa;font-weight:bold;">
                  <td colspan="4">Subtotal (${esc(grp.className)}): ${grp.presentCount} present session(s)</td>
                  <td align="right">${grp.exactHoursLabel} (${grp.exactHours}h)</td>
                  <td align="right">${subPayStr}</td>
                </tr>
              </tfoot>
            </table>`;
        })
        .join("");

      const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>${esc(t.name)} Payroll</title></head>
<body style="font-family:Arial,sans-serif;color:#18181b;padding:24px;">
  <h2 style="margin:0 0 4px;">Hinthar Education — Teacher Attendance &amp; Payroll Report</h2>
  <p style="margin:0 0 14px;color:#52525b;font-size:13px;">
    <strong>Teacher:</strong> ${esc(t.name)} &nbsp;|&nbsp;
    <strong>Period:</strong> ${esc(periodLabel)} &nbsp;|&nbsp;
    <strong>Hourly Rate:</strong> ${rateStr}
  </p>
  ${tablesHtml}
  <div style="margin-top:20px;padding:12px;border:1px solid #d4d4d8;background:#fafafa;font-size:13px;">
    <strong>Grand Total (All Classes):</strong> ${totalHoursStr} &nbsp;|&nbsp; <strong>Total Pay:</strong> ${totalPayStr}
  </div>
</body>
</html>`;

      const blob = new Blob(["\ufeff", html], { type: "application/msword" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const safeName = t.name.replace(/[^a-zA-Z0-9_-]+/g, "_");
      a.href = url;
      a.download = `${safeName}-${repFrom || "report"}-to-${repTo || "now"}-payroll.doc`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExportingTeacherId(null);
    }
  }

  async function saveTeacherRate() {
    if (!selectedTeacher) return;
    setSavingRate(true);
    setMsg("");
    try {
      const raw = rateInput.trim();
      const hourlyRate = raw === "" ? null : Number(raw);
      const res = await fetch(
        `/api/academics/teachers/${encodeURIComponent(selectedTeacher.id)}/hourly-rate`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ hourlyRate }),
        },
      );
      if (!res.ok) throw new Error("Failed to update hourly rate.");
      setMsg("Hourly rate updated.");
      await loadTeacherSessions(
        selectedTeacher.id,
        viewMode,
        selectedMonth,
        todayStr,
        sessionClassFilter,
      );
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Rate update failed.");
    } finally {
      setSavingRate(false);
    }
  }

  const fetchCohortSlotsForDate = useCallback(async (cohortId: string, d: string) => {
    if (!cohortId || !d) return;
    setLoadingDateSlots(true);
    try {
      const res = await fetch(
        `/api/academics/cohorts/${encodeURIComponent(cohortId)}/sessions-by-date?date=${encodeURIComponent(d)}`,
        { cache: "no-store" },
      );
      const data = await res.json().catch(() => []);
      setCohortDateSlots(Array.isArray(data) ? data : []);
    } catch {
      setCohortDateSlots([]);
    } finally {
      setLoadingDateSlots(false);
    }
  }, []);

  function openAddCoverModal() {
    setEditMode(true);
    setModalError("");
    setAddTab("takeover");
    setModalMode("add");
    const defaultClassId =
      sessionClassFilter || assignedCohorts[0]?.id || allCohorts[0]?.id || "";
    const d = coverDate || todayStr;
    setCoverClassId(defaultClassId);
    setExtraClassId(defaultClassId);
    setCoverDate(d);
    setExtraDate(d);
    setExtraCoveringFor("");
    if (defaultClassId) {
      void fetchCohortSlotsForDate(defaultClassId, d);
    }
  }

  function openEditRowModal(row: SessionRow) {
    setEditingSession(row);
    setEditDate(row.date);
    setEditStart(row.startTime);
    setEditEnd(row.endTime);
    setEditActualTeacherId(row.actualTeacher?.id ?? row.teacher?.id ?? "");
    setEditRoom(row.campus || "Shwe Padauk");
    setModalError("");
    setModalMode("edit");
  }

  async function takeOverExistingSlot(slot: CohortDateSlot) {
    if (!selectedTeacher) return;
    setModalBusy(true);
    setModalError("");
    try {
      const res = await fetch(`/api/academics/sessions/${encodeURIComponent(slot.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actualTeacherId: selectedTeacher.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          Array.isArray(data.message) ? data.message.join(", ") : data.message || "Update failed",
        );
      }
      setModalMode("closed");
      setMsg(`Assigned ${selectedTeacher.fullName} to cover ${slot.subjectTitle} (${slot.date}).`);
      await loadTeacherSessions(
        selectedTeacher.id,
        viewMode,
        selectedMonth,
        todayStr,
        sessionClassFilter,
      );
    } catch (e) {
      setModalError(e instanceof Error ? e.message : "Could not assign cover.");
    } finally {
      setModalBusy(false);
    }
  }

  async function submitExtraSession(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTeacher || !extraClassId) {
      setModalError("Please select a class.");
      return;
    }
    setModalBusy(true);
    setModalError("");
    try {
      const res = await fetch(
        `/api/academics/teachers/${encodeURIComponent(selectedTeacher.id)}/cover-session`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            classId: extraClassId,
            date: extraDate,
            startTime: extraStart,
            endTime: extraEnd,
            subject: extraSubject || undefined,
            coveringForTeacherId: extraCoveringFor || undefined,
            room: extraRoom || undefined,
          }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          Array.isArray(data.message) ? data.message.join(", ") : data.message || "Create failed",
        );
      }
      setModalMode("closed");
      setMsg("Session added.");
      await loadTeacherSessions(
        selectedTeacher.id,
        viewMode,
        selectedMonth,
        todayStr,
        sessionClassFilter,
      );
    } catch (e) {
      setModalError(e instanceof Error ? e.message : "Failed to create session.");
    } finally {
      setModalBusy(false);
    }
  }

  async function submitEditSession(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSession || !selectedTeacher) return;
    setModalBusy(true);
    setModalError("");
    try {
      const originalTid = editingSession.teacher?.id ?? "";
      const nextActual =
        editActualTeacherId && editActualTeacherId !== originalTid ? editActualTeacherId : null;
      const res = await fetch(
        `/api/academics/sessions/${encodeURIComponent(editingSession.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            date: editDate,
            startTime: editStart,
            endTime: editEnd,
            actualTeacherId: nextActual,
            room: editRoom || undefined,
          }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          Array.isArray(data.message) ? data.message.join(", ") : data.message || "Update failed",
        );
      }
      setModalMode("closed");
      setEditingSession(null);
      setMsg("Session updated.");
      await loadTeacherSessions(
        selectedTeacher.id,
        viewMode,
        selectedMonth,
        todayStr,
        sessionClassFilter,
      );
    } catch (e) {
      setModalError(e instanceof Error ? e.message : "Could not update session.");
    } finally {
      setModalBusy(false);
    }
  }

  async function removeOrCancelSession(row: SessionRow) {
    if (!selectedTeacher) return;
    setSavingSessionId(row.id);
    setMsg("");
    try {
      const res = await fetch(`/api/academics/sessions/${encodeURIComponent(row.id)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          Array.isArray(data.message) ? data.message.join(", ") : data.message || "Delete failed",
        );
      }
      setMsg(
        data?.cancelled ? "Session cancelled (student attendance preserved)." : "Session removed.",
      );
      setModalMode("closed");
      await loadTeacherSessions(
        selectedTeacher.id,
        viewMode,
        selectedMonth,
        todayStr,
        sessionClassFilter,
      );
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed to remove session.");
    } finally {
      setSavingSessionId(null);
    }
  }

  // School-wide payroll & campus finance report loader
  useEffect(() => {
    if (screen !== "payroll" || !repFrom || !repTo) return;
    let active = true;
    const qs = new URLSearchParams({
      from: repFrom,
      to: repTo,
      ...(repTeacherId ? { teacherId: repTeacherId } : {}),
      ...(repCampus ? { campus: repCampus } : {}),
    });
    void fetch(`/api/academics/reports/teacher-hours?${qs}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        const nextTotals: TotalReport[] = Array.isArray(d?.totals) ? d.totals : [];
        setRepTotals(nextTotals);
        setCampusBreakdown(Array.isArray(d?.campusBreakdown) ? d.campusBreakdown : []);
        const drafts: Record<string, string> = {};
        const levelDrafts: Record<string, string> = {};
        nextTotals.forEach((t) => {
          drafts[t.teacherId] = t.hourlyRate != null ? String(t.hourlyRate) : "";
          (t.byLevel ?? []).forEach((lvl) => {
            if (lvl.levelId) {
              levelDrafts[`${t.teacherId}:${lvl.levelId}`] =
                lvl.hourlyRate != null ? String(lvl.hourlyRate) : "";
            }
          });
        });
        setRepRateDrafts(drafts);
        setRepLevelRateDrafts(levelDrafts);
        setLoadingPayroll(false);
      })
      .catch(() => {
        if (active) setLoadingPayroll(false);
      });
    return () => {
      active = false;
    };
  }, [screen, repFrom, repTo, repTeacherId, repCampus]);

  async function refreshPayrollReport() {
    const qs = new URLSearchParams({
      from: repFrom,
      to: repTo,
      ...(repTeacherId ? { teacherId: repTeacherId } : {}),
      ...(repCampus ? { campus: repCampus } : {}),
    });
    const res = await fetch(`/api/academics/reports/teacher-hours?${qs}`, { cache: "no-store" });
    const d = await res.json().catch(() => ({}));
    const nextTotals: TotalReport[] = Array.isArray(d?.totals) ? d.totals : [];
    setRepTotals(nextTotals);
    setCampusBreakdown(Array.isArray(d?.campusBreakdown) ? d.campusBreakdown : []);
    const levelDrafts: Record<string, string> = {};
    nextTotals.forEach((t) => {
      (t.byLevel ?? []).forEach((lvl) => {
        if (lvl.levelId) {
          levelDrafts[`${t.teacherId}:${lvl.levelId}`] =
            lvl.hourlyRate != null ? String(lvl.hourlyRate) : "";
        }
      });
    });
    setRepLevelRateDrafts(levelDrafts);
  }

  async function savePayrollRate(tId: string) {
    const raw = (repRateDrafts[tId] ?? "").trim();
    const hourlyRate = raw === "" ? null : Number(raw);
    await fetch(`/api/academics/teachers/${encodeURIComponent(tId)}/hourly-rate`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hourlyRate }),
    });
    await refreshPayrollReport();
  }

  async function savePayrollLevelRate(tId: string, levelId: string) {
    const key = `${tId}:${levelId}`;
    const raw = (repLevelRateDrafts[key] ?? "").trim();
    const hourlyRate = raw === "" ? null : Number(raw);
    await fetch(`/api/teachers/${encodeURIComponent(tId)}/level-rates`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rates: [{ levelId, hourlyRate }] }),
    });
    await refreshPayrollReport();
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* SCREEN 1: Teacher Cards (Teacher Name + Teacher Photo -> click directly to Attendance) */}
      {screen === "cohorts" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-3">
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search teacher, class, subject..."
                aria-label="Search teacher cards"
                className="h-9 w-64 rounded-none border border-zinc-300 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-zinc-900"
              />
              <select
                aria-label="Filter by class"
                value={cohortFilter}
                onChange={(e) => setCohortFilter(e.target.value)}
                className="h-9 rounded-none border border-zinc-300 bg-white px-2.5 text-xs font-medium text-zinc-800 outline-none focus:border-zinc-900"
              >
                <option value="">All Classes</option>
                {cohortNames.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {!hidePayrollButton && (
              <button
                type="button"
                onClick={() => {
                  setLoadingPayroll(true);
                  setScreen("payroll");
                }}
                className="rounded-none border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100"
              >
                All Teachers Hours &amp; Pay Report
              </button>
            )}
          </div>

          {loadingCards ? (
            <div className="rounded-none border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
              Loading teachers…
            </div>
          ) : cardsError ? (
            <div className="rounded-none border border-amber-200 bg-amber-50 p-6 text-center space-y-3">
              <p className="text-sm font-medium text-amber-900">{cardsError}</p>
              {needsLogin && (
                <a
                  href="/login"
                  className="inline-flex items-center rounded-none bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
                >
                  Sign In &rarr;
                </a>
              )}
            </div>
          ) : filteredCards.length === 0 ? (
            <div className="rounded-none border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
              No teachers match your search.
            </div>
          ) : (
            <div className="mx-auto grid max-w-3xl grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCards.map((t, idx) => {
                const cohortSummary =
                  t.cohorts.length > 0
                    ? `${t.cohorts.slice(0, 3).join(", ")}${t.cohorts.length > 3 ? ` +${t.cohorts.length - 3}` : ""}`
                    : "Unassigned";
                return (
                  <CoverCard
                    key={t.id}
                    cardKey={`teacher-card-${t.id}`}
                    title={t.fullName}
                    subtitle={t.specialty || t.subjects.slice(0, 2).join(", ") || t.teacherCode}
                    footerText={`${cohortSummary}${t.weeklySlotCount ? ` · ${t.weeklySlotCount} slots` : ""}`}
                    defaultPreset={PRESETS[idx % PRESETS.length]}
                    onClick={() => openTeacher(t)}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SCREEN 2: Teacher Sessions, Edit/Substitute, Month / All Month & Summary */}
      {screen === "sessions" && selectedTeacher && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={async () => {
                  if (teacherPendingCount > 0) await flushAttendance("teacher");
                  setScreen("cohorts");
                }}
                aria-label="Back to teachers"
                className="inline-flex h-9 w-9 items-center justify-center rounded-none border border-zinc-300 bg-white text-base font-medium text-zinc-800 hover:bg-zinc-100"
              >
                &larr;
              </button>
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                <span className="font-semibold text-zinc-900">{selectedTeacher.fullName}</span>
              </div>
            </div>
            {msg && <div className="text-xs font-medium text-emerald-700">{msg}</div>}
          </div>

          {/* Wireframe Top Control Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-none border border-zinc-200 bg-white p-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setEditMode((v) => !v)}
                className={`rounded-none border px-3 py-1.5 text-xs font-semibold transition ${
                  editMode
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : "border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-100"
                }`}
              >
                {editMode ? "Done Editing" : "Edit Session"}
              </button>
              <button
                type="button"
                onClick={openAddCoverModal}
                className="rounded-none border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100"
              >
                + Cover / Extra Session
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-none border border-zinc-200 bg-zinc-50 px-3 py-1.5">
              <span className="text-sm font-semibold text-zinc-900">
                {selectedTeacher.fullName}
              </span>
              <button
                type="button"
                onClick={() => void savePendingAttendance()}
                disabled={savingAttendance}
                className="rounded-none bg-[#248A3D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1f7634] disabled:opacity-50 transition"
              >
                {savingAttendance
                  ? "Saving…"
                  : teacherPendingCount > 0
                    ? `Save Attendance (${teacherPendingCount})`
                    : "Save Attendance"}
              </button>
            </div>

            <div className="flex items-center overflow-hidden rounded-none border border-zinc-300 bg-white border-t-[3px] border-t-[var(--hinthar-gold)]">
              <div className="flex items-center border-r border-zinc-300 px-2.5 py-1">
                <span className="mr-1.5 text-xs font-medium text-zinc-500">Month</span>
                <select
                  aria-label="Select Month"
                  value={selectedMonth}
                  onChange={(e) => {
                    const nextM = e.target.value;
                    setSelectedMonth(nextM);
                    setViewMode("month");
                    void loadTeacherSessions(
                      selectedTeacher.id,
                      "month",
                      nextM,
                      todayStr,
                      sessionClassFilter,
                    );
                  }}
                  className={`bg-transparent text-xs font-semibold outline-none ${
                    viewMode === "month" ? "text-zinc-900" : "text-zinc-500"
                  }`}
                >
                  {availableMonths.length === 0 ? (
                    <option value={selectedMonth}>{selectedMonth || "Current"}</option>
                  ) : (
                    availableMonths.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <button
                type="button"
                onClick={() => {
                  setViewMode("all");
                  void loadTeacherSessions(
                    selectedTeacher.id,
                    "all",
                    selectedMonth,
                    todayStr,
                    sessionClassFilter,
                  );
                }}
                className={`px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === "all"
                    ? "bg-zinc-900 text-white"
                    : "bg-white text-zinc-700 hover:bg-zinc-100"
                }`}
              >
                All Month
              </button>
            </div>
          </div>

          {viewMode === "all" && (
            <div className="flex items-center justify-between rounded-none border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900">
              <span>
                Showing <strong>all month sessions until today ({todayStr})</strong>.
              </span>
              <button
                type="button"
                onClick={() => {
                  setViewMode("month");
                  void loadTeacherSessions(
                    selectedTeacher.id,
                    "month",
                    selectedMonth,
                    todayStr,
                    sessionClassFilter,
                  );
                }}
                className="font-medium underline hover:text-sky-700"
              >
                Back to single month
              </button>
            </div>
          )}

          {attendanceSyncError && (
            <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-3 py-2 text-xs text-red-700 font-medium">
              {attendanceSyncError}
            </div>
          )}

          {/* One Table Per Class (with session proof & subtotal in MMK) */}
          {loadingSessions ? (
            <div className="rounded-none border border-zinc-200 bg-white px-4 py-10 text-center text-sm text-zinc-500">
              Loading sessions…
            </div>
          ) : classTables.length === 0 ? (
            <div className="rounded-none border border-zinc-200 bg-white px-4 py-10 text-center text-sm text-zinc-500">
              No sessions in this period
            </div>
          ) : (
            <div className="space-y-3">
              {classTables.map((grp) => {
                const isOpen = Boolean(expandedClasses[grp.className]);
                return (
                <div
                  key={grp.className}
                  className="overflow-hidden rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedClasses((prev) => ({
                        ...prev,
                        [grp.className]: !isOpen,
                      }))
                    }
                    className="w-full flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50 px-4 py-2.5 text-left hover:bg-zinc-100/80 transition"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-zinc-500">
                        {isOpen ? "▾" : "▸"}
                      </span>
                      <span className="text-sm font-bold text-zinc-900">Class: {grp.className}</span>
                      <span className="rounded bg-zinc-200/80 px-2 py-0.5 text-[11px] font-mono text-zinc-700">
                        {grp.rows.length} session(s)
                      </span>
                    </div>
                    <div className="text-xs font-mono font-semibold text-zinc-800">
                      {grp.presentCount} present &middot; {grp.exactHoursLabel} ({grp.exactHours}h)
                    </div>
                  </button>
                  {isOpen && (
                  <div className="max-h-[360px] overflow-y-auto">
                    <table className="w-full text-sm font-sans">
                      <thead className="sticky top-0 z-10 border-b border-zinc-200 bg-zinc-50/90 text-left text-xs font-semibold text-zinc-600">
                        <tr>
                          <th className="px-4 py-2.5">Date</th>
                          <th className="px-4 py-2.5">Subject</th>
                          <th className="px-4 py-2.5">Campus</th>
                          <th className="px-3 py-2.5 text-center">Status</th>
                          <th className="px-4 py-2.5 text-right">Assigned Time</th>
                          {editMode && <th className="w-36 px-3 py-2.5 text-right">Actions</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200">
                        {grp.rows.map((row) => {
                          const locked = row.role === "SUBSTITUTED_OUT" || row.status === "CANCELLED";
                          const isBusy = savingSessionId === row.id;
                          return (
                            <tr
                              key={row.id}
                              className={
                                row.status === "CANCELLED"
                                  ? "bg-zinc-50/70 text-zinc-400"
                                  : row.role === "SUBSTITUTED_OUT"
                                    ? "bg-zinc-50 text-zinc-500"
                                    : "hover:bg-zinc-50/60"
                              }
                            >
                              <td className="px-4 py-3 whitespace-nowrap text-sm text-zinc-900">
                                {row.date} ({weekdayLabel(row.date)})
                              </td>
                              <td className="px-4 py-3 text-sm text-zinc-800">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                  <span>{row.subjectTitle}</span>
                                  {row.role === "COVER" && (
                                    <span className="text-xs font-medium text-amber-700">
                                      (Cover{row.coveringForTeacher ? ` for ${row.coveringForTeacher.fullName}` : ""})
                                    </span>
                                  )}
                                  {row.role === "SUBSTITUTED_OUT" && (
                                    <span className="text-xs text-zinc-500">
                                      (Substituted by {row.coveredByTeacher?.fullName ?? "another teacher"})
                                    </span>
                                  )}
                                  {row.isExtraSession && row.role === "REGULAR" && (
                                    <span className="text-xs font-medium text-sky-700">(Extra)</span>
                                  )}
                                  {row.status === "CANCELLED" && (
                                    <span className="text-xs font-medium text-red-600">(Cancelled)</span>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-sm text-zinc-700">
                                {row.campus || "Shwe Padauk"}
                              </td>
                              <td className="px-3 py-3 text-center">
                                <div className="inline-flex rounded-full border border-black/[0.08] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-0.5 shadow-2xs">
                                  {(
                                    [
                                      {
                                        value: "PRESENT" as const,
                                        label: "Present",
                                        activeCls: "bg-[#34C759]/20 text-[#248A3D]",
                                      },
                                      {
                                        value: "LEAVE" as const,
                                        label: "On Leave",
                                        activeCls: "bg-[#FF9500]/20 text-[#B25000]",
                                      },
                                      {
                                        value: "ABSENT" as const,
                                        label: "Absent",
                                        activeCls: "bg-[var(--hinthar-red)]/15 text-[var(--hinthar-red)]",
                                      },
                                    ]
                                  ).map((opt) => {
                                    const active = row.attendanceStatus === opt.value;
                                    return (
                                      <button
                                        key={opt.value}
                                        type="button"
                                        disabled={locked || isBusy}
                                        aria-label={`Mark ${opt.label} on ${row.date} ${row.subjectTitle}`}
                                        onClick={() => void markAttendance(row, opt.value)}
                                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                                          locked
                                            ? "cursor-not-allowed text-zinc-400"
                                            : active
                                              ? opt.activeCls
                                              : "text-[var(--hinthar-muted)] hover:text-[var(--hinthar-text)]"
                                        }`}
                                      >
                                        {opt.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              </td>
                              <td className="px-4 py-3 text-right whitespace-nowrap text-sm text-zinc-700">
                                {row.startTime}–{row.endTime}{" "}
                                <span className="text-zinc-500">({row.durationLabel})</span>
                              </td>
                              {editMode && (
                                <td className="px-3 py-3 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => openEditRowModal(row)}
                                      className="rounded border border-zinc-300 bg-white px-2 py-1 text-xs font-medium text-zinc-800 hover:bg-zinc-100"
                                    >
                                      Edit / Sub
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() => void removeOrCancelSession(row)}
                                      className="rounded border border-red-200 bg-white px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                                    >
                                      {row.studentAttendanceCount > 0 ? "Cancel" : "Remove"}
                                    </button>
                                  </div>
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  )}
                </div>
                );
              })}
            </div>
          )}

          {/* Bottom Summary Card (spaced cleanly below the class lists) */}
          <div className="mt-8 mb-6 rounded-none border border-black/[0.07] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04),0_6px_16px_rgba(0,0,0,0.03)] font-sans tabular-nums">
            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-none border border-black/[0.06] bg-[var(--hinthar-navy-light)] px-4 py-2 text-center">
                  <div className="text-xs font-medium text-[var(--hinthar-muted)]">Present Count</div>
                  <div className="text-2xl font-bold text-[#248A3D]">
                    {effectiveSummary?.presentCount ?? 0}
                  </div>
                </div>
                <span className="text-2xl font-light text-[var(--hinthar-muted)]">/</span>
                <div className="rounded-none border border-black/[0.06] bg-[var(--hinthar-navy-light)] px-4 py-2 text-center">
                  <div className="text-xs font-medium text-[var(--hinthar-muted)]">Total Session Count</div>
                  <div className="text-2xl font-bold text-[var(--hinthar-text)]">
                    {effectiveSummary?.totalSessionCount ?? 0}
                  </div>
                </div>
                <span className="text-xl text-[var(--hinthar-muted)]">=</span>
                <div className="rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-4 py-2 text-center text-white shadow-xs">
                  <div className="text-xs font-medium text-white/80">Attendance Percentage</div>
                  <div className="text-2xl font-bold">
                    {effectiveSummary?.attendancePercentage != null ? `${effectiveSummary.attendancePercentage}%` : "—"}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-center sm:grid-cols-4">
                <div>
                  <div className="text-xs font-medium text-[#FF9500]">On Leave</div>
                  <div className="text-sm font-semibold text-[#B25000]">
                    {effectiveSummary?.leaveCount ?? 0}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-[var(--hinthar-red)]">Absent</div>
                  <div className="text-sm font-semibold text-[var(--hinthar-red)]">
                    {effectiveSummary?.absentCount ?? 0}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--hinthar-muted)]">Unmarked</div>
                  <div className="text-sm font-semibold text-[var(--hinthar-text)]">
                    {effectiveSummary?.unmarkedCount ?? 0}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--hinthar-muted)]">Hours Taught</div>
                  <div className="text-sm font-semibold text-[var(--hinthar-text)]">
                    {effectiveSummary?.exactHoursLabel ?? "0m"} ({effectiveSummary?.exactHours ?? 0}h)
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* OPTIONAL SCHOOL-WIDE PAYROLL REPORT */}
      {screen === "payroll" && (
        <div className="space-y-4">
          {payrollPrintReport && (
            <div className="hidden print:block space-y-4 text-zinc-900">
              <div className="border-b border-zinc-300 pb-3">
                <h2 className="text-lg font-bold">Hinthar Education — Teacher Attendance &amp; Payroll Report</h2>
                <p className="text-xs text-zinc-600 mt-1">
                  <strong>Teacher:</strong> {payrollPrintReport.teacherName} &middot;{" "}
                  <strong>Period:</strong> {payrollPrintReport.periodLabel} &middot;{" "}
                  <strong>Hourly Rate:</strong>{" "}
                  {payrollPrintReport.hourlyRate != null
                    ? `${payrollPrintReport.hourlyRate.toLocaleString()} MMK/hr`
                    : "Not set"}
                </p>
              </div>
              {payrollPrintReport.classTables.map((grp) => (
                <div key={grp.className} className="space-y-1.5 break-inside-avoid">
                  <h3 className="text-sm font-bold">Class: {grp.className}</h3>
                  <table className="w-full border-collapse border border-zinc-300 text-xs">
                    <thead>
                      <tr className="bg-zinc-100 text-left">
                        <th className="border border-zinc-300 px-2 py-1.5">Date</th>
                        <th className="border border-zinc-300 px-2 py-1.5">Subject</th>
                        <th className="border border-zinc-300 px-2 py-1.5">Status</th>
                        <th className="border border-zinc-300 px-2 py-1.5">Time</th>
                        <th className="border border-zinc-300 px-2 py-1.5 text-right">Paid Hours</th>
                      </tr>
                    </thead>
                    <tbody>
                      {grp.rows.map((r) => {
                        const paidHrs =
                          r.attendanceStatus === "PRESENT" &&
                          r.role !== "SUBSTITUTED_OUT" &&
                          r.status !== "CANCELLED"
                            ? `${Math.round(((r.durationMinutes || 0) / 60) * 100) / 100}h`
                            : "0h";
                        const st =
                          r.status === "CANCELLED"
                            ? "Cancelled"
                            : r.role === "SUBSTITUTED_OUT"
                              ? "Substituted"
                              : r.attendanceStatus === "PRESENT"
                                ? "Present"
                                : r.attendanceStatus === "LEAVE"
                                  ? "On Leave"
                                  : r.attendanceStatus === "ABSENT"
                                    ? "Absent"
                                    : "Unmarked";
                        return (
                          <tr key={r.id}>
                            <td className="border border-zinc-300 px-2 py-1">
                              {r.date} ({weekdayLabel(r.date)})
                            </td>
                            <td className="border border-zinc-300 px-2 py-1">{r.subjectTitle}</td>
                            <td className="border border-zinc-300 px-2 py-1">{st}</td>
                            <td className="border border-zinc-300 px-2 py-1">
                              {r.startTime}–{r.endTime}
                            </td>
                            <td className="border border-zinc-300 px-2 py-1 text-right">{paidHrs}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="bg-zinc-50 font-semibold">
                        <td colSpan={3} className="border border-zinc-300 px-2 py-1.5">
                          Subtotal ({grp.className}): {grp.presentCount} present
                        </td>
                        <td className="border border-zinc-300 px-2 py-1.5 text-right">
                          {grp.exactHoursLabel} ({grp.exactHours}h)
                        </td>
                        <td className="border border-zinc-300 px-2 py-1.5 text-right">
                          {grp.subtotalPay != null ? `${grp.subtotalPay.toLocaleString()} MMK` : "—"}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ))}
              <div className="rounded border border-zinc-300 bg-zinc-50 p-3 text-sm font-bold flex justify-between">
                <span>
                  Grand Total (All Classes): {payrollPrintReport.totalHoursLabel} (
                  {payrollPrintReport.totalHours}h)
                </span>
                <span>
                  Total Pay:{" "}
                  {payrollPrintReport.totalPay != null
                    ? `${payrollPrintReport.totalPay.toLocaleString()} MMK`
                    : "—"}
                </span>
              </div>
            </div>
          )}

          <div className="print:hidden space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {!hideBackFromPayroll && (
                <button
                  type="button"
                  onClick={() => setScreen("cohorts")}
                  aria-label="Back to teachers"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-none border border-zinc-300 bg-white text-base font-medium text-zinc-800 hover:bg-zinc-100"
                >
                  &larr;
                </button>
              )}
              <div>
                <h2 className="text-lg font-bold text-zinc-900">All Teachers Hours &amp; Pay Report</h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="flex items-center gap-1.5 rounded border border-zinc-300 bg-white px-2.5 py-1">
                <span className="font-medium text-zinc-500">Month</span>
                <select
                  aria-label="Payroll Month"
                  value={payrollMonth}
                  onChange={(e) => {
                    const nextM = e.target.value;
                    setLoadingPayroll(true);
                    setPayrollMonth(nextM);
                    setRepFrom(`${nextM}-01`);
                    setRepTo(formatMonthEnd(nextM));
                  }}
                  className="bg-transparent font-semibold text-zinc-900 outline-none"
                >
                  {buildPayrollMonthOptions().map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <select
                value={repCampus}
                onChange={(e) => {
                  setLoadingPayroll(true);
                  setRepCampus(e.target.value);
                }}
                className="rounded border border-zinc-300 bg-white px-2 py-1"
              >
                <option value="">All Campuses</option>
                {campusOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={repTeacherId}
                onChange={(e) => {
                  setLoadingPayroll(true);
                  setRepTeacherId(e.target.value);
                }}
                className="rounded border border-zinc-300 bg-white px-2 py-1"
              >
                <option value="">All teachers</option>
                {allTeachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 3 Campus Finance Cards (Shwe Padauk, Shwe Hinthar, Ywama) */}
          {campusBreakdown.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {campusBreakdown.map((cb) => {
                const gainNum = Number(campusGains[cb.campus] ?? "");
                const hasGain = (campusGains[cb.campus] ?? "").trim() !== "" && !Number.isNaN(gainNum);
                const net = hasGain ? gainNum - cb.teacherCost : null;
                return (
                  <div
                    key={cb.campus}
                    className="rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-4 shadow-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-zinc-900">{cb.campus}</span>
                      <span className="text-xs text-zinc-500">
                        {cb.sessions} sessions · {cb.exactHoursLabel}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-500">Teacher Cost</span>
                      <span className="font-semibold text-red-700">
                        {cb.teacherCost.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-zinc-500">Campus Gain</span>
                      <input
                        type="number"
                        min={0}
                        step="1000"
                        placeholder="Enter gain"
                        value={campusGains[cb.campus] ?? ""}
                        onChange={(e) => updateCampusGain(cb.campus, e.target.value)}
                        className="w-28 rounded border border-zinc-300 px-2 py-0.5 text-right text-xs text-zinc-900"
                      />
                    </div>
                    <div className="flex items-center justify-between border-t border-zinc-100 pt-2 text-xs">
                      <span className="font-medium text-zinc-600">Net (Gain − Cost)</span>
                      <span
                        className={`font-bold ${
                          net === null
                            ? "text-zinc-400"
                            : net >= 0
                              ? "text-emerald-700"
                              : "text-red-700"
                        }`}
                      >
                        {net !== null ? net.toLocaleString() : "—"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="overflow-x-auto rounded-none border border-zinc-200 bg-white">
            <table className="w-full text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-left text-xs text-zinc-600">
                <tr>
                  <th className="px-3 py-2">Teacher</th>
                  <th className="px-3 py-2">Present / Absent</th>
                  <th className="px-3 py-2">Exact Hours Taught</th>
                  <th className="px-3 py-2">Attendance %</th>
                  <th className="px-3 py-2">Hourly Rate</th>
                  <th className="px-3 py-2 text-right">Total Pay (MMK)</th>
                  <th className="px-3 py-2 text-right">Export</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {loadingPayroll ? (
                  <tr>
                    <td colSpan={7} className="px-3 py-8 text-center text-zinc-500">
                      Loading report…
                    </td>
                  </tr>
                ) : repTotals.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-3 py-8 text-center text-zinc-500">
                      No marked teacher sessions in this range.
                    </td>
                  </tr>
                ) : (
                  repTotals.map((t) => (
                    <tr key={t.teacherId}>
                      <td className="px-3 py-2 font-medium text-zinc-900">{t.name}</td>
                      <td className="px-3 py-2">
                        <span className="font-medium text-emerald-700">{t.presentCount}P</span>
                        {" / "}
                        <span className="font-medium text-red-700">{t.absentCount}A</span>
                      </td>
                      <td className="px-3 py-2 font-mono text-xs">
                        <div>{t.exactHoursLabel} ({t.hours} h)</div>
                        {(t.byLevel?.length ?? 0) > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1 font-sans text-[11px] text-zinc-600">
                            {t.byLevel!.map((lvl) => (
                              <span
                                key={`${t.teacherId}-${lvl.levelId ?? lvl.levelTitle}`}
                                className="rounded bg-zinc-100 px-1.5 py-0.5"
                              >
                                {lvl.levelTitle}: {lvl.exactHoursLabel}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2 font-mono text-xs">
                        {t.attendanceRate != null ? `${t.attendanceRate}%` : "—"}
                      </td>
                      <td className="px-3 py-2">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1">
                            <span className="w-16 truncate text-[11px] text-zinc-500">Default</span>
                            <input
                              type="number"
                              min={0}
                              step="100"
                              value={repRateDrafts[t.teacherId] ?? ""}
                              onChange={(e) =>
                                setRepRateDrafts((prev) => ({
                                  ...prev,
                                  [t.teacherId]: e.target.value,
                                }))
                              }
                              className="w-24 rounded border border-zinc-300 px-2 py-1 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => void savePayrollRate(t.teacherId)}
                              className="rounded border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-100"
                            >
                              Save
                            </button>
                          </div>
                          {(t.byLevel ?? [])
                            .filter((lvl) => Boolean(lvl.levelId))
                            .map((lvl) => {
                              const draftKey = `${t.teacherId}:${lvl.levelId}`;
                              return (
                                <div key={draftKey} className="flex items-center gap-1">
                                  <span
                                    className="w-16 truncate text-[11px] font-medium text-zinc-700"
                                    title={lvl.levelTitle}
                                  >
                                    {lvl.levelTitle}
                                  </span>
                                  <input
                                    type="number"
                                    min={0}
                                    step="100"
                                    value={repLevelRateDrafts[draftKey] ?? ""}
                                    onChange={(e) =>
                                      setRepLevelRateDrafts((prev) => ({
                                        ...prev,
                                        [draftKey]: e.target.value,
                                      }))
                                    }
                                    className="w-24 rounded border border-zinc-300 px-2 py-1 text-xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => void savePayrollLevelRate(t.teacherId, lvl.levelId!)}
                                    className="rounded border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-100"
                                  >
                                    Save
                                  </button>
                                </div>
                              );
                            })}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-xs font-semibold text-zinc-900">
                        {t.totalPay != null ? `${t.totalPay.toLocaleString()} MMK` : "—"}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={exportingTeacherId === t.teacherId}
                            onClick={() => void exportTeacherPayroll(t, "pdf")}
                            className="rounded border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 disabled:opacity-50"
                          >
                            PDF
                          </button>
                          <button
                            type="button"
                            disabled={exportingTeacherId === t.teacherId}
                            onClick={() => void exportTeacherPayroll(t, "word")}
                            className="rounded border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 disabled:opacity-50"
                          >
                            Word
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          </div>
        </div>
      )}

      {/* ADD / COVER SESSION MODAL */}
      {modalMode === "add" && selectedTeacher && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setModalMode("closed")}
        >
          <div
            className="w-full max-w-xl rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-zinc-900">
                  Edit Session List · {selectedTeacher.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalMode("closed")}
                className="rounded px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-100"
              >
                &times;
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAddTab("takeover")}
                className={`rounded-none px-3 py-1.5 text-xs font-semibold ${
                  addTab === "takeover"
                    ? "bg-zinc-900 text-white"
                    : "border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
                }`}
              >
                Cover Another Teacher&apos;s Class
              </button>
              <button
                type="button"
                onClick={() => setAddTab("extra")}
                className={`rounded-none px-3 py-1.5 text-xs font-semibold ${
                  addTab === "extra"
                    ? "bg-zinc-900 text-white"
                    : "border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
                }`}
              >
                Add Extra / Custom Session
              </button>
            </div>

            {modalError && (
              <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] p-2.5 text-xs text-red-700">
                {modalError}
              </div>
            )}

            {addTab === "takeover" && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div>
                    <label className="mr-1.5 text-xs font-medium text-zinc-700">Class</label>
                    <select
                      value={coverClassId}
                      onChange={(e) => {
                        const cid = e.target.value;
                        setCoverClassId(cid);
                        void fetchCohortSlotsForDate(cid, coverDate);
                      }}
                      className="rounded border border-zinc-300 px-2.5 py-1 text-sm"
                    >
                      {allCohorts.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mr-1.5 text-xs font-medium text-zinc-700">Date</label>
                    <input
                      type="date"
                      value={coverDate}
                      onChange={(e) => {
                        const d = e.target.value;
                        setCoverDate(d);
                        void fetchCohortSlotsForDate(coverClassId, d);
                      }}
                      className="rounded border border-zinc-300 px-2.5 py-1 text-sm"
                    />
                  </div>
                </div>

                <div className="max-h-72 overflow-y-auto rounded-none border border-zinc-200 divide-y divide-zinc-200">
                  {loadingDateSlots ? (
                    <div className="p-4 text-center text-xs text-zinc-500">Loading class sessions…</div>
                  ) : cohortDateSlots.length === 0 ? (
                    <div className="p-4 text-center text-xs text-zinc-500">
                      No scheduled classes on {coverDate}. Switch to &quot;Add Extra / Custom Session&quot;.
                    </div>
                  ) : (
                    cohortDateSlots.map((slot) => {
                      const currentHolder = slot.actualTeacher ?? slot.teacher;
                      const isAlreadyMine = currentHolder?.id === selectedTeacher.id;
                      return (
                        <div key={slot.id} className="flex items-center justify-between gap-3 p-3 text-xs">
                          <div>
                            <div className="font-semibold text-zinc-900">
                              {slot.subjectTitle} · {slot.startTime}–{slot.endTime} ({slot.durationLabel})
                            </div>
                            <div className="text-zinc-500">
                              Scheduled: {slot.teacher?.fullName ?? "Unassigned"}
                              {slot.actualTeacher ? ` → Covered by ${slot.actualTeacher.fullName}` : ""}
                            </div>
                          </div>
                          {isAlreadyMine ? (
                            <span className="rounded bg-emerald-100 px-2 py-1 font-medium text-emerald-800">
                              Assigned
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={modalBusy}
                              onClick={() => void takeOverExistingSlot(slot)}
                              className="rounded bg-zinc-900 px-3 py-1.5 font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
                            >
                              Cover This Class
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {addTab === "extra" && (
              <form onSubmit={(e) => void submitExtraSession(e)} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block font-medium text-zinc-700">Class</label>
                    <select
                      required
                      value={extraClassId}
                      onChange={(e) => setExtraClassId(e.target.value)}
                      className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
                    >
                      {allCohorts.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-medium text-zinc-700">Date</label>
                    <input
                      type="date"
                      required
                      value={extraDate}
                      onChange={(e) => setExtraDate(e.target.value)}
                      className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium text-zinc-700">Subject</label>
                    <select
                      value={extraSubject}
                      onChange={(e) => setExtraSubject(e.target.value)}
                      className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
                    >
                      <option value="">Select subject…</option>
                      {allCourses.map((c) => (
                        <option key={c.id} value={c.title}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-medium text-zinc-700">Start Time</label>
                    <input
                      type="time"
                      required
                      value={extraStart}
                      onChange={(e) => setExtraStart(e.target.value)}
                      className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-medium text-zinc-700">End Time</label>
                    <input
                      type="time"
                      required
                      value={extraEnd}
                      onChange={(e) => setExtraEnd(e.target.value)}
                      className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: "1h", mins: 60 },
                    { label: "1h 30m", mins: 90 },
                    { label: "2h", mins: 120 },
                    { label: "3h", mins: 180 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setExtraEnd(addMinutesToTime(extraStart, p.mins))}
                      className="rounded border border-zinc-300 bg-zinc-50 px-2 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100"
                    >
                      +{p.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-medium text-zinc-700">Campus</label>
                    <select
                      value={extraRoom}
                      onChange={(e) => setExtraRoom(e.target.value)}
                      className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
                    >
                      {campusOptions.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-medium text-zinc-700">
                      Covering For (Original Teacher, optional)
                    </label>
                    <select
                      value={extraCoveringFor}
                      onChange={(e) => setExtraCoveringFor(e.target.value)}
                      className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
                    >
                      <option value="">None (Extra session for {selectedTeacher.fullName})</option>
                      {allTeachers
                        .filter((t) => t.id !== selectedTeacher.id)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.fullName}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalMode("closed")}
                    className="rounded-none border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={modalBusy}
                    className="rounded-none bg-zinc-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
                  >
                    {modalBusy ? "Saving…" : "Add Session"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* EDIT EXISTING SESSION / ASSIGN SUBSTITUTE MODAL */}
      {modalMode === "edit" && editingSession && selectedTeacher && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setModalMode("closed")}
        >
          <div
            className="w-full max-w-md rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-zinc-900">
                  Edit Session · {editingSession.subjectTitle}
                </h3>
                <p className="text-xs text-zinc-500">
                  Original teacher: {editingSession.teacher?.fullName ?? "Unassigned"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalMode("closed")}
                className="rounded px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-100"
              >
                &times;
              </button>
            </div>

            {modalError && (
              <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] p-2.5 text-xs text-red-700">
                {modalError}
              </div>
            )}

            <form onSubmit={(e) => void submitEditSession(e)} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-medium text-zinc-700">Date</label>
                <input
                  type="date"
                  required
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-medium text-zinc-700">Start Time</label>
                  <input
                    type="time"
                    required
                    value={editStart}
                    onChange={(e) => setEditStart(e.target.value)}
                    className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-zinc-700">End Time</label>
                  <input
                    type="time"
                    required
                    value={editEnd}
                    onChange={(e) => setEditEnd(e.target.value)}
                    className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: "1h", mins: 60 },
                  { label: "1h 30m", mins: 90 },
                  { label: "2h", mins: 120 },
                  { label: "3h", mins: 180 },
                ].map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setEditEnd(addMinutesToTime(editStart, p.mins))}
                    className="rounded border border-zinc-300 bg-zinc-50 px-2 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100"
                  >
                    +{p.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="mb-1 block font-medium text-zinc-700">Campus</label>
                <select
                  value={editRoom}
                  onChange={(e) => setEditRoom(e.target.value)}
                  className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
                >
                  {campusOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-medium text-zinc-700">
                  Teacher Taking This Session (Substitute / Cover)
                </label>
                <select
                  value={editActualTeacherId}
                  onChange={(e) => setEditActualTeacherId(e.target.value)}
                  className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
                >
                  {allTeachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName}
                      {t.id === editingSession.teacher?.id ? " (Original)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  disabled={modalBusy}
                  onClick={() => void removeOrCancelSession(editingSession)}
                  className="rounded-none border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                >
                  {editingSession.studentAttendanceCount > 0 ? "Cancel Session" : "Remove Session"}
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setModalMode("closed")}
                    className="rounded-none border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={modalBusy}
                    className="rounded-none bg-zinc-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
                  >
                    {modalBusy ? "Saving…" : "Save Changes"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
export default TeacherCohortWorkspace;
