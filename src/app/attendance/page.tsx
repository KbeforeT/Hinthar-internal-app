"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { WeeklyAbsenceAlertPanel } from "@/features/reports/WeeklyAbsenceAlertPanel";
import { CoverCard, type CoverPresetId } from "@/components/CoverCard";
import { cachedFetchJson } from "@/lib/client-cache";

type AcademicYearOpt = {
  id: string;
  label: string;
  batchSeries?: string | null;
  isCurrent?: boolean;
  startDate?: string;
  endDate?: string;
};

type CohortCard = {
  id: string;
  classCode: string;
  title: string;
  room?: string | null;
  studentCount: number;
  subjectCount: number;
  level?: { id: string; title: string } | null;
  academicYear?: AcademicYearOpt | null;
};

type MonthOpt = { value: string; label: string };

type AttendanceStatus = "PRESENT" | "LEAVE" | "ABSENT";

type MonthSession = {
  scheduleId: string;
  courseId: string | null;
  date: string;
  startTime: string;
  endTime: string;
  subject: string;
  majorsKey: string;
  combined: boolean;
  entered: boolean;
  cancelled: boolean;
  wasEntered?: boolean;
  skip?: boolean;
  roster: Array<{ studentId: number; name: string; className: string; status: AttendanceStatus }>;
};

type MonthDay = {
  date: string;
  weekday: string;
  sessions: MonthSession[];
};

type LiveRow = {
  studentId: number;
  name: string;
  total: number;
  present: number;
  leave?: number;
  absent: number;
  presentPct: number | null;
};

const PRESETS: CoverPresetId[] = [
  "sky-plaid",
  "cobalt-pixels",
  "ochre-triangles",
  "slate-circles",
  "amber-hex",
  "cool-facets",
];

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function pctClass(pct: number | null) {
  if (pct === null) return { text: "text-[var(--hinthar-muted)]", bar: "bg-zinc-300" };
  if (pct >= 0.9) return { text: "text-[#248A3D]", bar: "bg-[#34C759]" };
  if (pct >= 0.75) return { text: "text-[#B26A00]", bar: "bg-[#FF9500]" };
  return { text: "text-[var(--hinthar-red)]", bar: "bg-[var(--hinthar-red)]" };
}

