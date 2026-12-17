"use client";

import React, { useState } from "react";

interface PreviewCounts {
  total: number;
  create: number;
  update?: number;
  skipDuplicate?: number;
  error: number;
}

interface PreviewRow {
  rowNumber: number;
  action: string;
  errors: string[];
  fullName?: string;
  email?: string;
  teacherCode?: string;
  className?: string;
  courseTitle?: string;
  dayOfWeek?: number | null;
  startTime?: string;
  endTime?: string;
  label?: string;
  startDate?: string;
  endDate?: string;
  title?: string;
  classCode?: string;
  courseCode?: string;
  levelTitle?: string;
  uniqueCode?: string;
}

type BulkMode = "teachers" | "timetable" | "years" | "classes" | "courses" | "students";

const MODE_HINTS: Record<BulkMode, string> = {
  teachers: "Columns: Name, Email, Phone, Specialty, Hourly Rate, Teacher Code, Status (.xlsx or .csv)",
  timetable: "Columns: Class (or tab name), Subject, Teacher, Day (Mon–Sun), Start (HH:MM), End (HH:MM), Room",
  years: "Columns: Label, Start Date (YYYY-MM-DD), End Date (YYYY-MM-DD), Is Current, Is Closed",
  classes: "Columns: Class Code, Title, Level, Academic Year",
  courses: "Columns: Course Code, Title, Level",
  students: "Columns: Student ID, Name, Class, Level, Academic Year, Subjects, Phone, Email, Address, Remark, Status",
};

const SAMPLE_CSVS: Record<BulkMode, { filename: string; content: string }> = {
  teachers: {
    filename: "teachers-template.csv",
    content: "Name,Email,Phone,Specialty,Hourly Rate,Teacher Code,Status\nDaw Su,dawsu@hinthar.edu.mm,0912345678,Physics,25000,TCH-0001,ACTIVE\n",
  },
  timetable: {
    filename: "timetable-template.csv",
    content: "Class,Subject,Teacher,Day,Start,End,Room\nK2B,Physics,Daw Su,Mon,09:00,10:30,Room 101\n",
  },
  years: {
    filename: "academic_years-template.csv",
    content: "Label,Start Date,End Date,Is Current,Is Closed\n2026-2027,2026-06-01,2027-03-31,true,false\n",
  },
  classes: {
    filename: "classes-template.csv",
    content: "Class Code,Title,Level,Academic Year\nK2B,K2B,IGCSE O Level,2026-2027\n",
  },
  courses: {
    filename: "courses-template.csv",
    content: "Course Code,Title,Level\nPHY-OL,Physics,IGCSE O Level\n",
  },
  students: {
    filename: "students-template.csv",
    content: "Student ID,Name,Class,Subjects,Address,Guardian,Remark,Status\nHTK-001,May Myat Noe Thwin,K1,\"Biology, Chemistry, Physics\",Yangon,,ACTIVE\n",
  },
};

function formatRowDetails(mode: BulkMode, r: PreviewRow): string {
  switch (mode) {
    case "teachers":
      return `${r.fullName || "-"} (${r.teacherCode || "-"})`;
    case "timetable":
      return `${r.className || "-"} · ${r.courseTitle || "-"} · Day ${r.dayOfWeek ?? "-"} ${r.startTime || ""}-${r.endTime || ""}`;
    case "years":
      return `${r.label || "-"} (${r.startDate || "?"} → ${r.endDate || "?"})`;
    case "classes":
      return `${r.title || "-"} (${r.classCode || "-"}) · ${r.levelTitle || "No level"}`;
    case "courses":
      return `${r.title || "-"} (${r.courseCode || "-"}) · ${r.levelTitle || "No level"}`;
    case "students":
      return `${r.fullName || "-"} (${r.uniqueCode || "-"}) · ${r.className || "No class"}`;
  }
}

