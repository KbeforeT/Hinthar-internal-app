"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Drawer } from "@/components/Drawer";
import { useAuth } from "@/components/AuthProvider";
import { getStatusChipClass } from "@/constant/resources/status-badge";

export type ImportDrawerKind =
  | "STUDENTS"
  | "ACADEMIC_YEARS"
  | "TERMS"
  | "CALENDAR_EVENTS"
  | "CLASSES"
  | "COURSES"
  | "TEACHERS"
  | "TIMETABLE"
  | "FULL_WORKBOOK";

interface DryRunIssue {
  rowNumber: number;
  sheetName?: string;
  field: string;
  message: string;
  hint?: string;
}

interface DryRunRow {
  rowNumber: number;
  sheetName?: string;
  entityType: string;
  entityId?: string | null;
  action: string;
  message?: string | null;
  changedFields: string[];
  display: Record<string, unknown>;
}

interface DryRunResult {
  valid: boolean;
  summary: {
    total: number;
    create: number;
    update: number;
    noop: number;
    error: number;
    warning: number;
  };
  errors: DryRunIssue[];
  warnings: DryRunIssue[];
  referenceData?: {
    missingLevels: string[];
    missingClasses: string[];
    missingMajors: string[];
  };
  preview: {
    page: number;
    pageSize: number;
    total: number;
    rows: DryRunRow[];
  };
}

interface CommitResult {
  batchId: string;
  status: string;
  summary: DryRunResult["summary"];
}

const TEMPLATE_SLUGS: Record<ImportDrawerKind, string> = {
  STUDENTS: "students",
  ACADEMIC_YEARS: "academic-years",
  TERMS: "terms",
  CALENDAR_EVENTS: "calendar-events",
  CLASSES: "classes",
  COURSES: "courses",
  TEACHERS: "teachers",
  TIMETABLE: "timetable",
  FULL_WORKBOOK: "full-workbook.xlsx",
};