export default function AttendancePage() {
  // Screen 1 -> Screen 2 -> Screen 3 drilldown
  const [years, setYears] = useState<AcademicYearOpt[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<AcademicYearOpt | null>(null);
  const [selectedYearId, setSelectedYearId] = useState("");
  const [cohorts, setCohorts] = useState<CohortCard[]>([]);
  const [loadingCohorts, setLoadingCohorts] = useState(true);

  const [selectedCohort, setSelectedCohort] = useState<CohortCard | null>(null);
  const [cohortTab, setCohortTab] = useState<"month" | "live">("month");

  // Client-safe month options (populated inside useEffect to avoid Next.js 16 prerender new Date() error)
  const [monthOptions, setMonthOptions] = useState<MonthOpt[]>([]);
  const [monthValue, setMonthValue] = useState("");
  const [monthLoading, setMonthLoading] = useState(false);
  const [monthDays, setMonthDays] = useState<MonthDay[]>([]);
  const [monthOpen, setMonthOpen] = useState<Record<string, boolean>>({});
  const [monthConfirmOpen, setMonthConfirmOpen] = useState(false);
  const [monthSaving, setMonthSaving] = useState(false);
  const [monthBanner, setMonthBanner] = useState<{ ok: boolean; text: string } | null>(null);

  // Current Attendance (% Rate) for the selected cohort
  const [liveMonth, setLiveMonth] = useState("ALL");
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveData, setLiveData] = useState<{
    rows: LiveRow[];
    totalStudents: number;
    avgPresentPct: number | null;
  } | null>(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const now = new Date();
      const opts: MonthOpt[] = [];
      const d = new Date(now.getFullYear(), now.getMonth(), 1);
      for (let i = 0; i < 12; i++) {
        const y = d.getFullYear();
        const m = d.getMonth() + 1;
        opts.push({
          value: `${y}-${String(m).padStart(2, "0")}`,
          label: `${MONTH_NAMES[m - 1]} ${y}`,
        });
        d.setMonth(d.getMonth() - 1);
      }
      setMonthOptions(opts);
      const currentYm = opts[0]?.value ?? "";
      setMonthValue(currentYm);
      setLiveMonth(currentYm || "ALL");
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    let active = true;
    const qs = selectedYearId ? `?academicYearId=${encodeURIComponent(selectedYearId)}` : "";
    void cachedFetchJson<{ years?: AcademicYearOpt[]; cohorts?: CohortCard[] }>(
      `/api/academics/cohorts${qs}`,
      { ttlMs: 120_000 }
    )
      .then(({ data: d }) => {
        if (!active) return;
        setYears(Array.isArray(d?.years) ? d.years : []);
        setCohorts(Array.isArray(d?.cohorts) ? d.cohorts : []);
        setLoadingCohorts(false);
      })
      .catch(() => {
        if (active) setLoadingCohorts(false);
      });
    return () => {
      active = false;
    };
  }, [selectedYearId]);

  const loadMonthSessions = useCallback(async (cid: string, mv: string) => {
    if (!cid || !mv) return;
    setMonthLoading(true);
    setMonthBanner(null);
    setMonthOpen({});
    try {
      const res = await fetch(
        `/api/academics/attendance-workflow/month?classId=${encodeURIComponent(cid)}&month=${encodeURIComponent(mv)}`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => ({}));
      const rawDays: MonthDay[] = Array.isArray(data?.days) ? data.days : [];
      rawDays.forEach((day) => {
        day.sessions.forEach((s) => {
          s.wasEntered = s.entered;
          s.skip = s.cancelled;
        });
      });
      setMonthDays(rawDays);
    } finally {
      setMonthLoading(false);
    }
  }, []);

  const loadLiveAttendance = useCallback(async (cid: string, mv: string) => {
    if (!cid) return;
    setLiveLoading(true);
    try {
      const res = await fetch(
        `/api/academics/attendance-workflow/live?classId=${encodeURIComponent(cid)}&month=${encodeURIComponent(mv)}`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => ({}));
      setLiveData({
        rows: Array.isArray(data?.rows) ? data.rows : [],
        totalStudents: data?.totalStudents ?? 0,
        avgPresentPct: data?.avgPresentPct ?? null,
      });
    } finally {
      setLiveLoading(false);
    }
  }, []);

  function openCohort(cohort: CohortCard) {
    setSelectedCohort(cohort);
    setCohortTab("month");
    setMonthBanner(null);
    if (monthValue) void loadMonthSessions(cohort.id, monthValue);
  }

  const monthStats = useMemo(() => {
    let sessions = 0;
    let absences = 0;
    let cancelled = 0;
    for (const day of monthDays) {
      for (const s of day.sessions) {
        if (s.skip) {
          cancelled++;
        } else {
          sessions++;
          for (const r of s.roster) {
            if (r.status === "ABSENT") absences++;
          }
        }
      }
    }
    return { sessions, absences, cancelled };
  }, [monthDays]);

  async function handleMonthSave() {
    if (!selectedCohort) return;
    setMonthSaving(true);
    try {
      const payload: Array<{
        scheduleId: string;
        date: string;
        action: "save" | "cancel";
        entries: Array<{ studentId: number; status: AttendanceStatus }>;
      }> = [];
      for (const day of monthDays) {
        for (const s of day.sessions) {
          payload.push({
            scheduleId: s.scheduleId,
            date: s.date,
            action: s.skip ? "cancel" : "save",
            entries: s.skip ? [] : s.roster.map((r) => ({ studentId: r.studentId, status: r.status })),
          });
        }
      }
      const res = await fetch("/api/academics/attendance-workflow/month/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ classId: selectedCohort.id, month: monthValue, sessions: payload }),
      });
      const data = await res.json().catch(() => ({}));
      setMonthConfirmOpen(false);
      if (!res.ok) {
        setMonthBanner({ ok: false, text: data?.message || "Save failed." });
        return;
      }
      await loadMonthSessions(selectedCohort.id, monthValue);
      setMonthBanner({
        ok: true,
        text: `Saved ${data.saved ?? 0} sessions, ${data.absences ?? 0} absences${data.cancelled ? `, ${data.cancelled} cancelled` : ""}.`,
      });
    } finally {
      setMonthSaving(false);
    }
  }

  return (
    <AdminShell title="Student Attendance">
      <div className="mx-auto max-w-4xl space-y-5">
        <WeeklyAbsenceAlertPanel />
        {/* Screen 1: Batch List */}
        {!selectedBatch && !selectedCohort && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[var(--hinthar-text)]">Select Batch</h2>
            </div>

            {loadingCohorts && years.length === 0 ? (
              <p className="py-8 text-center font-mono text-xs text-[var(--hinthar-muted)]">Loading batches…</p>
            ) : years.length === 0 ? (
              <div className="rounded-none border border-black/[0.07] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-6 text-center text-sm text-[var(--hinthar-muted)]">
                No batches found.
              </div>
            ) : (
              <div className="overflow-hidden rounded-none border border-black/[0.07] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] shadow-[0_1px_3px_rgba(0,0,0,0.04),0_6px_16px_rgba(0,0,0,0.03)] divide-y divide-black/[0.06]">
                {years.map((y) => (
                  <button
                    key={y.id}
                    type="button"
                    onClick={() => {
                      setLoadingCohorts(true);
                      setSelectedBatch(y);
                      setSelectedYearId(y.id);
                    }}
                    className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-black/[0.025]"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-semibold text-[var(--hinthar-text)]">{y.label}</span>
                        {y.batchSeries && (
                          <span className="rounded-full bg-[var(--hinthar-navy)]/10 px-2.5 py-0.5 text-xs font-medium text-[var(--hinthar-navy)]">
                            {y.batchSeries}
                          </span>
                        )}
                        {y.isCurrent && (
                          <span className="rounded-full bg-[#34C759]/15 px-2.5 py-0.5 text-xs font-medium text-[#248A3D]">
                            Current
                          </span>
                        )}
                      </div>
                      {y.startDate && y.endDate && (
                        <p className="mt-0.5 text-xs text-[var(--hinthar-muted)]">
                          {y.startDate} &rarr; {y.endDate}
                        </p>
                      )}
                    </div>
                    <span className="text-lg text-[var(--hinthar-muted)]">&rsaquo;</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Screen 2: Cohort CoverCard Boxes */}
        {selectedBatch && !selectedCohort && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Back to batches"
                onClick={() => {
                  setSelectedBatch(null);
                  setSelectedYearId("");
                }}
                className="flex h-8 w-8 items-center justify-center rounded-none border border-black/[0.08] bg-white text-sm text-[var(--hinthar-text)] shadow-2xs hover:bg-black/[0.04]"
              >
                &larr;
              </button>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-[var(--hinthar-text)]">{selectedBatch.label}</h2>
                  {selectedBatch.batchSeries && (
                    <span className="rounded-full bg-[var(--hinthar-navy)]/10 px-2.5 py-0.5 text-xs font-medium text-[var(--hinthar-navy)]">
                      {selectedBatch.batchSeries}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {loadingCohorts ? (
              <p className="py-8 text-center font-mono text-xs text-[var(--hinthar-muted)]">Loading classes…</p>
            ) : cohorts.length === 0 ? (
              <div className="rounded-none border border-black/[0.07] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-6 text-center text-sm text-[var(--hinthar-muted)]">
                No classes found.
              </div>
            ) : (
              <div className="mx-auto grid max-w-3xl grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {cohorts.map((c, idx) => (
                  <CoverCard
                    key={c.id}
                    cardKey={`attendance:cohort:${c.id}`}
                    title={c.title}
                    subtitle={
                      c.academicYear
                        ? `${c.level?.title ?? c.classCode} · ${c.academicYear.batchSeries || c.academicYear.label}`
                        : c.level?.title ?? c.classCode
                    }
                    footerText={`${c.studentCount} students · ${c.subjectCount} subjects`}
                    defaultPreset={PRESETS[idx % PRESETS.length]}
                    onClick={() => openCohort(c)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Screen 3: Monthly Attendance Workflow for selected Class */}
        {selectedCohort && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Back to classes"
                  onClick={() => {
                    setSelectedCohort(null);
                    setMonthDays([]);
                    setLiveData(null);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-none border border-black/[0.08] bg-white text-sm text-[var(--hinthar-text)] shadow-2xs hover:bg-black/[0.04]"
                >
                  &larr;
                </button>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-[var(--hinthar-text)]">Class {selectedCohort.title}</h2>
                    {selectedCohort.level && (
                      <span className="rounded-full bg-black/[0.05] px-2.5 py-0.5 text-xs font-medium text-[var(--hinthar-text)]">
                        {selectedCohort.level.title}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 rounded-none bg-black/[0.05] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setCohortTab("month");
                    if (monthValue) void loadMonthSessions(selectedCohort.id, monthValue);
                  }}
                  className={`rounded-none px-3 py-1.5 text-xs font-semibold transition ${
                    cohortTab === "month"
                      ? "bg-white text-[var(--hinthar-text)] shadow-2xs"
                      : "text-[var(--hinthar-muted)] hover:text-[var(--hinthar-text)]"
                  }`}
                >
                  Month Entry
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCohortTab("live");
                    void loadLiveAttendance(selectedCohort.id, liveMonth);
                  }}
                  className={`rounded-none px-3 py-1.5 text-xs font-semibold transition ${
                    cohortTab === "live"
                      ? "bg-white text-[var(--hinthar-text)] shadow-2xs"
                      : "text-[var(--hinthar-muted)] hover:text-[var(--hinthar-text)]"
                  }`}
                >
                  Current Attendance
                </button>
              </div>
            </div>

            {cohortTab === "month" && (
              <div className="rounded-none border border-black/[0.07] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04),0_6px_16px_rgba(0,0,0,0.03)] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--hinthar-muted)] mb-1">
                      Target Month
                    </label>
                    <select
                      value={monthValue}
                      onChange={(e) => {
                        setMonthValue(e.target.value);
                        void loadMonthSessions(selectedCohort.id, e.target.value);
                      }}
                      className="rounded-none border border-black/[0.1] bg-white px-3 py-2 text-sm text-[var(--hinthar-text)]"
                    >
                      {monthOptions.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="rounded-none bg-[var(--hinthar-navy-light)] px-4 py-2.5 text-xs font-semibold text-[var(--hinthar-text)] tabular-nums">
                    {monthLoading
                      ? "Loading…"
                      : `${monthStats.sessions} sessions · ${monthStats.absences} absences · ${monthStats.cancelled} cancelled`}
                  </div>
                </div>

                {!monthLoading && monthDays.length === 0 && (
                  <p className="py-6 text-center text-xs text-[var(--hinthar-muted)]">
                    No sessions found for Class {selectedCohort.title} in this month.
                  </p>
                )}

                <div className="space-y-3">
                  {monthDays.map((day, dIdx) => {
                    const allSkipped = day.sessions.every((s) => s.skip);
                    return (
                      <div key={day.date} className="overflow-hidden rounded-none border border-black/[0.08]">
                        <div className="flex items-center justify-between bg-[var(--hinthar-navy-light)] px-4 py-2.5 text-xs font-semibold text-[var(--hinthar-text)]">
                          <span>
                            {day.weekday.slice(0, 3)}, {day.date.slice(8)}/{day.date.slice(5, 7)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setMonthDays((prev) =>
                                prev.map((dy, i) =>
                                  i !== dIdx
                                    ? dy
                                    : { ...dy, sessions: dy.sessions.map((ss) => ({ ...ss, skip: !allSkipped })) }
                                )
                              );
                            }}
                            className="text-xs font-semibold text-[var(--hinthar-navy)] hover:underline"
                          >
                            {allSkipped ? "Restore day" : "No class today"}
                          </button>
                        </div>

                        <div className="divide-y divide-black/[0.06]">
                          {day.sessions.map((s, sIdx) => {
                            const key = `${s.date}|${s.scheduleId}`;
                            const isOpen = Boolean(monthOpen[key]);
                            const ab = s.roster.filter((r) => r.status === "ABSENT").length;
                            const lv = s.roster.filter((r) => r.status === "LEAVE").length;
                            return (
                              <div key={key} className={s.skip ? "opacity-55" : ""}>
                                <div
                                  onClick={() => setMonthOpen((p) => ({ ...p, [key]: !isOpen }))}
                                  className="flex cursor-pointer items-center justify-between gap-2 px-4 py-3 hover:bg-black/[0.02]"
                                >
                                  <div>
                                    <div
                                      className={`text-sm font-semibold ${
                                        s.skip ? "line-through text-[var(--hinthar-muted)]" : "text-[var(--hinthar-text)]"
                                      }`}
                                    >
                                      {s.startTime} — {s.subject} {s.combined ? "(Combined)" : ""}
                                    </div>
                                    <div className="text-[11px] text-[var(--hinthar-muted)]">
                                      {s.combined ? `${s.majorsKey} · ` : ""}
                                      {s.roster.length} students
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    {s.skip ? (
                                      <span className="rounded-full bg-zinc-200 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-600">
                                        Cancelled
                                      </span>
                                    ) : (
                                      <>
                                        {s.wasEntered && (
                                          <span className="rounded-full bg-[var(--hinthar-navy)]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--hinthar-navy)]">
                                            Entered
                                          </span>
                                        )}
                                        {lv > 0 && (
                                          <span className="rounded-full bg-[#FF9500]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#B25000]">
                                            {lv} on leave
                                          </span>
                                        )}
                                        <span
                                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                            ab > 0
                                              ? "bg-[var(--hinthar-red)]/15 text-[var(--hinthar-red)]"
                                              : lv > 0
                                                ? "bg-[#FF9500]/15 text-[#B25000]"
                                                : "bg-[#34C759]/20 text-[#248A3D]"
                                          }`}
                                        >
                                          {ab > 0 ? `${ab} absent` : lv > 0 ? "No absent" : "All present"}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>

                                {isOpen && (
                                  <div className="bg-[var(--hinthar-navy-light)]/50 px-4 pb-3 pt-1.5 space-y-1.5">
                                    {!s.skip &&
                                      (s.roster.length === 0 ? (
                                        <p className="text-xs text-[var(--hinthar-muted)]">
                                          No active students take this subject.
                                        </p>
                                      ) : (
                                        s.roster.map((r, rIdx) => (
                                          <div
                                            key={r.studentId}
                                            className="flex items-center justify-between py-1"
                                          >
                                            <div>
                                              <span className="text-xs font-medium text-[var(--hinthar-text)]">
                                                {r.name}
                                              </span>
                                              {r.className && (
                                                <span className="ml-2 text-[11px] text-[var(--hinthar-muted)]">
                                                  {r.className}
                                                </span>
                                              )}
                                            </div>
                                            <div
                                              onClick={(ev) => ev.stopPropagation()}
                                              className="inline-flex rounded-full border border-black/[0.08] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-0.5 shadow-2xs"
                                            >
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
                                                const active = r.status === opt.value;
                                                return (
                                                  <button
                                                    key={opt.value}
                                                    type="button"
                                                    onClick={() => {
                                                      setMonthDays((prev) =>
                                                        prev.map((dy, i) =>
                                                          i !== dIdx
                                                            ? dy
                                                            : {
                                                                ...dy,
                                                                sessions: dy.sessions.map(
                                                                  (ss, j) =>
                                                                    j !== sIdx
                                                                      ? ss
                                                                      : {
                                                                          ...ss,
                                                                          roster: ss.roster.map(
                                                                            (rr, k) =>
                                                                              k !== rIdx
                                                                                ? rr
                                                                                : {
                                                                                    ...rr,
                                                                                    status:
                                                                                      opt.value,
                                                                                  }
                                                                          ),
                                                                        }
                                                                ),
                                                              }
                                                        )
                                                      );
                                                    }}
                                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                                                      active
                                                        ? opt.activeCls
                                                        : "text-[var(--hinthar-muted)] hover:text-[var(--hinthar-text)]"
                                                    }`}
                                                  >
                                                    {opt.label}
                                                  </button>
                                                );
                                              })}
                                            </div>
                                          </div>
                                        ))
                                      ))}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setMonthDays((prev) =>
                                          prev.map((dy, i) =>
                                            i !== dIdx
                                              ? dy
                                              : {
                                                  ...dy,
                                                  sessions: dy.sessions.map((ss, j) =>
                                                    j !== sIdx ? ss : { ...ss, skip: !ss.skip }
                                                  ),
                                                }
                                          )
                                        );
                                      }}
                                      className="pt-1 text-xs font-semibold text-[var(--hinthar-navy)] hover:underline"
                                    >
                                      {s.skip ? "Restore this session" : "Cancel this session"}
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {monthBanner && (
                  <div
                    className={`rounded-none px-3.5 py-2.5 text-xs font-medium ${
                      monthBanner.ok
                        ? "bg-[#34C759]/15 text-[#248A3D]"
                        : "bg-[var(--hinthar-red)]/15 text-[var(--hinthar-red)]"
                    }`}
                  >
                    {monthBanner.text}
                  </div>
                )}

                <button
                  type="button"
                  disabled={monthLoading || monthDays.length === 0}
                  onClick={() => setMonthConfirmOpen(true)}
                  className="w-full rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] py-3 text-sm font-semibold text-white hover:bg-[var(--hinthar-navy-hover)] disabled:opacity-50"
                >
                  Save Whole Month
                </button>
              </div>
            )}

            {cohortTab === "live" && (
              <div className="rounded-none border border-black/[0.07] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04),0_6px_16px_rgba(0,0,0,0.03)] space-y-4">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--hinthar-muted)] mb-1">
                    Month
                  </label>
                  <select
                    value={liveMonth}
                    onChange={(e) => {
                      setLiveMonth(e.target.value);
                      void loadLiveAttendance(selectedCohort.id, e.target.value);
                    }}
                    className="rounded-none border border-black/[0.1] bg-white px-3 py-2 text-sm text-[var(--hinthar-text)]"
                  >
                    <option value="ALL">Overall (All Time)</option>
                    {monthOptions.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>

                {liveLoading ? (
                  <p className="py-4 text-center text-xs text-[var(--hinthar-muted)]">Loading…</p>
                ) : !liveData || liveData.rows.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[var(--hinthar-muted)]">
                    No active students in this class.
                  </p>
                ) : (
                  <>
                    <div className="rounded-none bg-gradient-to-br from-[var(--hinthar-navy)] to-[#5856D6] p-5 text-center text-white shadow-sm">
                      <div className="text-3xl font-bold tabular-nums">
                        {liveData.avgPresentPct === null
                          ? "—"
                          : `${(liveData.avgPresentPct * 100).toFixed(1)}%`}
                      </div>
                      <div className="mt-1 text-xs opacity-90">
                        {selectedCohort.title} — Class Average
                      </div>
                      <div className="mt-1 text-xs opacity-80">
                        {liveData.totalStudents} active students
                      </div>
                    </div>

                    <div className="divide-y divide-black/[0.06]">
                      {liveData.rows.map((r) => {
                        const cls = pctClass(r.presentPct);
                        return (
                          <div key={r.studentId} className="py-3">
                            <div className="mb-1.5 flex items-baseline justify-between">
                              <span className="text-sm font-semibold text-[var(--hinthar-text)]">{r.name}</span>
                              <span className={`text-sm font-bold ${cls.text}`}>
                                {r.presentPct === null
                                  ? "No data"
                                  : `${(r.presentPct * 100).toFixed(1)}%`}
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200">
                              <div
                                className={`h-full rounded-full ${cls.bar}`}
                                style={{
                                  width: `${r.presentPct === null ? 0 : r.presentPct * 100}%`,
                                }}
                              />
                            </div>
                            <div className="mt-1 text-[11px] text-[var(--hinthar-muted)]">
                              Total {r.total} · Present {r.present} · On Leave {r.leave ?? 0} · Absent {r.absent}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* MONTH CONFIRM MODAL */}
      {monthConfirmOpen && selectedCohort && (
        <div
          onClick={() => setMonthConfirmOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-none border border-black/[0.08] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-2xl space-y-3"
          >
            <h3 className="text-base font-semibold text-[var(--hinthar-text)]">Save this month?</h3>
            <p className="text-xs text-[var(--hinthar-muted)]">
              Class {selectedCohort.title} — {monthValue}: {monthStats.sessions} sessions,{" "}
              {monthStats.absences} absences
              {monthStats.cancelled ? `, ${monthStats.cancelled} cancelled` : ""}. Save?
            </p>
            <button
              type="button"
              disabled={monthSaving}
              onClick={() => void handleMonthSave()}
              className="w-full rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] py-3 text-sm font-semibold text-white hover:bg-[var(--hinthar-navy-hover)] disabled:opacity-50"
            >
              {monthSaving ? "Saving…" : "Yes, Save"}
            </button>
            <button
              type="button"
              onClick={() => setMonthConfirmOpen(false)}
              className="w-full py-2 text-xs font-medium text-[var(--hinthar-muted)] hover:text-[var(--hinthar-text)]"
            >
              Go Back
            </button>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
