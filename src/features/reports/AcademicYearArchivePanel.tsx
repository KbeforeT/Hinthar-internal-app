"use client";

import React, { useState } from "react";

type YearArchivePayload = {
  snapshot: {
    generatedAt: string;
    academicYearStatus: string;
  };
  academicYear: {
    id: string;
    label: string;
    startDate: string;
    endDate: string;
    isClosed: boolean;
  };
  summary: {
    classCount: number;
    studentCount: number;
    activeStudentCount?: number;
    frozenStudentCount?: number;
    teacherCount: number;
    examCount: number;
    studentAttendanceRecords: number;
    studentAttendanceRatePct: number | null;
    teacherSessionsTotal: number;
    teacherPresent: number;
    teacherLeave: number;
    teacherAbsent: number;
  };
  teachers: {
    teacherId: string;
    teacherCode: string;
    fullName: string;
    sessionsCount: number;
    present: number;
    leave: number;
    absent: number;
    hoursTaught: number;
  }[];
  classes: {
    id: string;
    classCode: string;
    title: string;
    enrolledCount: number;
    scheduleCount: number;
  }[];
  finance: {
    invoiceCount: number;
    totalInvoicedMmk: number;
    totalCollectedMmk: number;
    totalOutstandingMmk: number;
  } | null;
};

interface Props {
  academicYearId: string;
  academicYearLabel: string;
  isClosed?: boolean;
}

