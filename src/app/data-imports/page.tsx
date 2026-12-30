"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { Drawer } from "@/components/Drawer";
import { ConfirmModal } from "@/components/confirm-modal";
import { ImportDrawer, type ImportDrawerKind } from "@/components/ImportDrawer";
import { useAuth } from "@/components/AuthProvider";
import { getStatusChipClass } from "@/constant/resources/status-badge";

interface ImportBatchItem {
  id: string;
  kind: string;
  status: string;
  fileName: string | null;
  importedByEmail: string | null;
  importedBy: string | null;
  rowCount: number;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  errorCount: number;
  createdAt: string;
  committedAt: string | null;
  revertedAt: string | null;
  revertedBy: string | null;
  childBatches?: ImportBatchItem[];
}

interface ImportRowItem {
  id: string;
  rowNumber: number;
  sheetName: string | null;
  entityType: string;
  entityId: string | null;
  action: string;
  status: string;
  message: string | null;
  changedFieldsJson: string | null;
  beforeJson: string | null;
  afterJson: string | null;
}

function canRevertBatch(role: string, kind: string): boolean {
  const r = role.toUpperCase();
  if (r === "SUPER_ADMIN" || r === "ADMIN") return true;
  if (r === "ACADEMIC_ADMIN") return kind.toUpperCase() !== "STUDENTS";
  return false;
}

function formatDiff(row: ImportRowItem): string {
  const before = row.beforeJson ? (JSON.parse(row.beforeJson) as Record<string, unknown>) : null;
  const after = row.afterJson ? (JSON.parse(row.afterJson) as Record<string, unknown>) : null;
  const changed = row.changedFieldsJson ? (JSON.parse(row.changedFieldsJson) as string[]) : [];
  if (!before && after) {
    return Object.entries(after)
      .filter(([, v]) => v !== null && v !== "")
      .slice(0, 4)
      .map(([k, v]) => `${k}: ${String(v)}`)
      .join(" · ");
  }
  if (before && after && changed.length > 0) {
    return changed
      .slice(0, 4)
      .map((k) => `${k}: ${String(before[k] ?? "—")} -> ${String(after[k] ?? "—")}`)
      .join(" · ");
  }
  return row.message || "-";
}

