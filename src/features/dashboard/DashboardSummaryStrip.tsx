"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

type AcademicYearOption = {
  id: string;
  label: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  isClosed: boolean;
};

type DashboardResponse = {
  generatedAt: string;
  role: string;
  campusId: string | null;
  academicYears: AcademicYearOption[];
  selectedAcademicYear: AcademicYearOption | null;
  kpis: {
    totalStudents: number;
    frozenStudents: number;
    enrollmentsInYear: number;
    classesInYear: number;
    coursesCount: number;
    teachersCount: number;
    examsInYear: number;
    examMarksInYear: number;
    attendanceRecordsInYear: number;
    attendanceRatePct: number | null;
  };
  finance: {
    invoiceCount: number;
    totalInvoicedMmk: number;
    totalCollectedMmk: number;
    totalOutstandingMmk: number;
  } | null;
  staffAccounts: {
    totalActive: number;
    byRole: Record<string, number>;
  } | null;
  recentEnrollments: {
    id: string;
    studentId: number;
    studentCode: string;
    studentName: string;
    isFrozen: boolean;
    classId: string | null;
    classLabel: string;
    status: string;
    enrolledAt: string;
  }[];
};

function formatMmk(value: number): string {
  return `${Math.round(value).toLocaleString("en-US")} MMK`;
}

