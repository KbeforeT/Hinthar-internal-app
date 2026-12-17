"use client";

import React, { useEffect, useMemo, useState } from "react";

type YearOption = {
  id: string;
  label: string;
  isCurrent?: boolean;
  isClosed?: boolean;
};

type ClassOption = {
  id: string;
  classCode?: string;
  title: string;
  academicYearId?: string | null;
};

type StudentEnrollmentRef = {
  academicYearId: string;
  classGroup?: { id: string; title: string } | null;
  academicYear?: { id: string; label: string; isClosed?: boolean } | null;
};

type YearlyRecordPayload = {
  snapshot: {
    generatedAt: string;
    generatedBy: string;
    academicYearStatus: string;
  };
  attendance: {
    totalSessions: number;
    present: number;
    late: number;
    leave: number;
    absent: number;
    attendanceRatePct: number | null;
  };
  attendanceRows?: {
    id: string;
    date: string;
    startTime: string;
    endTime: string;
    courseTitle: string | null;
    courseCode: string | null;
    status: string;
    note: string;
    markedBy: string;
  }[];
  checkInRows?: {
    id: number;
    date: string;
    checkInType: string;
    timestamp: string;
  }[];
  subjects: { courseId: string; courseCode: string; title: string; status: string }[];
  examResults: {
    examId: string;
    examTitle: string;
    examDate: string;
    courseTitle: string | null;
    obtainedMarks: number;
    maxMarks: number;
    gradeLabel: string;
    enteredBy?: string;
  }[];
  finance: {
    totalInvoicedMmk: number;
    totalPaidMmk: number;
    outstandingMmk: number;
    invoices: { invoiceNo: string; title: string; totalMmk: number; paidMmk: number; status: string }[];
    payments?: {
      invoiceNo: string;
      amountMmk: number;
      method: string;
      reference: string | null;
      recordedBy: string | null;
      paidAt: string;
    }[];
  } | null;
};

type DetailTab = "attendance" | "checkins" | "exams" | "subjects" | "payments";

interface Props {
  studentId: number;
  studentName: string;
  defaultAcademicYearId?: string | null;
  enrollments?: { classId: string; classGroup?: { id: string; title: string; classCode: string } | null }[];
  studentEnrollments?: StudentEnrollmentRef[];
}