export default function DataImportsPage() {
  const searchParams = useSearchParams();
  const initialBatchId = searchParams.get("batchId");
  const { user } = useAuth();
  const role = (user?.role || "").toUpperCase();
  const isSsa = role === "STUDENT_SERVICE_ADMIN";

  const [batches, setBatches] = useState<ImportBatchItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [kindFilter, setKindFilter] = useState(isSsa ? "STUDENTS" : "");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(false);

  const [selectedBatch, setSelectedBatch] = useState<ImportBatchItem | null>(null);
  const [rows, setRows] = useState<ImportRowItem[]>([]);
  const [rowsTotal, setRowsTotal] = useState(0);
  const [rowPage, setRowPage] = useState(1);
  const [rowStatusFilter, setRowStatusFilter] = useState("");
  const [rowsLoading, setRowsLoading] = useState(false);

  const [revertConfirmOpen, setRevertConfirmOpen] = useState(false);
  const [reverting, setReverting] = useState(false);
  const [banner, setBanner] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [importTarget, setImportTarget] = useState<{
    kind: ImportDrawerKind;
    endpoint: string;
    title: string;
  } | null>(null);

  const loadBatches = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const qs = new URLSearchParams({ page: String(page), limit: "20" });
      if (kindFilter) qs.set("kind", kindFilter);
      if (statusFilter) qs.set("status", statusFilter);
      const res = await fetch(`/api/academics/import-batches?${qs.toString()}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.message || "Failed to load import batches.");
        return;
      }
      setBatches(Array.isArray(data.items) ? data.items : []);
      setTotal(Number(data.total ?? 0));
    } finally {
      setLoading(false);
    }
  }, [page, kindFilter, statusFilter]);

  const loadBatchDetail = useCallback(async (batchId: string, rPage = 1, rStatus = "") => {
    setRowsLoading(true);
    try {
      const [bRes, rRes] = await Promise.all([
        fetch(`/api/academics/import-batches/${encodeURIComponent(batchId)}`, { cache: "no-store" }),
        fetch(
          `/api/academics/import-batches/${encodeURIComponent(batchId)}/rows?page=${rPage}&limit=25${rStatus ? `&status=${rStatus}` : ""}`,
          { cache: "no-store" },
        ),
      ]);
      if (bRes.ok) {
        setSelectedBatch(await bRes.json());
      }
      if (rRes.ok) {
        const rd = await rRes.json();
        setRows(Array.isArray(rd.items) ? rd.items : []);
        setRowsTotal(Number(rd.total ?? 0));
        setRowPage(rPage);
      }
    } finally {
      setRowsLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadBatches();
    }, 0);
    return () => clearTimeout(t);
  }, [loadBatches]);

  useEffect(() => {
    if (!initialBatchId) return;
    const t = setTimeout(() => {
      void loadBatchDetail(initialBatchId, 1, "");
    }, 0);
    return () => clearTimeout(t);
  }, [initialBatchId, loadBatchDetail]);

  async function handleRevert() {
    if (!selectedBatch) return;
    setReverting(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/academics/import-batches/${encodeURIComponent(selectedBatch.id)}/revert`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.message || "Revert failed.");
        return;
      }
      setRevertConfirmOpen(false);
      setBanner(`Reverted ${data.revertedCount ?? 0} row(s), skipped ${data.skippedCount ?? 0}.`);
      await Promise.all([loadBatches(), loadBatchDetail(selectedBatch.id, rowPage, rowStatusFilter)]);
    } finally {
      setReverting(false);
    }
  }

  return (
    <AdminShell title="Data Imports">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {!isSsa && (
              <select
                value={kindFilter}
                onChange={(e) => {
                  setKindFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by import kind"
                className="h-9 rounded-none border border-black/[0.1] bg-white px-3 text-xs font-medium text-[var(--hinthar-text)]"
              >
                <option value="">All Kinds</option>
                <option value="STUDENTS">Students</option>
                <option value="ACADEMIC_YEARS">Academic Years</option>
                <option value="TERMS">Terms</option>
                <option value="CALENDAR_EVENTS">Calendar Events</option>
                <option value="CLASSES">Classes</option>
                <option value="COURSES">Courses</option>
                <option value="TEACHERS">Teachers</option>
                <option value="TIMETABLE">Timetable</option>
                <option value="FULL_WORKBOOK">Full Workbook</option>
              </select>
            )}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by status"
              className="h-9 rounded-none border border-black/[0.1] bg-white px-3 text-xs font-medium text-[var(--hinthar-text)]"
            >
              <option value="">All Statuses</option>
              <option value="COMMITTED">Committed</option>
              <option value="VALIDATED">Validated</option>
              <option value="REVERTED">Reverted</option>
              <option value="FAILED">Failed</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isSsa ? (
              <button
                type="button"
                onClick={() =>
                  setImportTarget({
                    kind: "STUDENTS",
                    endpoint: "/api/academics/import/students",
                    title: "Import Students",
                  })
                }
                className="h-9 rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--hinthar-navy-hover)]"
              >
                Import Students
              </button>
            ) : (
              <>
                <a
                  href="/api/academics/import/templates/full-workbook.xlsx"
                  download
                  className="inline-flex h-9 items-center rounded-none border border-black/[0.1] bg-white px-3 text-xs font-semibold text-[var(--hinthar-text)] hover:bg-black/[0.04]"
                >
                  Workbook Template
                </a>
                <button
                  type="button"
                  onClick={() =>
                    setImportTarget({
                      kind: "FULL_WORKBOOK",
                      endpoint: "/api/academics/import/workbook",
                      title: "Full School Data (Workbook)",
                    })
                  }
                  className="h-9 rounded-none border border-[var(--hinthar-gold)]/60 bg-gradient-to-r from-[var(--hinthar-navy)] to-[var(--hinthar-navy)] px-3.5 text-xs font-semibold text-[var(--hinthar-gold-light)] hover:brightness-110"
                >
                  Import Workbook (.xlsx)
                </button>
              </>
            )}
          </div>
        </div>

        {!isSsa && (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {(
              [
                ["ACADEMIC_YEARS", "/api/academics/import/years", "Years"],
                ["TERMS", "/api/academics/import/terms", "Terms"],
                ["CALENDAR_EVENTS", "/api/academics/import/calendar-events", "Calendar"],
                ["CLASSES", "/api/academics/import/classes", "Classes"],
                ["COURSES", "/api/academics/import/courses", "Courses"],
                ["TEACHERS", "/api/academics/import/teachers", "Teachers"],
                ["STUDENTS", "/api/academics/import/students", "Students"],
                ["TIMETABLE", "/api/academics/import/timetable", "Timetable"],
              ] as Array<[ImportDrawerKind, string, string]>
            ).map(([k, ep, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setImportTarget({ kind: k, endpoint: ep, title: `Import ${lbl}` })}
                className="h-9 rounded-none border border-black/[0.08] bg-white px-2.5 text-xs font-semibold text-[var(--hinthar-text)] hover:border-[var(--hinthar-navy)]/50 hover:bg-[var(--hinthar-navy)]/5 transition"
              >
                + {lbl}
              </button>
            ))}
          </div>
        )}

        {banner && (
          <div className="rounded-none border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] px-4 py-2.5 text-xs font-medium text-emerald-800">
            {banner}
          </div>
        )}
        {errorMsg && (
          <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-4 py-2.5 text-xs font-medium text-red-700">
            {errorMsg}
          </div>
        )}

        <div className="overflow-hidden rounded-none border border-black/[0.08] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-black/[0.06] bg-[var(--hinthar-navy-light)] text-[11px] font-semibold text-[var(--hinthar-muted)]">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Kind</th>
                  <th className="px-4 py-3">File</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Rows</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {loading && batches.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[var(--hinthar-muted)]">
                      Loading import batches...
                    </td>
                  </tr>
                ) : batches.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[var(--hinthar-muted)]">
                      No import batches found.
                    </td>
                  </tr>
                ) : (
                  batches.map((b) => (
                    <tr key={b.id} className="hover:bg-black/[0.015]">
                      <td className="whitespace-nowrap px-4 py-3 text-[var(--hinthar-muted)]">
                        {new Date(b.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-medium text-[var(--hinthar-text)]">{b.kind}</td>
                      <td className="px-4 py-3 text-[var(--hinthar-text)]">{b.fileName || "-"}</td>
                      <td className="px-4 py-3 text-[var(--hinthar-muted)]">{b.importedByEmail || b.importedBy || "-"}</td>
                      <td className="px-4 py-3 font-mono text-[11px]">
                        {b.rowCount} (+{b.createdCount} / ~{b.updatedCount} / !{b.errorCount})
                      </td>
                      <td className="px-4 py-3">
                        <span className={getStatusChipClass(b.status)}>{b.status}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void loadBatchDetail(b.id, 1, "")}
                          className="rounded-none border border-black/[0.1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[var(--hinthar-text)] hover:bg-black/[0.04]"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {total > 20 && (
            <div className="flex items-center justify-between border-t border-black/[0.06] px-4 py-2.5 text-xs text-[var(--hinthar-muted)]">
              <span>
                Page {page} · {total} batches
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-none border border-black/[0.1] px-2.5 py-1 text-[11px] disabled:opacity-40"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page * 20 >= total}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-none border border-black/[0.1] px-2.5 py-1 text-[11px] disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <Drawer
        open={Boolean(selectedBatch)}
        onClose={() => setSelectedBatch(null)}
        title={selectedBatch ? `${selectedBatch.kind} · ${selectedBatch.fileName || selectedBatch.id}` : "Batch Detail"}
        subtitle={selectedBatch ? `ID: ${selectedBatch.id}` : undefined}
        badge={selectedBatch ? <span className={getStatusChipClass(selectedBatch.status)}>{selectedBatch.status}</span> : undefined}
        widthClass="max-w-3xl"
        footer={
          selectedBatch ? (
            <div className="flex w-full items-center justify-between gap-2">
              <a
                href={`/api/academics/import-batches/${encodeURIComponent(selectedBatch.id)}/errors.csv`}
                download
                className="inline-flex h-9 items-center rounded-none border border-black/[0.1] bg-white px-3 text-xs font-semibold text-[var(--hinthar-text)] hover:bg-black/[0.04]"
              >
                Download errors CSV
              </a>
              <div className="flex items-center gap-2">
                {selectedBatch.status === "COMMITTED" && canRevertBatch(role, selectedBatch.kind) && (
                  <button
                    type="button"
                    onClick={() => setRevertConfirmOpen(true)}
                    className="h-9 rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-3.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    Revert Batch
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedBatch(null)}
                  className="h-9 rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-4 text-xs font-semibold text-white hover:bg-[var(--hinthar-navy-hover)]"
                >
                  Close
                </button>
              </div>
            </div>
          ) : undefined
        }
      >
        {selectedBatch && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="rounded-none border border-black/[0.06] bg-[var(--hinthar-navy-light)]/70 p-2.5">
                <div className="text-[10px] font-semibold uppercase text-[var(--hinthar-muted)]">Created</div>
                <div className="mt-0.5 font-bold text-emerald-700">{selectedBatch.createdCount}</div>
              </div>
              <div className="rounded-none border border-black/[0.06] bg-[var(--hinthar-navy-light)]/70 p-2.5">
                <div className="text-[10px] font-semibold uppercase text-[var(--hinthar-muted)]">Updated</div>
                <div className="mt-0.5 font-bold text-sky-700">{selectedBatch.updatedCount}</div>
              </div>
              <div className="rounded-none border border-black/[0.06] bg-[var(--hinthar-navy-light)]/70 p-2.5">
                <div className="text-[10px] font-semibold uppercase text-[var(--hinthar-muted)]">Skipped</div>
                <div className="mt-0.5 font-bold text-[var(--hinthar-text)]">{selectedBatch.skippedCount}</div>
              </div>
              <div className="rounded-none border border-black/[0.06] bg-[var(--hinthar-navy-light)]/70 p-2.5">
                <div className="text-[10px] font-semibold uppercase text-[var(--hinthar-muted)]">Errors</div>
                <div className="mt-0.5 font-bold text-red-600">{selectedBatch.errorCount}</div>
              </div>
            </div>

            {selectedBatch.childBatches && selectedBatch.childBatches.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[var(--hinthar-text)]">Workbook Sheets</div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedBatch.childBatches.map((cb) => (
                    <button
                      key={cb.id}
                      type="button"
                      onClick={() => void loadBatchDetail(cb.id, 1, "")}
                      className="rounded-none border border-black/[0.1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[var(--hinthar-text)] hover:bg-black/[0.04]"
                    >
                      {cb.kind} ({cb.rowCount})
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <select
                value={rowStatusFilter}
                onChange={(e) => {
                  const s = e.target.value;
                  setRowStatusFilter(s);
                  void loadBatchDetail(selectedBatch.id, 1, s);
                }}
                aria-label="Filter batch rows"
                className="h-8 rounded-none border border-black/[0.1] bg-white px-2.5 text-xs"
              >
                <option value="">All Rows</option>
                <option value="COMMITTED">Committed</option>
                <option value="FAILED">Errors / Failed</option>
                <option value="SKIPPED">Skipped</option>
                <option value="REVERTED">Reverted</option>
              </select>
              <span className="text-[11px] text-[var(--hinthar-muted)]">{rowsTotal} row(s)</span>
            </div>

            <div className="overflow-x-auto rounded-none border border-black/[0.08]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-black/[0.06] bg-[var(--hinthar-navy-light)] text-[11px] font-semibold text-[var(--hinthar-muted)]">
                  <tr>
                    <th className="px-3 py-2">Row</th>
                    <th className="px-3 py-2">Action</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Changes (before -&gt; after)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05]">
                  {rowsLoading ? (
                    <tr>
                      <td colSpan={4} className="px-3 py-6 text-center text-[var(--hinthar-muted)]">
                        Loading rows...
                      </td>
                    </tr>
                  ) : rows.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-3 py-6 text-center text-[var(--hinthar-muted)]">
                        No rows found.
                      </td>
                    </tr>
                  ) : (
                    rows.map((r) => (
                      <tr key={r.id}>
                        <td className="px-3 py-2 font-mono">{r.sheetName ? `${r.sheetName}:` : ""}{r.rowNumber}</td>
                        <td className="px-3 py-2">{r.action}</td>
                        <td className="px-3 py-2">
                          <span className={getStatusChipClass(r.status)}>{r.status}</span>
                        </td>
                        <td className="px-3 py-2 text-[var(--hinthar-text)]">{formatDiff(r)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {rowsTotal > 25 && (
              <div className="flex items-center justify-end gap-2 text-xs">
                <button
                  type="button"
                  disabled={rowPage <= 1}
                  onClick={() => void loadBatchDetail(selectedBatch.id, rowPage - 1, rowStatusFilter)}
                  className="rounded-none border border-black/[0.1] px-2.5 py-1 text-[11px] disabled:opacity-40"
                >
                  Prev
                </button>
                <span className="text-[11px] text-[var(--hinthar-muted)]">Page {rowPage}</span>
                <button
                  type="button"
                  disabled={rowPage * 25 >= rowsTotal}
                  onClick={() => void loadBatchDetail(selectedBatch.id, rowPage + 1, rowStatusFilter)}
                  className="rounded-none border border-black/[0.1] px-2.5 py-1 text-[11px] disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </Drawer>

      <ConfirmModal
        open={revertConfirmOpen}
        title="Revert Import Batch?"
        description={
          selectedBatch
            ? `This will reverse ${selectedBatch.createdCount + selectedBatch.updatedCount} row(s) from "${selectedBatch.fileName || selectedBatch.id}". Rows modified after this batch or referenced by attendance, invoices, or marks will be skipped. This action cannot be undone.`
            : ""
        }
        confirmLabel={reverting ? "Reverting..." : "Confirm Revert"}
        loading={reverting}
        onCancel={() => setRevertConfirmOpen(false)}
        onConfirm={() => void handleRevert()}
      />

      {importTarget && (
        <ImportDrawer
          open={Boolean(importTarget)}
          kind={importTarget.kind}
          endpoint={importTarget.endpoint}
          title={importTarget.title}
          onClose={() => setImportTarget(null)}
          onImported={() => {
            void loadBatches();
          }}
        />
      )}
    </AdminShell>
  );
}
