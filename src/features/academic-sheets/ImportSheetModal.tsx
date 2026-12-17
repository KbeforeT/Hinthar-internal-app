"use client";

import React, { useState } from "react";

interface PreviewRow {
  sourceTab: string;
  rowNumber: number;
  seatNo: number | null;
  action: "CREATE_STUDENT" | "MATCHED_BY_CODE" | "MATCHED_BY_NAME" | "ERROR";
  studentCode: string;
  studentName: string;
  className: string;
  matchedSubjects: Array<{ courseId: string; courseCode: string; title: string }>;
  unknownSubjects: string[];
  address: string;
  remark: string;
  status: "ACTIVE" | "INACTIVE";
  errors: string[];
  warnings: string[];
}

interface PreviewResponse {
  committed: boolean;
  summary: {
    totalRows: number;
    validRows: number;
    newStudents: number;
    matchedByCode: number;
    matchedByName: number;
    duplicateCount: number;
    errorCount: number;
    warningCount: number;
    createdStudents?: number;
    updatedStudents?: number;
    upsertedEnrollments?: number;
  };
  duplicates: Array<{
    rowNumber: number;
    studentCode: string;
    studentName: string;
    message: string;
  }>;
  errors: Array<{ rowNumber: number; message: string }>;
  rows: PreviewRow[];
}

interface Props {
  academicYearId: string;
  academicYearLabel: string;
  classNames: string[];
  onClose: () => void;
  onImported: (msg: string) => void;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function ImportSheetModal({
  academicYearId,
  academicYearLabel,
  classNames,
  onClose,
  onImported,
}: Props) {
  const [fileName, setFileName] = useState<string>("");
  const [fileBase64, setFileBase64] = useState<string>("");
  const [csvText, setCsvText] = useState<string>("");
  const [defaultClassName, setDefaultClassName] = useState<string>("");
  const [codePrefix, setCodePrefix] = useState<string>(
    academicYearLabel.includes("L") ? "HTL" : "HTS",
  );
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [busy, setBusy] = useState<"" | "preview" | "commit">("");
  const [error, setError] = useState<string>("");

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setPreview(null);
    setError("");
    if (!file) return;
    setFileName(file.name);
    if (file.name.toLowerCase().endsWith(".csv")) {
      const text = await file.text();
      setCsvText(text);
      setFileBase64("");
    } else {
      const buf = await file.arrayBuffer();
      setFileBase64(arrayBufferToBase64(buf));
      setCsvText("");
    }
  }

