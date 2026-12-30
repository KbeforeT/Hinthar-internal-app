"use client";

import React, { useState } from "react";
import { schoolMonth } from "@/lib/date-utils";

type CutoffRow = {
  sessionId: string;
  date: string;
  timeRange: string;
  teacherCode: string;
  teacherName: string;
  classLabel: string;
  subject: string;
  status: string;
  countedMinutes: number;
  estPayMmk: number;
  isCombinedDuplicate: boolean;
};

type CutoffResponse = {
  generatedAt: string;
  cutoff: { month: string; from: string; to: string };
  summary: {
    rawSessionRows: number;
    dedupedSessions: number;
    totalHours: number;
    totalEstPayMmk: number;
  };
  rows: CutoffRow[];
};

export function PayrollCutoffPanel() {
  const [month, setMonth] = useState(() => schoolMonth());
  const [report, setReport] = useState<CutoffResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState<"" | "pdf" | "csv">("");
  const [error, setError] = useState("");

  async function handleLoad() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/reports/payroll-cutoff?month=${encodeURIComponent(month)}`, {
        cache: "no-store",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.message || `Failed (${res.status})`);
      setReport(json as CutoffResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load cutoff report.");
    } finally {
      setLoading(false);
    }
  }

  async function handleExport(kind: "pdf" | "csv") {
    setExporting(kind);
    setError("");
    try {
      const res = await fetch(
        `/api/reports/payroll-cutoff/${kind}?month=${encodeURIComponent(month)}`,
        { cache: "no-store" },
      );
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json?.message || `Export failed (${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `payroll-cutoff_${month}.${kind}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setExporting("");
    }
  }

  return (
    <section className="mb-5 rounded-none border border-zinc-200/80 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-zinc-100 pb-3">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">
            25th Payroll Cutoff Detail Sheet (Finance Handover)
          </h3>
          <p className="text-xs text-zinc-500">
            Session-by-session teacher attendance from the <strong>26th of the previous month</strong> to the <strong>25th of the selected month</strong> (combined classes deduplicated).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-none border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-900"
          />
          <button
            type="button"
            onClick={handleLoad}
            disabled={loading}
            className="rounded-none border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Load Detail"}
          </button>
          <button
            type="button"
            onClick={() => handleExport("pdf")}
            disabled={Boolean(exporting)}
            className="rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--hinthar-navy-hover)] disabled:opacity-50"
          >
            {exporting === "pdf" ? "..." : "Cutoff PDF"}
          </button>
          <button
            type="button"
            onClick={() => handleExport("csv")}
            disabled={Boolean(exporting)}
            className="rounded-none border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
          >
            {exporting === "csv" ? "..." : "Cutoff CSV"}
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-3 rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {report && (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-4 text-xs text-zinc-600">
            <span>
              Window: <strong className="text-zinc-900">{report.cutoff.from} → {report.cutoff.to}</strong>
            </span>
            <span>
              Deduped Sessions: <strong className="text-zinc-900">{report.summary.dedupedSessions}</strong> ({report.summary.rawSessionRows} rows)
            </span>
            <span>
              Hours: <strong className="text-zinc-900">{report.summary.totalHours}h</strong>
            </span>
            <span>
              Est. Pay: <strong className="text-emerald-700">{report.summary.totalEstPayMmk.toLocaleString("en-US")} MMK</strong>
            </span>
          </div>

          <div className="max-h-72 overflow-auto rounded-none border border-zinc-200/80">
            <table className="min-w-full divide-y divide-zinc-200 text-left text-xs">
              <thead className="sticky top-0 bg-zinc-50 text-zinc-600">
                <tr>
                  <th className="px-3 py-2 font-medium">Date</th>
                  <th className="px-3 py-2 font-medium">Time</th>
                  <th className="px-3 py-2 font-medium">Teacher</th>
                  <th className="px-3 py-2 font-medium">Class</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium text-right">Min</th>
                  <th className="px-3 py-2 font-medium text-right">Pay (MMK)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 bg-white">
                {report.rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-3 py-6 text-center text-zinc-400">
                      No sessions in this cutoff window.
                    </td>
                  </tr>
                ) : (
                  report.rows.map((r) => (
                    <tr key={r.sessionId}>
                      <td className="px-3 py-1.5 font-mono text-[11px]">{r.date}</td>
                      <td className="px-3 py-1.5 font-mono text-[11px]">{r.timeRange}</td>
                      <td className="px-3 py-1.5 font-medium text-zinc-900">{r.teacherName}</td>
                      <td className="px-3 py-1.5 text-zinc-600">{r.classLabel}</td>
                      <td className="px-3 py-1.5">
                        {r.status}
                        {r.isCombinedDuplicate && (
                          <span className="ml-1 rounded bg-zinc-100 px-1 text-[10px] text-zinc-500">
                            DUP 0x
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-1.5 text-right">{r.countedMinutes}</td>
                      <td className="px-3 py-1.5 text-right font-medium">
                        {r.estPayMmk.toLocaleString("en-US")}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
