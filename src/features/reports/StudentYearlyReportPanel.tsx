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
  subjects: { courseId: string; courseCode: string; title: string; status: string }[];
  examResults: {
    examId: string;
    examTitle: string;
    examDate: string;
    courseTitle: string | null;
    obtainedMarks: number;
    maxMarks: number;
    gradeLabel: string;
  }[];
  finance: {
    totalInvoicedMmk: number;
    totalPaidMmk: number;
    outstandingMmk: number;
    invoices: { invoiceNo: string; title: string; totalMmk: number; paidMmk: number; status: string }[];
  } | null;
};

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
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState<"" | "student" | "class">("");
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

  async function handleDownload(kind: "student" | "class") {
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
          : `/api/reports/academic-years/${encodeURIComponent(yearId)}/classes/${encodeURIComponent(classId)}/pdf`;
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.message || `PDF export failed (${res.status})`);
      }
      const blob = await res.blob();
      const cd = res.headers.get("content-disposition") || "";
      const match = cd.match(/filename="?([^"]+)"?/i);
      const filename =
        match?.[1] || (kind === "student" ? `student-${studentId}-record.pdf` : "class-roster.pdf");

      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to export PDF.");
    } finally {
      setExporting("");
    }
  }

  return (
    <section className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-1 border-b border-zinc-100 pb-3">
        <h3 className="text-sm font-semibold text-zinc-900">Yearly Academic Record & PDF Export</h3>
        <p className="text-xs text-zinc-500">
          Preview or export a snapshot-stamped PDF for <strong>{studentName}</strong> per academic year and class.
        </p>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-[11px] font-medium text-zinc-600">Academic Year</label>
          <select
            value={yearId}
            onChange={(e) => setYearId(e.target.value)}
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-[#007AFF] focus:bg-white focus:outline-none"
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
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-[#007AFF] focus:bg-white focus:outline-none"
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
            {loading ? "Loading..." : "Preview Record"}
          </button>
        </div>

        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => handleDownload("student")}
            disabled={Boolean(exporting) || !yearId || !classId}
            className="flex-1 rounded-lg bg-[#007AFF] px-3 py-2 text-xs font-medium text-white hover:bg-[#0066D6] disabled:opacity-50"
          >
            {exporting === "student" ? "Exporting..." : "Export PDF"}
          </button>
          <button
            type="button"
            onClick={() => handleDownload("class")}
            disabled={Boolean(exporting) || !yearId || !classId}
            title="Download full class roster PDF for the selected year and class"
            className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
          >
            {exporting === "class" ? "..." : "Class PDF"}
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
            <span>Snapshot: {record.snapshot.generatedAt}</span>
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
        </div>
      )}
    </section>
  );
}