  async function runImport(dryRun: boolean) {
    if (!fileBase64 && !csvText.trim()) {
      setError("Upload an .xlsx / .csv file or paste CSV rows first.");
      return;
    }
    setBusy(dryRun ? "preview" : "commit");
    setError("");
    try {
      const res = await fetch(
        `/api/academics/years/${encodeURIComponent(academicYearId)}/import`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileName: fileName || "pasted-sheet.csv",
            fileBase64: fileBase64 || undefined,
            csvText: csvText.trim() || undefined,
            defaultClassName: defaultClassName || undefined,
            codePrefix: codePrefix.trim() || undefined,
            dryRun,
          }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || `Import failed (${res.status})`);
        return;
      }
      const typed = data as PreviewResponse;
      setPreview(typed);
      if (!dryRun && typed.committed) {
        onImported(
          `Imported ${typed.summary.upsertedEnrollments ?? typed.summary.validRows} enrollment(s) (${typed.summary.createdStudents ?? 0} new students, ${typed.summary.updatedStudents ?? 0} matched existing students).`,
        );
      }
    } catch {
      setError("Network error during sheet import.");
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between border-b border-zinc-200 pb-3">
          <div>
            <h3 className="text-base font-bold text-zinc-900">
              Import Google Sheet (.xlsx / .csv) — {academicYearLabel}
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              Matches permanent student records by <strong>Code</strong> and{" "}
              <strong>Student Name</strong>, splits the <strong>Subjects</strong> cell by comma into
              Subject rows, and previews duplicates &amp; errors before saving.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-300 px-2.5 py-1 text-xs text-zinc-700 hover:bg-zinc-100"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-zinc-700">
              Upload Excel (.xlsx) or CSV (.csv)
            </label>
            <input
              type="file"
              accept=".xlsx,.csv"
              onChange={handleFileSelect}
              className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
            />
            {fileName && (
              <p className="mt-1 text-[11px] text-emerald-700 font-medium">
                Selected: {fileName}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-zinc-700">
              Fallback Class (if CSV has no Class column)
            </label>
            <select
              value={defaultClassName}
              onChange={(e) => {
                setDefaultClassName(e.target.value);
                setPreview(null);
              }}
              className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
            >
              <option value="">Read from sheet &quot;Class&quot; column / tabs</option>
              {classNames.map((cn) => (
                <option key={cn} value={cn}>
                  {cn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-zinc-700">
              New Student Code Prefix
            </label>
            <input
              type="text"
              value={codePrefix}
              onChange={(e) => {
                setCodePrefix(e.target.value.toUpperCase());
                setPreview(null);
              }}
              placeholder="HTL"
              className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-900"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="mb-1 block text-[11px] font-medium text-zinc-600">
              Or paste CSV text directly (e.g. No,Class,Student Name,Subjects,Address,Remark)
            </label>
            <textarea
              rows={3}
              value={csvText}
              onChange={(e) => {
                setCsvText(e.target.value);
                if (e.target.value.trim()) setFileBase64("");
                setPreview(null);
              }}
              placeholder={'No,Class,Student Name,Subjects,Address,Remark\n1,L1,A Ka Kaday,"Chemistry, Physics, Maths B",Yangon,Scholarship'}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs text-zinc-900"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={() => void runImport(true)}
            className="rounded-xl bg-[#1B365D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#152a4a] disabled:opacity-50"
          >
            {busy === "preview" ? "Running Dry-Run Preview..." : "1. Preview Import (Dry Run)"}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={
                Boolean(busy) ||
                !preview ||
                preview.summary.totalRows === 0 ||
                preview.summary.errorCount > 0
              }
              onClick={() => void runImport(false)}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
            >
              {busy === "commit" ? "Saving to Database..." : "2. Confirm & Save Import"}
            </button>
          </div>
        </div>

        {preview && (
          <div className="space-y-3 border-t border-zinc-200 pt-4">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-6 text-xs">
              <SummaryBadge label="Total Rows" value={preview.summary.totalRows} />
              <SummaryBadge label="Valid Rows" value={preview.summary.validRows} tone="emerald" />
              <SummaryBadge label="New Students" value={preview.summary.newStudents} tone="blue" />
              <SummaryBadge
                label="Matched (Code/Name)"
                value={preview.summary.matchedByCode + preview.summary.matchedByName}
              />
              <SummaryBadge
                label="Duplicates"
                value={preview.summary.duplicateCount}
                tone={preview.summary.duplicateCount > 0 ? "amber" : "default"}
              />
              <SummaryBadge
                label="Errors"
                value={preview.summary.errorCount}
                tone={preview.summary.errorCount > 0 ? "red" : "default"}
              />
            </div>

            {preview.errors.length > 0 && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 space-y-1">
                <div className="font-bold">
                  Fix {preview.errors.length} error(s) before saving:
                </div>
                <ul className="max-h-28 overflow-y-auto list-disc pl-5 space-y-0.5">
                  {preview.errors.map((errItem, i) => (
                    <li key={`${errItem.rowNumber}-${i}`}>
                      Row {errItem.rowNumber}: {errItem.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="max-h-72 overflow-auto rounded-xl border border-zinc-200">
              <table className="min-w-full divide-y divide-zinc-200 text-left text-xs">
                <thead className="sticky top-0 bg-[#1B365D] text-white">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Row</th>
                    <th className="px-3 py-2 font-semibold">Match</th>
                    <th className="px-3 py-2 font-semibold">Code</th>
                    <th className="px-3 py-2 font-semibold">Class</th>
                    <th className="px-3 py-2 font-semibold">Student Name</th>
                    <th className="px-3 py-2 font-semibold">Subjects</th>
                    <th className="px-3 py-2 font-semibold">Address</th>
                    <th className="px-3 py-2 font-semibold">Remark</th>
                    <th className="px-3 py-2 font-semibold">Validation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 bg-white">
                  {preview.rows.map((r, idx) => (
                    <tr
                      key={`${r.sourceTab}-${r.rowNumber}-${idx}`}
                      className={r.errors.length > 0 ? "bg-red-50/60" : ""}
                    >
                      <td className="px-3 py-2 font-mono text-[11px] text-zinc-500">
                        {r.sourceTab}:{r.rowNumber}
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            r.action === "ERROR"
                              ? "bg-red-100 text-red-800"
                              : r.action === "CREATE_STUDENT"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {r.action === "CREATE_STUDENT"
                            ? "New Student"
                            : r.action === "MATCHED_BY_CODE"
                              ? "Matched Code"
                              : r.action === "MATCHED_BY_NAME"
                                ? "Matched Name"
                                : "Error"}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] font-semibold">
                        {r.studentCode}
                      </td>
                      <td className="px-3 py-2 font-medium">{r.className}</td>
                      <td className="px-3 py-2 font-medium text-zinc-900">{r.studentName}</td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap gap-1">
                          {r.matchedSubjects.map((s) => (
                            <span
                              key={s.courseId}
                              className="rounded border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-800"
                            >
                              {s.title}
                            </span>
                          ))}
                          {r.unknownSubjects.map((u) => (
                            <span
                              key={u}
                              className="rounded border border-red-200 bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-700"
                            >
                              ? {u}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-zinc-600">{r.address || "-"}</td>
                      <td className="px-3 py-2 text-zinc-600">{r.remark || "-"}</td>
                      <td className="px-3 py-2 text-[11px]">
                        {r.errors.length > 0 ? (
                          <span className="font-medium text-red-700">
                            {r.errors.join("; ")}
                          </span>
                        ) : r.warnings.length > 0 ? (
                          <span className="text-amber-700">{r.warnings.join("; ")}</span>
                        ) : (
                          <span className="text-emerald-700 font-medium">Ready</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryBadge({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: number;
  tone?: "default" | "emerald" | "blue" | "amber" | "red";
}) {
  const toneCls =
    tone === "emerald"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : tone === "blue"
        ? "border-blue-200 bg-blue-50 text-blue-800"
        : tone === "amber"
          ? "border-amber-200 bg-amber-50 text-amber-800"
          : tone === "red"
            ? "border-red-200 bg-red-50 text-red-800"
            : "border-zinc-200 bg-zinc-50 text-zinc-800";
  return (
    <div className={`rounded-xl border px-3 py-2 ${toneCls}`}>
      <div className="text-[10px] font-medium opacity-80">{label}</div>
      <div className="mt-0.5 text-base font-bold">{value}</div>
    </div>
  );
}