export function BulkExcelImportModal({
  open,
  mode,
  endpoint,
  title,
  onClose,
  onImported,
}: {
  open: boolean;
  mode: BulkMode;
  endpoint: string;
  title: string;
  onClose: () => void;
  onImported: (message: string) => void;
}) {
  const [filename, setFilename] = useState("");
  const [contentBase64, setContentBase64] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<{
    counts: PreviewCounts;
    rows: PreviewRow[];
  } | null>(null);

  if (!open) return null;

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setPreview(null);
    setFilename(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === "string" ? reader.result : "";
      setContentBase64(res);
    };
    reader.readAsDataURL(file);
  }

  async function runImport(dryRun: boolean) {
    if (!filename || !contentBase64) {
      setError("Please select an .xlsx or .csv file first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: filename, fileBase64: contentBase64, dryRun }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = Array.isArray(data?.message) ? data.message.join(", ") : data?.message;
        setError(msg || data?.error || "Import failed.");
        return;
      }
      if (dryRun) {
        setPreview({ counts: data.counts, rows: data.rows || [] });
      } else {
        const created = data?.counts?.create ?? 0;
        const updated = data?.counts?.update ?? 0;
        onImported(
          `Imported ${created} created${updated ? `, ${updated} updated` : ""} from ${filename}.`,
        );
        setPreview(null);
        setFilename("");
        setContentBase64("");
        onClose();
      }
    } catch {
      setError("Network error while importing file.");
    } finally {
      setBusy(false);
    }
  }

  function downloadTemplate() {
    const sample = SAMPLE_CSVS[mode];
    const blob = new Blob([sample.content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = sample.filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
          <div>
            <h2 className="text-base font-bold text-zinc-900">{title}</h2>
            <p className="text-xs text-zinc-500 mt-0.5">{MODE_HINTS[mode]}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={downloadTemplate}
              className="rounded-lg border border-zinc-300 px-2.5 py-1 text-xs font-semibold text-[#2E4777] hover:bg-zinc-50"
            >
              Sample CSV
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-semibold text-zinc-600 hover:bg-zinc-100"
            >
              Close
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="file"
            accept=".xlsx,.csv"
            onChange={handleFileChange}
            className="text-xs text-zinc-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#2E4777] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#243960]"
          />
          <button
            type="button"
            disabled={busy || !contentBase64}
            onClick={() => void runImport(true)}
            className="rounded-lg border border-[#2E4777] px-3.5 py-1.5 text-xs font-semibold text-[#2E4777] hover:bg-[#2E4777]/5 disabled:opacity-40"
          >
            {busy ? "Checking..." : "Preview Import"}
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        {preview && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              <span className="rounded-md bg-zinc-100 px-2.5 py-1 text-zinc-700">
                Total: {preview.counts.total}
              </span>
              <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-emerald-700">
                Create: {preview.counts.create}
              </span>
              {preview.counts.update !== undefined && (
                <span className="rounded-md bg-sky-50 px-2.5 py-1 text-sky-700">
                  Update: {preview.counts.update}
                </span>
              )}
              {preview.counts.skipDuplicate !== undefined && (
                <span className="rounded-md bg-amber-50 px-2.5 py-1 text-amber-700">
                  Skip Duplicate: {preview.counts.skipDuplicate}
                </span>
              )}
              <span className="rounded-md bg-red-50 px-2.5 py-1 text-red-700">
                Errors: {preview.counts.error}
              </span>
            </div>

            <div className="max-h-60 overflow-y-auto rounded-xl border border-zinc-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-[11px] uppercase text-zinc-500">
                  <tr>
                    <th className="px-3 py-2">Row</th>
                    <th className="px-3 py-2">Action</th>
                    <th className="px-3 py-2">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {preview.rows.slice(0, 50).map((r, i) => (
                    <tr key={`${r.rowNumber}-${i}`}>
                      <td className="px-3 py-2 font-mono">{r.rowNumber}</td>
                      <td className="px-3 py-2 font-semibold">{r.action}</td>
                      <td className="px-3 py-2">
                        {formatRowDetails(mode, r)}
                        {r.errors.length > 0 && (
                          <div className="text-red-600 font-medium">{r.errors.join(" ")}</div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={
                  busy ||
                  preview.counts.error > 0 ||
                  preview.counts.create + (preview.counts.update ?? 0) === 0
                }
                onClick={() => void runImport(false)}
                className="rounded-lg bg-[#2E4777] px-4 py-2 text-xs font-semibold text-white hover:bg-[#243960] disabled:opacity-40"
              >
                {busy ? "Importing..." : "Confirm & Apply Import"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