export function AcademicYearArchivePanel({
  academicYearId,
  academicYearLabel,
  isClosed,
}: Props) {
  const [archive, setArchive] = useState<YearArchivePayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState<"" | "pdf" | "csv" | "snapshot">("");
  const [snapshotMsg, setSnapshotMsg] = useState("");
  const [error, setError] = useState("");

  async function handleLoad() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/reports/academic-years/${encodeURIComponent(academicYearId)}/archive`,
        { cache: "no-store" },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || `Failed to load archive (${res.status})`);
      setArchive(data as YearArchivePayload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load academic year archive.");
    } finally {
      setLoading(false);
    }
  }

  async function handleExport(kind: "pdf" | "csv") {
    setExporting(kind);
    setError("");
    try {
      const res = await fetch(
        `/api/reports/academic-years/${encodeURIComponent(academicYearId)}/archive/${kind}`,
        { cache: "no-store" },
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.message || `Export failed (${res.status})`);
      }
      const blob = await res.blob();
      const cd = res.headers.get("content-disposition") || "";
      const match = cd.match(/filename="?([^"]+)"?/i);
      const filename = match?.[1] || `academic-year-archive_${academicYearLabel}.${kind}`;
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setExporting("");
    }
  }

  async function handleFreezeSnapshot() {
    setExporting("snapshot");
    setError("");
    setSnapshotMsg("");
    try {
      const res = await fetch(
        `/api/reports/snapshots/academic-year/${encodeURIComponent(academicYearId)}`,
        { method: "POST" },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || `Snapshot failed (${res.status})`);
      setSnapshotMsg(`Snapshot saved (SHA-256: ${String(data.sha256Hash || "").slice(0, 12)}...)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Snapshot creation failed.");
    } finally {
      setExporting("");
    }
  }

  return (
    <section className="mt-6 rounded-none border border-zinc-200/80 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-zinc-100 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-zinc-900">
              Full Academic Year Archive — {academicYearLabel}
            </h3>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                isClosed ? "bg-zinc-100 text-zinc-700" : "bg-[var(--hinthar-green-light)] text-[var(--hinthar-green)]"
              }`}
            >
              {isClosed ? "CLOSED (READ-ONLY)" : "ACTIVE / OPEN"}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-zinc-500">
            View or export all classes, students, teachers (deduplicated combined-class hours), attendance, exams, and finance for this year.
            <span className="ml-1 text-zinc-400">(PDF supports Latin text only; use CSV for Myanmar/Unicode.)</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleLoad}
            disabled={loading}
            className="rounded-none border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Load Archive"}
          </button>
          <button
            type="button"
            onClick={() => handleExport("pdf")}
            disabled={Boolean(exporting)}
            className="rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--hinthar-navy-hover)] disabled:opacity-50"
          >
            {exporting === "pdf" ? "Exporting..." : "Export Year PDF"}
          </button>
          <button
            type="button"
            onClick={() => handleExport("csv")}
            disabled={Boolean(exporting)}
            className="rounded-none border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
          >
            {exporting === "csv" ? "..." : "Year CSV"}
          </button>
          <button
            type="button"
            onClick={handleFreezeSnapshot}
            disabled={Boolean(exporting)}
            title="Store an immutable SHA-256 hashed snapshot in PostgreSQL"
            className="rounded-none border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
          >
            {exporting === "snapshot" ? "Saving..." : "Freeze Snapshot"}
          </button>
        </div>
      </div>

      {snapshotMsg && (
        <div className="mt-3 rounded-none border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] px-3 py-2 text-xs text-emerald-800">
          {snapshotMsg}
        </div>
      )}

      {error && (
        <div className="mt-3 rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {archive && archive.academicYear.id === academicYearId && (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Classes" value={String(archive.summary.classCount)} />
            <Stat
              label="Enrolled Students"
              value={String(archive.summary.studentCount)}
              hint={`${archive.summary.activeStudentCount ?? archive.summary.studentCount} active · ${archive.summary.frozenStudentCount ?? 0} frozen`}
            />
            <Stat
              label="Student Attendance"
              value={
                archive.summary.studentAttendanceRatePct !== null
                  ? `${archive.summary.studentAttendanceRatePct}%`
                  : "N/A"
              }
              hint={`${archive.summary.studentAttendanceRecords} records`}
            />
            <Stat
              label="Teachers / Sessions"
              value={`${archive.summary.teacherCount} / ${archive.summary.teacherSessionsTotal}`}
              hint={`${archive.summary.teacherPresent} present · ${archive.summary.teacherAbsent} absent`}
            />
          </div>

          {archive.finance && (
            <div className="grid grid-cols-1 gap-3 rounded-none border border-emerald-100 bg-emerald-50/40 p-3 sm:grid-cols-3 text-xs">
              <div>
                <p className="text-[11px] font-medium text-emerald-700">Invoiced</p>
                <p className="font-semibold text-zinc-900">
                  {Math.round(archive.finance.totalInvoicedMmk).toLocaleString("en-US")} MMK
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-emerald-700">Collected</p>
                <p className="font-semibold text-emerald-800">
                  {Math.round(archive.finance.totalCollectedMmk).toLocaleString("en-US")} MMK
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-amber-700">Outstanding</p>
                <p className="font-semibold text-amber-800">
                  {Math.round(archive.finance.totalOutstandingMmk).toLocaleString("en-US")} MMK
                </p>
              </div>
            </div>
          )}

          {archive.teachers.length > 0 && (
            <div className="overflow-x-auto rounded-none border border-zinc-200/80">
              <table className="min-w-full divide-y divide-zinc-200 text-left text-xs">
                <thead className="bg-zinc-50 text-zinc-600">
                  <tr>
                    <th className="px-3 py-2 font-medium">Teacher</th>
                    <th className="px-3 py-2 font-medium text-right">Sessions</th>
                    <th className="px-3 py-2 font-medium text-right">Present</th>
                    <th className="px-3 py-2 font-medium text-right">Leave</th>
                    <th className="px-3 py-2 font-medium text-right">Absent</th>
                    <th className="px-3 py-2 font-medium text-right">Hours</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 bg-white">
                  {archive.teachers.map((t) => (
                    <tr key={t.teacherId}>
                      <td className="px-3 py-2 font-medium text-zinc-900">
                        {t.fullName} <span className="font-mono text-[10px] text-zinc-400">{t.teacherCode}</span>
                      </td>
                      <td className="px-3 py-2 text-right text-zinc-700">{t.sessionsCount}</td>
                      <td className="px-3 py-2 text-right text-emerald-700">{t.present}</td>
                      <td className="px-3 py-2 text-right text-amber-700">{t.leave}</td>
                      <td className="px-3 py-2 text-right text-red-700">{t.absent}</td>
                      <td className="px-3 py-2 text-right font-medium text-zinc-900">{t.hoursTaught}h</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-none border border-zinc-200/80 bg-zinc-50/50 px-3 py-2.5">
      <p className="text-[11px] text-zinc-500">{label}</p>
      <p className="mt-0.5 text-lg font-semibold text-zinc-900">{value}</p>
      {hint && <p className="text-[10px] text-zinc-500">{hint}</p>}
    </div>
  );
}