function escapeCsvCell(raw: unknown): string {
  const s = String(raw ?? "");
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function ImportDrawer({
  open,
  kind,
  endpoint,
  title,
  academicYearId,
  onClose,
  onImported,
}: {
  open: boolean;
  kind: ImportDrawerKind;
  endpoint: string;
  title: string;
  academicYearId?: string;
  onClose: () => void;
  onImported?: (batchId: string, summary: DryRunResult["summary"]) => void;
}) {
  const { user } = useAuth();
  const role = (user?.role || "").toUpperCase();
  const isAdmin = role === "ADMIN" || role === "SUPER_ADMIN";

  const [step, setStep] = useState<"upload" | "review" | "result">("upload");
  const [fileName, setFileName] = useState("");
  const [fileBase64, setFileBase64] = useState("");
  const [csvText, setCsvText] = useState("");

  const [overwriteBlanks, setOverwriteBlanks] = useState(false);
  const [syncSubjects, setSyncSubjects] = useState(false);
  const [createMissing, setCreateMissing] = useState(false);
  const [reimportAsCorrection, setReimportAsCorrection] = useState(false);
  const [historicalMigration, setHistoricalMigration] = useState(false);

  const [busy, setBusy] = useState<"" | "validate" | "commit">("");
  const [errorMsg, setErrorMsg] = useState("");
  const [dryRun, setDryRun] = useState<DryRunResult | null>(null);
  const [commitResult, setCommitResult] = useState<CommitResult | null>(null);
  const [page, setPage] = useState(1);

  const templateUrl = `/api/academics/import/templates/${TEMPLATE_SLUGS[kind]}`;

  const dirty = useMemo(
    () => Boolean((fileBase64 || csvText.trim()) && step !== "result"),
    [fileBase64, csvText, step],
  );

  function resetAll() {
    setStep("upload");
    setFileName("");
    setFileBase64("");
    setCsvText("");
    setDryRun(null);
    setCommitResult(null);
    setErrorMsg("");
    setPage(1);
  }

  function handleClose() {
    resetAll();
    onClose();
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setErrorMsg("");
    setDryRun(null);
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === "string" ? reader.result : "";
      setFileBase64(res);
      setCsvText("");
    };
    reader.readAsDataURL(file);
  }

  function buildBody(isDryRun: boolean, targetPage = page) {
    return {
      fileName: fileName || "pasted.csv",
      fileBase64: fileBase64 || undefined,
      csvText: csvText.trim() || undefined,
      dryRun: isDryRun,
      options: {
        academicYearId: academicYearId || undefined,
        mode: historicalMigration ? "HISTORICAL_MIGRATION" : "STANDARD",
        overwriteBlanks,
        syncSubjects,
        createMissing,
        reimportAsCorrection,
        page: targetPage,
        pageSize: 25,
      },
    };
  }

  async function runValidate(targetPage = 1) {
    if (!fileBase64 && !csvText.trim()) {
      setErrorMsg("Select a file or paste CSV data.");
      return;
    }
    setBusy("validate");
    setErrorMsg("");
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildBody(true, targetPage)),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.message || `Validation failed (${res.status})`);
        return;
      }
      setDryRun(data as DryRunResult);
      setPage(targetPage);
      setStep("review");
    } catch {
      setErrorMsg("Network error during validation.");
    } finally {
      setBusy("");
    }
  }

  async function runCommit() {
    setBusy("commit");
    setErrorMsg("");
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildBody(false, 1)),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.message || `Import failed (${res.status})`);
        return;
      }
      const committed = data as CommitResult;
      setCommitResult(committed);
      setStep("result");
      onImported?.(committed.batchId, committed.summary);
    } catch {
      setErrorMsg("Network error during import.");
    } finally {
      setBusy("");
    }
  }

  function downloadDryRunErrorsCsv() {
    if (!dryRun || dryRun.errors.length === 0) return;
    const headers = ["Row", "Sheet", "Field", "Message", "Hint"];
    const lines = [
      headers.map(escapeCsvCell).join(","),
      ...dryRun.errors.map((e) =>
        [e.rowNumber, e.sheetName ?? "", e.field, e.message, e.hint ?? ""].map(escapeCsvCell).join(","),
      ),
    ];
    const blob = new Blob([`\uFEFF${lines.join("\r\n")}\r\n`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${kind.toLowerCase()}-validation-errors.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const stepsList = ["Upload", "Validate", "Review", "Commit", "Result"];
  const activeStepIdx = step === "upload" ? 0 : step === "review" ? (busy === "commit" ? 3 : 2) : 4;

  return (
    <Drawer
      open={open}
      onClose={handleClose}
      title={title}
      subtitle={fileName || undefined}
      dirty={dirty}
      widthClass="max-w-2xl"
      footer={
        step === "upload" ? (
          <>
            <button
              type="button"
              onClick={handleClose}
              className="h-9 rounded-none border border-black/[0.08] bg-white px-4 text-xs font-semibold text-[var(--hinthar-text)] hover:bg-black/[0.04]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy === "validate" || (!fileBase64 && !csvText.trim())}
              onClick={() => void runValidate(1)}
              className="h-9 rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-4 text-xs font-semibold text-white hover:bg-[var(--hinthar-navy-hover)] disabled:opacity-50"
            >
              {busy === "validate" ? "Validating..." : "Validate"}
            </button>
          </>
        ) : step === "review" ? (
          <>
            <button
              type="button"
              onClick={() => setStep("upload")}
              className="h-9 rounded-none border border-black/[0.08] bg-white px-4 text-xs font-semibold text-[var(--hinthar-text)] hover:bg-black/[0.04]"
            >
              Back
            </button>
            <button
              type="button"
              disabled={busy === "commit" || !dryRun?.valid}
              onClick={() => void runCommit()}
              className="h-9 rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-4 text-xs font-semibold text-white hover:bg-[var(--hinthar-navy-hover)] disabled:opacity-50"
            >
              {busy === "commit" ? "Importing..." : "Commit Import"}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={handleClose}
            className="h-9 rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-4 text-xs font-semibold text-white hover:bg-[var(--hinthar-navy-hover)]"
          >
            Done
          </button>
        )
      }
    >
      <div className="space-y-4">
        {/* Stepper */}
        <div className="flex items-center gap-1.5 text-[11px] font-semibold">
          {stepsList.map((label, idx) => (
            <React.Fragment key={label}>
              <span
                className={`rounded-full px-2.5 py-0.5 ${
                  idx === activeStepIdx
                    ? "bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] text-white"
                    : idx < activeStepIdx
                      ? "bg-[var(--hinthar-green-light)] text-[var(--hinthar-green)]"
                      : "bg-zinc-100 text-zinc-500"
                }`}
              >
                {label}
              </span>
              {idx < stepsList.length - 1 && <span className="text-zinc-300">/</span>}
            </React.Fragment>
          ))}
        </div>

        {errorMsg && (
          <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-3.5 py-2.5 text-xs font-medium text-red-700">
            {errorMsg}
          </div>
        )}

        {step === "upload" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-none border border-black/[0.08] bg-[var(--hinthar-navy-light)]/70 p-3">
              <div className="flex items-center gap-2">
                <label className="inline-flex h-9 cursor-pointer items-center justify-center rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--hinthar-navy-hover)]">
                  Choose File
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={(e) => void handleFileSelect(e)}
                    className="hidden"
                  />
                </label>
                <span className="text-xs text-[var(--hinthar-muted)]">{fileName || "No file chosen"}</span>
              </div>
              <a
                href={templateUrl}
                download
                className="inline-flex h-9 items-center justify-center rounded-none border border-black/[0.1] bg-white px-3 text-xs font-semibold text-[var(--hinthar-text)] hover:bg-black/[0.04]"
              >
                Download Template
              </a>
            </div>

            {kind !== "FULL_WORKBOOK" && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--hinthar-text)]">Paste CSV</label>
                <textarea
                  rows={6}
                  value={csvText}
                  onChange={(e) => {
                    setCsvText(e.target.value);
                    if (e.target.value) setFileBase64("");
                  }}
                  placeholder="Student ID,Full Name,Level,Class..."
                  className="w-full rounded-none border border-black/[0.1] bg-white p-3 font-mono text-xs text-[var(--hinthar-text)] outline-none"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-none border border-black/[0.08] bg-white p-3.5">
              <label className="flex items-center gap-2 text-xs font-medium text-[var(--hinthar-text)]">
                <input
                  type="checkbox"
                  checked={overwriteBlanks}
                  onChange={(e) => setOverwriteBlanks(e.target.checked)}
                />
                Overwrite blanks
              </label>
              {(kind === "STUDENTS" || kind === "FULL_WORKBOOK") && (
                <label className="flex items-center gap-2 text-xs font-medium text-[var(--hinthar-text)]">
                  <input
                    type="checkbox"
                    checked={syncSubjects}
                    onChange={(e) => setSyncSubjects(e.target.checked)}
                  />
                  Sync subjects
                </label>
              )}
              <label className="flex items-center gap-2 text-xs font-medium text-[var(--hinthar-text)]">
                <input
                  type="checkbox"
                  checked={createMissing}
                  onChange={(e) => setCreateMissing(e.target.checked)}
                />
                Create missing levels/classes
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-[var(--hinthar-text)]">
                <input
                  type="checkbox"
                  checked={reimportAsCorrection}
                  onChange={(e) => setReimportAsCorrection(e.target.checked)}
                />
                Re-import as correction
              </label>
              {isAdmin && (
                <label className="flex items-center gap-2 text-xs font-medium text-[var(--hinthar-text)]">
                  <input
                    type="checkbox"
                    checked={historicalMigration}
                    onChange={(e) => setHistoricalMigration(e.target.checked)}
                  />
                  Historical migration
                </label>
              )}
            </div>
          </div>
        )}

        {step === "review" && dryRun && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {[
                ["Total", dryRun.summary.total, "zinc"],
                ["Create", dryRun.summary.create, "emerald"],
                ["Update", dryRun.summary.update, "sky"],
                ["Noop", dryRun.summary.noop, "zinc"],
                ["Errors", dryRun.summary.error, dryRun.summary.error > 0 ? "red" : "zinc"],
                ["Warnings", dryRun.summary.warning, dryRun.summary.warning > 0 ? "amber" : "zinc"],
              ].map(([lbl, val, tone]) => (
                <div key={String(lbl)} className="rounded-none border border-black/[0.08] bg-[var(--hinthar-navy-light)]/60 p-2.5 text-center">
                  <div className="text-[10px] font-semibold uppercase text-[var(--hinthar-muted)]">{lbl}</div>
                  <div className={`mt-0.5 text-base font-bold ${tone === "red" ? "text-red-600" : tone === "emerald" ? "text-emerald-700" : tone === "amber" ? "text-amber-700" : "text-[var(--hinthar-text)]"}`}>
                    {val}
                  </div>
                </div>
              ))}
            </div>

            {dryRun.referenceData &&
              (dryRun.referenceData.missingLevels.length > 0 ||
                dryRun.referenceData.missingClasses.length > 0 ||
                dryRun.referenceData.missingMajors.length > 0) && (
                <div className="rounded-none border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 space-y-1">
                  <div className="font-semibold">Missing Reference Data</div>
                  {dryRun.referenceData.missingLevels.length > 0 && (
                    <div>Levels: {dryRun.referenceData.missingLevels.join(", ")}</div>
                  )}
                  {dryRun.referenceData.missingClasses.length > 0 && (
                    <div>Classes: {dryRun.referenceData.missingClasses.join(", ")}</div>
                  )}
                  {dryRun.referenceData.missingMajors.length > 0 && (
                    <div>Majors: {dryRun.referenceData.missingMajors.join(", ")}</div>
                  )}
                </div>
              )}

            {dryRun.errors.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-red-700">Errors ({dryRun.errors.length})</span>
                  <button
                    type="button"
                    onClick={downloadDryRunErrorsCsv}
                    className="h-7 rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-2.5 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                  >
                    Download errors CSV
                  </button>
                </div>
                <div className="max-h-48 overflow-auto rounded-none border border-red-200 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-red-100 bg-red-50/70 text-[11px] font-semibold text-red-800">
                      <tr>
                        <th className="px-3 py-2">Row</th>
                        <th className="px-3 py-2">Field</th>
                        <th className="px-3 py-2">Message</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-red-100">
                      {dryRun.errors.map((e, i) => (
                        <tr key={i}>
                          <td className="px-3 py-1.5 font-mono">
                            {e.sheetName ? `${e.sheetName}:` : ""}
                            {e.rowNumber}
                          </td>
                          <td className="px-3 py-1.5 font-medium">{e.field}</td>
                          <td className="px-3 py-1.5 text-red-700">
                            {e.message}
                            {e.hint ? ` (${e.hint})` : ""}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {dryRun.warnings.length > 0 && (
              <div className="max-h-32 overflow-auto rounded-none border border-amber-200 bg-amber-50/60 p-3 text-xs text-amber-900 space-y-1">
                {dryRun.warnings.map((w, i) => (
                  <div key={i}>
                    Row {w.rowNumber} ({w.field}): {w.message}
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--hinthar-text)]">
                <span>Preview ({dryRun.preview.total} rows)</span>
                {dryRun.preview.total > dryRun.preview.pageSize && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => void runValidate(page - 1)}
                      className="rounded-none border border-black/[0.1] px-2 py-1 text-[11px] disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <span className="text-[11px] text-[var(--hinthar-muted)]">Page {page}</span>
                    <button
                      type="button"
                      disabled={page * dryRun.preview.pageSize >= dryRun.preview.total}
                      onClick={() => void runValidate(page + 1)}
                      className="rounded-none border border-black/[0.1] px-2 py-1 text-[11px] disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>
              <div className="max-h-64 overflow-auto rounded-none border border-black/[0.08]">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-black/[0.06] bg-[var(--hinthar-navy-light)] text-[11px] font-semibold text-[var(--hinthar-muted)]">
                    <tr>
                      <th className="px-3 py-2">Row</th>
                      <th className="px-3 py-2">Action</th>
                      <th className="px-3 py-2">Record</th>
                      <th className="px-3 py-2">Changed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.05]">
                    {dryRun.preview.rows.map((r, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2 font-mono">{r.rowNumber}</td>
                        <td className="px-3 py-2">
                          <span className={getStatusChipClass(r.action)}>{r.action}</span>
                        </td>
                        <td className="px-3 py-2">
                          {Object.entries(r.display)
                            .slice(0, 4)
                            .map(([k, v]) => `${k}: ${v}`)
                            .join(" · ")}
                        </td>
                        <td className="px-3 py-2 text-[var(--hinthar-muted)]">
                          {r.changedFields.join(", ") || "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {step === "result" && commitResult && (
          <div className="space-y-4 rounded-none border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)]/70 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-emerald-900">Import Committed</span>
              <span className={getStatusChipClass(commitResult.status)}>{commitResult.status}</span>
            </div>
            <div className="text-xs text-emerald-900">
              Batch ID: <span className="font-mono font-semibold">{commitResult.batchId}</span>
            </div>
            <div className="text-xs text-emerald-900">
              Created: {commitResult.summary.create} · Updated: {commitResult.summary.update} · Skipped: {commitResult.summary.noop}
            </div>
            <span className="inline-flex h-8 items-center rounded-none border border-zinc-200 bg-zinc-50 px-3 text-xs font-medium text-zinc-500">
              Data Imports (Planned)
            </span>
          </div>
        )}
      </div>
    </Drawer>
  );
}
