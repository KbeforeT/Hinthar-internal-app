"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { schoolMonth } from "@/lib/date-utils";

type TeachingHoursStatus =
  | "PRESENT"
  | "LATE"
  | "SUBSTITUTE"
  | "ABSENT"
  | "LEAVE"
  | "EXCUSED"
  | "UNKNOWN";

type MetaTeacher = {
  id: string;
  teacherCode: string;
  fullName: string;
  status: string;
};

type MetaYear = {
  id: string;
  label: string;
  isCurrent: boolean;
  isClosed: boolean;
};

type MetaLevel = {
  id: string;
  title: string;
  levelCode: string | null;
};

type MetaClass = {
  id: string;
  title: string;
  classCode: string;
  levelId: string | null;
  levelTitle: string | null;
  academicYearId: string | null;
};

type MetaResponse = {
  teachers: MetaTeacher[];
  academicYears: MetaYear[];
  levels: MetaLevel[];
  classes: MetaClass[];
};

type ReportRow = {
  sessionId: string;
  date: string;
  startTime: string;
  endTime: string;
  timeLabel: string;
  subjectId: string | null;
  subjectTitle: string;
  status: TeachingHoursStatus;
  counted: boolean;
  minutes: number;
  hours: number;
  hoursLabel: string;
  substitutedForTeacherId: string | null;
  substitutedForTeacherName: string | null;
};

type StatusBucket = {
  status: TeachingHoursStatus;
  sessions: number;
  minutes: number;
  hours: number;
  hoursLabel: string;
};

type ClassTable = {
  levelId: string | null;
  levelTitle: string;
  classId: string;
  classIds: string[];
  classLabel: string;
  title: string;
  sessions: number;
  records: number;
  minutes: number;
  hours: number;
  hoursLabel: string;
  byStatus: StatusBucket[];
  rows: ReportRow[];
};

type TeacherReport = {
  teacherId: string;
  teacherCode: string | null;
  teacherName: string;
  sessions: number;
  records: number;
  classCount: number;
  tableCount: number;
  minutes: number;
  hours: number;
  hoursLabel: string;
  hoursByLevel?: LevelSummary[];
  classes: ClassTable[];
};

type AppendixRow = {
  sessionId: string;
  teacherId: string;
  teacherCode: string | null;
  teacherName: string;
  date: string;
  startTime: string;
  endTime: string;
  levelTitle: string;
  classLabel: string;
  subjectTitle: string;
  status: TeachingHoursStatus;
  counted: boolean;
  hours: number;
  hoursLabel: string;
};

type LevelSummary = {
  levelId: string | null;
  levelTitle: string;
  sessions: number;
  minutes: number;
  hours: number;
  hoursLabel: string;
};

type ReportResponse = {
  window: {
    month: string | null;
    monthMode: "CALENDAR" | "CUTOFF_26_25";
    from: string;
    to: string;
  };
  summary: {
    from: string;
    to: string;
    totalSessions: number;
    totalRecords: number;
    totalMinutes: number;
    totalHours: number;
    totalHoursLabel: string;
    teacherCount: number;
    classCount: number;
    subjectCount: number;
    absentSessions: number;
    leaveSessions: number;
    uncountedSessions: number;
    hoursByLevel: LevelSummary[];
  };
  teachers: TeacherReport[];
  appendix: AppendixRow[];
};

const STATUS_STYLES: Record<TeachingHoursStatus, string> = {
  PRESENT: "bg-[var(--hinthar-green-light)] text-[var(--hinthar-green)] border-emerald-200",
  LATE: "bg-amber-50 text-amber-700 border-amber-200",
  SUBSTITUTE: "bg-blue-50 text-blue-700 border-blue-200",
  ABSENT: "bg-[var(--hinthar-red-light)] text-[var(--hinthar-red)] border-red-200",
  LEAVE: "bg-zinc-100 text-zinc-600 border-zinc-200",
  EXCUSED: "bg-zinc-100 text-zinc-600 border-zinc-200",
  UNKNOWN: "bg-zinc-50 text-zinc-500 border-zinc-200",
};