export function DashboardSummaryStrip() {
  const [selectedYearId, setSelectedYearId] = useState<string>("");
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const qs = selectedYearId ? `?academicYearId=${encodeURIComponent(selectedYearId)}` : "";
    fetch(`/api/reports/dashboard${qs}`, { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json?.message || `Failed to load dashboard (${res.status})`);
        return json as DashboardResponse;
      })
      .then((json) => {
        if (!active) return;
        setError("");
        setData(json);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not load dashboard summary");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedYearId]);

  const activeYear = data?.selectedAcademicYear ?? null;

  return (
    <section className="rounded-none border border-zinc-200/80 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-zinc-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-zinc-900">Academic Year Overview</h2>
            {activeYear && (
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  activeYear.isClosed
                    ? "bg-zinc-100 text-zinc-700"
                    : activeYear.isCurrent
                      ? "bg-[var(--hinthar-green-light)] text-[var(--hinthar-green)]"
                      : "bg-sky-50 text-sky-700"
                }`}
              >
                {activeYear.isClosed ? "Closed (Read-Only)" : activeYear.isCurrent ? "Active Year" : "Open"}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-zinc-500">
            Live database records scoped to your role{data?.generatedAt ? ` · Updated ${data.generatedAt}` : ""}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="dashboard-year-select" className="text-xs font-medium text-zinc-600">
            Academic Year
          </label>
          <select
            id="dashboard-year-select"
            value={selectedYearId || activeYear?.id || ""}
            onChange={(e) => {
              setLoading(true);
              setError("");
              setSelectedYearId(e.target.value);
            }}
            className="rounded-none border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-900 focus:border-[var(--hinthar-navy)] focus:bg-white focus:outline-none"
          >
            {(data?.academicYears ?? []).map((yr) => (
              <option key={yr.id} value={yr.id}>
                {yr.label}
                {yr.isClosed ? " (Closed)" : yr.isCurrent ? " (Current)" : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-none border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-none bg-zinc-100" />
          ))}
        </div>
      ) : data ? (
        <div className="mt-4 space-y-5">
          {/* Core KPI Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <KpiCard
              label="Total Students"
              value={String(data.kpis.totalStudents)}
              hint={`${data.kpis.frozenStudents} frozen`}
            />
            <KpiCard
              label="Year Enrollments"
              value={String(data.kpis.enrollmentsInYear)}
              hint={`${data.kpis.classesInYear} classes`}
            />
            <KpiCard
              label="Attendance Rate"
              value={data.kpis.attendanceRatePct !== null ? `${data.kpis.attendanceRatePct}%` : "N/A"}
              hint={`${data.kpis.attendanceRecordsInYear.toLocaleString("en-US")} records`}
            />
            <KpiCard
              label="Exams & Marks"
              value={String(data.kpis.examsInYear)}
              hint={`${data.kpis.examMarksInYear.toLocaleString("en-US")} marks saved`}
            />
            <KpiCard
              label="Subjects / Teachers"
              value={`${data.kpis.coursesCount} / ${data.kpis.teachersCount}`}
              hint="Active catalog"
            />
          </div>

          {/* Finance Row (only visible to SUPER_ADMIN, ADMIN, FINANCE_ADMIN) */}
          {data.finance && (
            <div className="grid grid-cols-1 gap-3 rounded-none border border-emerald-100 bg-emerald-50/40 p-3.5 sm:grid-cols-3">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-emerald-700">Invoiced (Year)</p>
                <p className="mt-1 text-sm font-semibold text-zinc-900">{formatMmk(data.finance.totalInvoicedMmk)}</p>
                <p className="text-[11px] text-zinc-500">{data.finance.invoiceCount} invoices</p>
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-emerald-700">Collected</p>
                <p className="mt-1 text-sm font-semibold text-emerald-800">{formatMmk(data.finance.totalCollectedMmk)}</p>
                <p className="text-[11px] text-zinc-500">Append-only payments</p>
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-amber-700">Outstanding</p>
                <p className="mt-1 text-sm font-semibold text-amber-800">{formatMmk(data.finance.totalOutstandingMmk)}</p>
                <p className="text-[11px] text-zinc-500">Remaining balance</p>
              </div>
            </div>
          )}

          {/* Staff Account Summary (SUPER_ADMIN only — no HR module) */}
          {data.staffAccounts && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-none border border-zinc-200/80 bg-zinc-50/70 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-700">
                <span className="font-semibold text-zinc-900">
                  Active Staff Accounts: {data.staffAccounts.totalActive}
                </span>
                {Object.entries(data.staffAccounts.byRole).map(([role, count]) => (
                  <span
                    key={role}
                    className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-zinc-700 ring-1 ring-zinc-200"
                  >
                    {role}: {count}
                  </span>
                ))}
              </div>
              <Link
                href="/staff-accounts"
                className="text-xs font-medium text-[var(--hinthar-navy)] hover:underline"
              >
                Manage Staff Accounts →
              </Link>
            </div>
          )}

          {/* Recent Yearly Enrollments Table */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                Recent Enrollments ({activeYear?.label || "All Years"})
              </h3>
              <span className="text-[11px] text-zinc-400">Open a student to export yearly PDF</span>
            </div>
            {data.recentEnrollments.length === 0 ? (
              <p className="rounded-none border border-dashed border-zinc-200 px-3 py-4 text-center text-xs text-zinc-500">
                No enrollment records found for this academic year.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-none border border-zinc-200/80">
                <table className="min-w-full divide-y divide-zinc-200 text-left text-xs">
                  <thead className="bg-zinc-50 text-zinc-600">
                    <tr>
                      <th className="px-3 py-2 font-medium">Code</th>
                      <th className="px-3 py-2 font-medium">Student</th>
                      <th className="px-3 py-2 font-medium">Class</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                      <th className="px-3 py-2 font-medium text-right">Record</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 bg-white">
                    {data.recentEnrollments.map((row) => (
                      <tr key={row.id} className="hover:bg-zinc-50/70">
                        <td className="px-3 py-2 font-mono text-[11px] text-zinc-600">{row.studentCode}</td>
                        <td className="px-3 py-2 font-medium text-zinc-900">{row.studentName}</td>
                        <td className="px-3 py-2 text-zinc-600">{row.classLabel}</td>
                        <td className="px-3 py-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                              row.isFrozen
                                ? "bg-sky-50 text-sky-700"
                                : "bg-[var(--hinthar-green-light)] text-[var(--hinthar-green)]"
                            }`}
                          >
                            {row.isFrozen ? "FROZEN" : row.status}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right">
                          <Link
                            href={`/students/${row.studentId}`}
                            className="font-medium text-[var(--hinthar-navy)] hover:underline"
                          >
                            View / PDF
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function KpiCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-none border border-zinc-200/80 bg-zinc-50/50 px-3.5 py-3">
      <p className="text-[11px] font-medium text-zinc-500">{label}</p>
      <p className="mt-1 text-xl font-semibold tracking-tight text-zinc-900">{value}</p>
      <p className="mt-0.5 text-[11px] text-zinc-500">{hint}</p>
    </div>
  );
}