export function StudentYearlyReportPanel({
  studentId,
  studentName,
  defaultAcademicYearId,
  enrollments = [],
  studentEnrollments = [],
}: Props) {
  const [years, setYears] = useState<YearOption[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [yearId, setYearId] = useState<string>(defaultAcademicYearId || "");
  const [classId, setClassId] = useState<string>(
    studentEnrollments[0]?.classGroup?.id || enrollments[0]?.classId || "",
  );
  const [record, setRecord] = useState<YearlyRecordPayload | null>(null);
  const [tab, setTab] = useState<DetailTab>("attendance");
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState<"" | "student" | "class" | "csv">("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/academics/years", { cache: "no-store" }).then((r) => (r.ok ? r.json() : [])),
      fetch("/api/classes", { cache: "no-store" }).then((r) => (r.ok ? r.json() : {})),
    ])
      .then(([yrRes, clsRes]) => {
        if (!active) return;
        const clsPayload = clsRes as { classes?: ClassOption[]; results?: ClassOption[] } | null;
        const yrPayload = yrRes as { years?: YearOption[] } | null;
        const yrList: YearOption[] = Array.isArray(yrRes) ? yrRes : yrPayload?.years || [];
        const clsList: ClassOption[] = Array.isArray(clsRes)
          ? clsRes
          : clsPayload?.classes || clsPayload?.results || [];
        setYears(yrList);
        setClasses(clsList);
        if (!yearId && yrList.length > 0) {
          const current = yrList.find((y) => y.isCurrent) || yrList[0];
          setYearId(current.id);
        }
        if (!classId && clsList.length > 0) {
          setClassId(enrollments[0]?.classId || clsList[0].id);
        }
      })
      .catch(() => {
        // Ignore lookup error cleanly
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredClasses = useMemo(() => {
    const byYear = classes.filter((c) => !c.academicYearId || c.academicYearId === yearId);
    return byYear.length > 0 ? byYear : classes;
  }, [classes, yearId]);

  async function handlePreview() {
    if (!yearId || !classId) {
      setError("Please select both an Academic Year and a Class.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/reports/academic-years/${encodeURIComponent(yearId)}/classes/${encodeURIComponent(classId)}/students/${studentId}`,
        { cache: "no-store" },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || `Failed to load record (${res.status})`);
      setRecord(data as YearlyRecordPayload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load yearly record.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDownload(kind: "student" | "class" | "csv") {
    if (!yearId || !classId) {
      setError("Please select both an Academic Year and a Class.");
      return;
    }
    setExporting(kind);
    setError("");
    try {
      const url =
        kind === "student"
          ? `/api/reports/academic-years/${encodeURIComponent(yearId)}/classes/${encodeURIComponent(classId)}/students/${studentId}/pdf`
          : kind === "csv"
            ? `/api/reports/academic-years/${encodeURIComponent(yearId)}/classes/${encodeURIComponent(classId)}/students/${studentId}/attendance/csv`
            : `/api/reports/academic-years/${encodeURIComponent(yearId)}/classes/${encodeURIComponent(classId)}/pdf`;
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.message || `Export failed (${res.status})`);
      }
      const blob = await res.blob();
      const cd = res.headers.get("content-disposition") || "";
      const match = cd.match(/filename="?([^"]+)"?/i);
      const filename =
        match?.[1] ||
        (kind === "student"
          ? `student-${studentId}-record.pdf`
          : kind === "csv"
            ? `student-${studentId}-attendance.csv`
            : "class-roster.pdf");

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

  const attendanceRows = record?.attendanceRows ?? [];
  const checkInRows = record?.checkInRows ?? [];
  const payments = record?.finance?.payments ?? [];

  return (
    <section className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-1 border-b border-zinc-100 pb-3">
        <h3 className="text-sm font-semibold text-zinc-900">
          Yearly Academic Record (Full Detail) &amp; PDF / CSV Export
        </h3>
        <p className="text-xs text-zinc-500">
          Preview or export traceable row-level records for <strong>{studentName}</strong> per academic year and class.{" "}
          <span className="text-zinc-400">(PDF exports are Latin-only; use CSV for Myanmar/Unicode text.)</span>
        </p>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-[11px] font-medium text-zinc-600">Academic Year</label>
          <select
            value={yearId}
            onChange={(e) => setYearId(e.target.value)}
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-[#2E4777] focus:bg-white focus:outline-none"
          >
            <option value="">Select year...</option>
            {years.map((y) => (
              <option key={y.id} value={y.id}>
                {y.label}
                {y.isClosed ? " (Closed)" : y.isCurrent ? " (Active)" : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-zinc-600">Class</label>
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-[#2E4777] focus:bg-white focus:outline-none"
          >
            <option value="">Select class...</option>
            {filteredClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.classCode ? `${c.classCode} — ${c.title}` : c.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end">
          <button
            type="button"
            onClick={handlePreview}
            disabled={loading || !yearId || !classId}
            className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Preview Detail"}
          </button>
        </div>

        <div className="flex items-end gap-1.5">
          <button
            type="button"
            onClick={() => handleDownload("student")}
            disabled={Boolean(exporting) || !yearId || !classId}
            className="flex-1 rounded-lg bg-[#2E4777] px-3 py-2 text-xs font-medium text-white hover:bg-[#243960] disabled:opacity-50"
          >
            {exporting === "student" ? "..." : "PDF"}
          </button>
          <button
            type="button"
            onClick={() => handleDownload("csv")}
            disabled={Boolean(exporting) || !yearId || !classId}
            title="Download Excel-friendly UTF-8 CSV attendance log"
            className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
          >
            {exporting === "csv" ? "..." : "CSV"}
          </button>
          <button
            type="button"
            onClick={() => handleDownload("class")}
            disabled={Boolean(exporting) || !yearId || !classId}
            title="Download full class roster PDF"
            className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
          >
            {exporting === "class" ? "..." : "Class"}
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {record && (
        <div className="mt-4 space-y-3 rounded-xl border border-zinc-100 bg-zinc-50/60 p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
            <span>Snapshot: {record.snapshot.generatedAt} · By {record.snapshot.generatedBy}</span>
            <span className="rounded-full bg-white px-2 py-0.5 font-medium text-zinc-700 ring-1 ring-zinc-200">
              Year {record.snapshot.academicYearStatus}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg bg-white p-2.5 ring-1 ring-zinc-200/70">
              <p className="text-[11px] text-zinc-500">Attendance</p>
              <p className="font-semibold text-zinc-900">
                {record.attendance.attendanceRatePct !== null
                  ? `${record.attendance.attendanceRatePct}%`
                  : "N/A"}
              </p>
              <p className="text-[10px] text-zinc-400">{record.attendance.totalSessions} sessions</p>
            </div>
            <div className="rounded-lg bg-white p-2.5 ring-1 ring-zinc-200/70">
              <p className="text-[11px] text-zinc-500">Subjects</p>
              <p className="font-semibold text-zinc-900">{record.subjects.length}</p>
              <p className="text-[10px] text-zinc-400">Enrolled courses</p>
            </div>
            <div className="rounded-lg bg-white p-2.5 ring-1 ring-zinc-200/70">
              <p className="text-[11px] text-zinc-500">Exam Results</p>
              <p className="font-semibold text-zinc-900">{record.examResults.length}</p>
              <p className="text-[10px] text-zinc-400">Recorded marks</p>
            </div>
            {record.finance && (
              <div className="rounded-lg bg-white p-2.5 ring-1 ring-emerald-200/70">
                <p className="text-[11px] text-emerald-700">Fee Balance</p>
                <p className="font-semibold text-zinc-900">
                  {Math.round(record.finance.outstandingMmk).toLocaleString("en-US")} MMK
                </p>
                <p className="text-[10px] text-zinc-400">
                  Paid {Math.round(record.finance.totalPaidMmk).toLocaleString("en-US")} MMK
                </p>
              </div>
            )}
          </div>

          {/* Detail Tabs */}
          <div className="flex flex-wrap gap-1 border-b border-zinc-200 pt-2">
            {(
              [
                ["attendance", `Attendance Log (${attendanceRows.length})`],
                ["checkins", `Gate Check-Ins (${checkInRows.length})`],
                ["exams", `Exams (${record.examResults.length})`],
                ["subjects", `Subjects (${record.subjects.length})`],
                ...(record.finance ? [["payments", `Payments (${payments.length})`]] : []),
              ] as [DetailTab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`rounded-t-lg px-3 py-1.5 text-[11px] font-medium ${
                  tab === key
                    ? "bg-white text-[#2E4777] ring-1 ring-b-0 ring-zinc-200"
                    : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="max-h-64 overflow-auto rounded-lg bg-white ring-1 ring-zinc-200/70">
            {tab === "attendance" && (
              <table className="min-w-full divide-y divide-zinc-100 text-left text-[11px]">
                <thead className="sticky top-0 bg-zinc-50 text-zinc-600">
                  <tr>
                    <th className="px-3 py-1.5 font-medium">Date</th>
                    <th className="px-3 py-1.5 font-medium">Time</th>
                    <th className="px-3 py-1.5 font-medium">Subject</th>
                    <th className="px-3 py-1.5 font-medium">Status</th>
                    <th className="px-3 py-1.5 font-medium">Marked By</th>
                    <th className="px-3 py-1.5 font-medium">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {attendanceRows.length === 0 ? (
                    <tr><td colSpan={6} className="px-3 py-4 text-center text-zinc-400">No session attendance rows.</td></tr>
                  ) : attendanceRows.map((r) => (
                    <tr key={r.id}>
                      <td className="px-3 py-1.5 font-mono">{r.date}</td>
                      <td className="px-3 py-1.5 font-mono">{r.startTime}-{r.endTime}</td>
                      <td className="px-3 py-1.5">{r.courseTitle || r.courseCode || "-"}</td>
                      <td className="px-3 py-1.5 font-medium">{r.status}</td>
                      <td className="px-3 py-1.5 text-zinc-500">{r.markedBy}</td>
                      <td className="px-3 py-1.5 text-zinc-500">{r.note || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {tab === "checkins" && (
              <table className="min-w-full divide-y divide-zinc-100 text-left text-[11px]">
                <thead className="sticky top-0 bg-zinc-50 text-zinc-600">
                  <tr>
                    <th className="px-3 py-1.5 font-medium">Date</th>
                    <th className="px-3 py-1.5 font-medium">Type</th>
                    <th className="px-3 py-1.5 font-medium">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {checkInRows.length === 0 ? (
                    <tr><td colSpan={3} className="px-3 py-4 text-center text-zinc-400">No gate check-ins inside this year.</td></tr>
                  ) : checkInRows.map((c) => (
                    <tr key={c.id}>
                      <td className="px-3 py-1.5 font-mono">{c.date}</td>
                      <td className="px-3 py-1.5 uppercase">{c.checkInType}</td>
                      <td className="px-3 py-1.5 text-zinc-500">{new Date(c.timestamp).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {tab === "exams" && (
              <table className="min-w-full divide-y divide-zinc-100 text-left text-[11px]">
                <thead className="sticky top-0 bg-zinc-50 text-zinc-600">
                  <tr>
                    <th className="px-3 py-1.5 font-medium">Exam</th>
                    <th className="px-3 py-1.5 font-medium">Subject</th>
                    <th className="px-3 py-1.5 font-medium">Date</th>
                    <th className="px-3 py-1.5 font-medium">Score</th>
                    <th className="px-3 py-1.5 font-medium">Grade</th>
                    <th className="px-3 py-1.5 font-medium">Entered By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {record.examResults.length === 0 ? (
                    <tr><td colSpan={6} className="px-3 py-4 text-center text-zinc-400">No exam marks recorded.</td></tr>
                  ) : record.examResults.map((e) => (
                    <tr key={e.examId}>
                      <td className="px-3 py-1.5 font-medium">{e.examTitle}</td>
                      <td className="px-3 py-1.5">{e.courseTitle || "-"}</td>
                      <td className="px-3 py-1.5 font-mono">{e.examDate}</td>
                      <td className="px-3 py-1.5">{e.obtainedMarks} / {e.maxMarks}</td>
                      <td className="px-3 py-1.5 font-semibold">{e.gradeLabel}</td>
                      <td className="px-3 py-1.5 text-zinc-500">{e.enteredBy || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {tab === "subjects" && (
              <table className="min-w-full divide-y divide-zinc-100 text-left text-[11px]">
                <thead className="sticky top-0 bg-zinc-50 text-zinc-600">
                  <tr>
                    <th className="px-3 py-1.5 font-medium">Code</th>
                    <th className="px-3 py-1.5 font-medium">Subject</th>
                    <th className="px-3 py-1.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {record.subjects.length === 0 ? (
                    <tr><td colSpan={3} className="px-3 py-4 text-center text-zinc-400">No subjects enrolled.</td></tr>
                  ) : record.subjects.map((s) => (
                    <tr key={s.courseId}>
                      <td className="px-3 py-1.5 font-mono">{s.courseCode}</td>
                      <td className="px-3 py-1.5 font-medium">{s.title}</td>
                      <td className="px-3 py-1.5">{s.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {tab === "payments" && record.finance && (
              <table className="min-w-full divide-y divide-zinc-100 text-left text-[11px]">
                <thead className="sticky top-0 bg-zinc-50 text-zinc-600">
                  <tr>
                    <th className="px-3 py-1.5 font-medium">Invoice</th>
                    <th className="px-3 py-1.5 font-medium">Amount</th>
                    <th className="px-3 py-1.5 font-medium">Method</th>
                    <th className="px-3 py-1.5 font-medium">Ref</th>
                    <th className="px-3 py-1.5 font-medium">Recorded By</th>
                    <th className="px-3 py-1.5 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {payments.length === 0 ? (
                    <tr><td colSpan={6} className="px-3 py-4 text-center text-zinc-400">No payment transactions recorded.</td></tr>
                  ) : payments.map((p, idx) => (
                    <tr key={`${p.invoiceNo}-${idx}`}>
                      <td className="px-3 py-1.5 font-mono">{p.invoiceNo}</td>
                      <td className="px-3 py-1.5 font-semibold">{Math.round(p.amountMmk).toLocaleString("en-US")} MMK</td>
                      <td className="px-3 py-1.5">{p.method}</td>
                      <td className="px-3 py-1.5">{p.reference || "-"}</td>
                      <td className="px-3 py-1.5 text-zinc-500">{p.recordedBy || "-"}</td>
                      <td className="px-3 py-1.5 font-mono">{String(p.paidAt).slice(0, 10)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