function StatusBadge({ status }: { status: TeachingHoursStatus }) {
  const label = status === "UNKNOWN" ? "NOT MARKED" : status;
  return (
    <span
      className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide ${STATUS_STYLES[status]}`}
    >
      {label}
    </span>
  );
}

function SummaryCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-none border border-zinc-200/80 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] px-4 py-3 shadow-sm">
      <div className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">{label}</div>
      <div className="mt-1 text-xl font-semibold text-zinc-900">{value}</div>
      {hint && <div className="mt-0.5 text-[11px] text-zinc-500">{hint}</div>}
    </div>
  );
}

function ClassTableCard({ table }: { table: ClassTable }) {
  return (
    <div className="overflow-hidden rounded-none border border-zinc-200/80 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] shadow-sm">
      <div className="flex flex-col gap-1 border-b border-zinc-100 bg-zinc-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h4 className="text-sm font-semibold text-zinc-900">{table.title}</h4>
          <p className="text-[11px] text-zinc-500">
            {table.records} timetable line{table.records === 1 ? "" : "s"} ·{" "}
            {table.sessions} counted session{table.sessions === 1 ? "" : "s"}
          </p>
        </div>
        <div className="text-left sm:text-right">
          <div className="text-lg font-semibold text-zinc-900">{table.hoursLabel}</div>
          <div className="text-[11px] text-zinc-500">{table.hours} hours</div>
        </div>
      </div>

      {table.rows.length === 0 ? (
        <p className="px-4 py-5 text-xs text-zinc-500">No sessions for this class in the period.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-zinc-100 text-left text-xs">
            <thead className="bg-white text-zinc-500">
              <tr>
                <th className="px-4 py-2 font-medium">Date</th>
                <th className="px-4 py-2 font-medium">Time</th>
                <th className="px-4 py-2 font-medium">Subject</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 text-right font-medium">Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-50">
              {table.rows.map((row) => (
                <tr key={row.sessionId} className={row.counted ? "" : "text-zinc-500"}>
                  <td className="whitespace-nowrap px-4 py-2 text-zinc-800">{row.date}</td>
                  <td className="whitespace-nowrap px-4 py-2 text-zinc-600">{row.timeLabel}</td>
                  <td className="px-4 py-2 text-zinc-800">
                    {row.subjectTitle}
                    {row.substitutedForTeacherName && (
                      <span className="ml-1 text-[10px] text-zinc-500">
                        (cover for {row.substitutedForTeacherName})
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-2 text-right font-medium">
                    {row.counted ? row.hours : "0"}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-zinc-200 bg-zinc-50/60">
              <tr>
                <td className="px-4 py-2 text-[11px] font-semibold text-zinc-600" colSpan={4}>
                  Class subtotal
                </td>
                <td className="px-4 py-2 text-right text-sm font-semibold text-zinc-900">
                  {table.hoursLabel}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}

async function fetchTeachingHours(params: Record<string, string>): Promise<ReportResponse> {
  const search = new URLSearchParams(params);
  const res = await fetch(`/api/teaching-hours/report?${search.toString()}`, {
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.message || `Failed (${res.status})`);
  return json as ReportResponse;
}

type FilterOverrides = Partial<{
  teacherId: string;
  academicYearId: string;
  month: string;
  monthMode: "CALENDAR" | "CUTOFF_26_25";
  levelId: string;
  classId: string;
}>;

type ActiveFilters = {
  teacherId: string;
  academicYearId: string;
  month: string;
  monthMode: "CALENDAR" | "CUTOFF_26_25";
  levelId: string;
  classId: string;
};

function reportParams(filters: ActiveFilters): Record<string, string> {
  const params: Record<string, string> = {
    teacherId: filters.teacherId,
    month: filters.month,
    monthMode: filters.monthMode,
  };
  if (filters.academicYearId) params.academicYearId = filters.academicYearId;
  if (filters.levelId) params.levelId = filters.levelId;
  if (filters.classId) params.classId = filters.classId;
  return params;
}

export function TeachingHoursReportWorkspace() {
  const [meta, setMeta] = useState<MetaResponse | null>(null);
  const [teacherId, setTeacherId] = useState("");
  const [academicYearId, setAcademicYearId] = useState("");
  const [month, setMonth] = useState(() => schoolMonth());
  const [monthMode, setMonthMode] = useState<"CALENDAR" | "CUTOFF_26_25">("CALENDAR");
  const [levelId, setLevelId] = useState("");
  const [classId, setClassId] = useState("");
  const [report, setReport] = useState<ReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<"pdf" | "excel" | null>(null);
  const [error, setError] = useState("");
  const requestSeq = useRef(0);

  useEffect(() => {
    let cancelled = false;
    async function loadMeta() {
      try {
        const res = await fetch("/api/teaching-hours/meta", { cache: "no-store" });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json?.message || `Failed (${res.status})`);
        const data = json as MetaResponse;
        const firstTeacher = data.teachers.find((teacher) => teacher.status !== "ARCHIVED");
        const initialTeacherId = firstTeacher?.id ?? data.teachers[0]?.id ?? "";
        if (cancelled) return;

        setMeta(data);
        setAcademicYearId("");
        setTeacherId(initialTeacherId);

        if (!initialTeacherId) {
          setLoading(false);
          return;
        }
        const seq = ++requestSeq.current;
        const params: Record<string, string> = {
          teacherId: initialTeacherId,
          month: schoolMonth(),
          monthMode: "CALENDAR",
        };
        const dataReport = await fetchTeachingHours(params);
        if (cancelled || seq !== requestSeq.current) return;
        setReport(dataReport);
        setLoading(false);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load report filters.");
          setLoading(false);
        }
      }
    }
    void loadMeta();
    return () => {
      cancelled = true;
    };
  }, []);

  const classOptions = useMemo(() => {
    const classes = meta?.classes ?? [];
    return classes.filter((clazz) => {
      if (levelId && clazz.levelId !== levelId) return false;
      if (academicYearId && clazz.academicYearId && clazz.academicYearId !== academicYearId) {
        return false;
      }
      return true;
    });
  }, [meta, levelId, academicYearId]);

  const applyFilters = useCallback(
    async (overrides: FilterOverrides = {}) => {
      const next = {
        teacherId,
        academicYearId,
        month,
        monthMode,
        levelId,
        classId,
        ...overrides,
      };
      if (!next.teacherId) {
        setReport(null);
        return;
      }
      const seq = ++requestSeq.current;
      setLoading(true);
      setError("");
      try {
        const data = await fetchTeachingHours(reportParams(next));
        if (seq !== requestSeq.current) return;
        setReport(data);
      } catch (err) {
        if (seq !== requestSeq.current) return;
        setReport(null);
        setError(err instanceof Error ? err.message : "Could not load teaching hours.");
      } finally {
        if (seq === requestSeq.current) setLoading(false);
      }
    },
    [teacherId, academicYearId, month, monthMode, levelId, classId],
  );

  const downloadReport = useCallback(
    async (format: "pdf" | "excel") => {
      if (!teacherId) return;
      setExporting(format);
      setError("");
      try {
        const params = reportParams({
          teacherId,
          academicYearId,
          month,
          monthMode,
          levelId,
          classId,
        });
        const res = await fetch(
          `/api/teaching-hours/report/${format}?${new URLSearchParams(params).toString()}`,
          { cache: "no-store" },
        );
        if (!res.ok) {
          const json = await res.json().catch(() => ({}));
          throw new Error(json?.message || `Failed (${res.status})`);
        }
        const blob = await res.blob();
        const disposition = res.headers.get("content-disposition") || "";
        const match = /filename="?([^";]+)"?/.exec(disposition);
        const filename =
          match?.[1] || `teaching-hours.${format === "pdf" ? "pdf" : "xlsx"}`;
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not download the report.");
      } finally {
        setExporting(null);
      }
    },
    [teacherId, academicYearId, month, monthMode, levelId, classId],
  );

  const teacher = report?.teachers[0] ?? null;
  const selectedTeacher = meta?.teachers.find((item) => item.id === teacherId);

  return (
    <div className="space-y-5">
      <section className="rounded-none border border-zinc-200/80 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-sm">
        <div className="flex flex-col gap-3 border-b border-zinc-100 pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-zinc-900">Teaching Hours by Teacher and Class</h2>
          </div>
          <div className="print:hidden flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              disabled={!report || loading}
              className="rounded-none border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Print View
            </button>
            <button
              type="button"
              onClick={() => void downloadReport("pdf")}
              disabled={!report || loading || exporting !== null}
              className="rounded-none border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {exporting === "pdf" ? "Preparing PDF..." : "Download PDF"}
            </button>
            <button
              type="button"
              onClick={() => void downloadReport("excel")}
              disabled={!report || loading || exporting !== null}
              className="rounded-none border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {exporting === "excel" ? "Preparing Excel..." : "Download Excel"}
            </button>
          </div>
          </div>
          <div className="print:hidden flex flex-wrap items-center gap-2">
            <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-wide text-zinc-500">
              Teacher
              <select
                value={teacherId}
                onChange={(event) => {
                  const value = event.target.value;
                  setTeacherId(value);
                  void applyFilters({ teacherId: value });
                }}
                className="min-w-[210px] rounded-none border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-normal text-zinc-900"
              >
                <option value="">Select teacher</option>
                {(meta?.teachers ?? []).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.fullName} ({item.teacherCode})
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-wide text-zinc-500">
              Academic year
              <select
                value={academicYearId}
                onChange={(event) => {
                  const value = event.target.value;
                  setAcademicYearId(value);
                  setClassId("");
                  void applyFilters({ academicYearId: value, classId: "" });
                }}
                className="rounded-none border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-normal text-zinc-900"
              >
                <option value="">All years</option>
                {(meta?.academicYears ?? []).map((year) => (
                  <option key={year.id} value={year.id}>
                    {year.label}
                    {year.isClosed ? " (closed)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-wide text-zinc-500">
              Month
              <input
                type="month"
                value={month}
                onChange={(event) => {
                  const value = event.target.value;
                  setMonth(value);
                  void applyFilters({ month: value });
                }}
                className="rounded-none border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-900"
              />
            </label>
            <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-wide text-zinc-500">
              Month rule
              <select
                value={monthMode}
                onChange={(event) => {
                  const value = event.target.value as "CALENDAR" | "CUTOFF_26_25";
                  setMonthMode(value);
                  void applyFilters({ monthMode: value });
                }}
                className="rounded-none border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-normal text-zinc-900"
              >
                <option value="CALENDAR">Calendar month</option>
                <option value="CUTOFF_26_25">26th - 25th cutoff</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-wide text-zinc-500">
              Level
              <select
                value={levelId}
                onChange={(event) => {
                  const value = event.target.value;
                  setLevelId(value);
                  setClassId("");
                  void applyFilters({ levelId: value, classId: "" });
                }}
                className="rounded-none border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-normal text-zinc-900"
              >
                <option value="">All levels</option>
                {(meta?.levels ?? []).map((level) => (
                  <option key={level.id} value={level.id}>
                    {level.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[10px] font-medium uppercase tracking-wide text-zinc-500">
              Class
              <select
                value={classId}
                onChange={(event) => {
                  const value = event.target.value;
                  setClassId(value);
                  void applyFilters({ classId: value });
                }}
                className="rounded-none border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-normal text-zinc-900"
              >
                <option value="">All classes</option>
                {classOptions.map((clazz) => (
                  <option key={clazz.id} value={clazz.id}>
                    {clazz.title}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {error && (
          <div className="mt-3 rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        {!teacherId && !error && (
          <p className="mt-4 text-sm text-zinc-500">No teacher selected</p>
        )}

        {loading && (
          <p className="mt-4 text-sm text-zinc-500">Loading teaching hours...</p>
        )}

        {!loading && report && (
          <div className="mt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryCard
                label="Selected teacher"
                value={selectedTeacher?.fullName ?? teacher?.teacherName ?? "-"}
                hint={selectedTeacher?.teacherCode ?? teacher?.teacherCode ?? undefined}
              />
              <SummaryCard
                label="Total hours"
                value={teacher?.hoursLabel ?? "0h"}
                hint={`${teacher?.hours ?? 0} decimal hours`}
              />
              <SummaryCard
                label="Class tables"
                value={String(teacher?.tableCount ?? 0)}
                hint={`${teacher?.classCount ?? 0} class${(teacher?.classCount ?? 0) === 1 ? "" : "es"}`}
              />
              <SummaryCard
                label="Period"
                value={`${report.window.from} → ${report.window.to}`}
                hint={
                  report.window.monthMode === "CUTOFF_26_25"
                    ? "26th - 25th cutoff"
                    : "Calendar month"
                }
              />
            </div>

            {(teacher?.hoursByLevel ?? report.summary.hoursByLevel).length > 0 && (
              <div className="flex flex-wrap gap-2">
                {(teacher?.hoursByLevel ?? report.summary.hoursByLevel).map((level) => (
                  <span
                    key={`${level.levelId ?? level.levelTitle}`}
                    className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-[11px] text-zinc-700"
                  >
                    {level.levelTitle}:{" "}
                    <strong className="font-semibold text-zinc-900">
                      {level.sessions} session{level.sessions === 1 ? "" : "s"} · {level.hoursLabel}
                    </strong>
                  </span>
                ))}
              </div>
            )}

            {teacher && teacher.classes.length > 0 ? (
              <div className="space-y-3">
                {teacher.classes.map((table) => (
                  <ClassTableCard key={`${table.title}-${table.classIds.join("-")}`} table={table} />
                ))}
              </div>
            ) : (
              <div className="rounded-none border border-dashed border-zinc-200 bg-zinc-50 px-4 py-8 text-center text-sm text-zinc-500">
                No teaching sessions in this period for the selected teacher.
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
