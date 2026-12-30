"use client";

import React, { useState } from "react";
import { schoolMonth } from "@/lib/date-utils";

type PeriodRecordRow = {
  id: string;
  subjectType: string;
  subjectId: string;
  periodType: string;
  periodKey: string;
  rowCount: number;
  hash: string;
  generatedAt: string;
  sealedAt: string | null;
  sealVersion: number;
  docNo: string | null;
};

type PeriodRecordDetail = PeriodRecordRow & {
  integrity: "OK" | "TAMPERED";
  payloadJson: Record<string, unknown>;
};

interface Props {
  academicYearId: string;
  academicYearLabel: string;
}

export function MonthlyRecordsPanel({ academicYearId, academicYearLabel }: Props) {
  const [month, setMonth] = useState(() => schoolMonth());
  const [subjectFilter, setSubjectFilter] = useState<"ALL" | "SCHOOL" | "STUDENT" | "TEACHER">("ALL");
  const [records, setRecords] = useState<PeriodRecordRow[]>([]);
  const [selected, setSelected] = useState<PeriodRecordDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function handleLoad() {
    setLoading(true);
    setError("");
    setMsg("");
    try {
      const qs = new URLSearchParams({
        periodType: "MONTH",
        periodKey: month,
        academicYearId,
      });
      if (subjectFilter !== "ALL") qs.set("subjectType", subjectFilter);
      const res = await fetch(`/api/records?${qs.toString()}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || `Failed to load records (${res.status})`);
      setRecords(Array.isArray(data?.records) ? data.records : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load monthly records.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerate() {
    setGenerating(true);
    setError("");
    setMsg("");
    try {
      const res = await fetch("/api/records/generate-month", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ month, academicYearId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || `Generate failed (${res.status})`);
      setMsg(
        `Generated ${data.createdOrUpdated ?? 0} records for ${data.periodKey} (${data.skippedSealed ?? 0} already sealed, skipped).`,
      );
      await handleLoad();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleOpen(id: string) {
    setError("");
    try {
      const res = await fetch(`/api/records/${encodeURIComponent(id)}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || `Failed to open record (${res.status})`);
      setSelected(data as PeriodRecordDetail);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open record.");
    }
  }

  return (
    <section className="mt-6 rounded-none border border-zinc-200/80 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-zinc-100 pb-3">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">
            Monthly Period Records — {academicYearLabel}
          </h3>
          <p className="text-xs text-zinc-500">
            Row-level hashed <code>PeriodRecord</code> entries (auto-runs at 00:05 Asia/Yangon on the 1st of each month).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="rounded-none border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-900"
          />
          <select
            value={subjectFilter}
            onChange={(e) =>
              setSubjectFilter(e.target.value as "ALL" | "SCHOOL" | "STUDENT" | "TEACHER")
            }
            className="rounded-none border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-900"
          >
            <option value="ALL">All Types</option>
            <option value="SCHOOL">School</option>
            <option value="STUDENT">Students</option>
            <option value="TEACHER">Teachers</option>
          </select>
          <button
            type="button"
            onClick={handleLoad}
            disabled={loading}
            className="rounded-none border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Load Records"}
          </button>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--hinthar-navy-hover)] disabled:opacity-50"
          >
            {generating ? "Generating..." : "Generate Month"}
          </button>
        </div>
      </div>

      {msg && (
        <div className="mt-3 rounded-none border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] px-3 py-2 text-xs text-emerald-800">
          {msg}
        </div>
      )}
      {error && (
        <div className="mt-3 rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {records.length > 0 && (
        <div className="mt-4 max-h-64 overflow-auto rounded-none border border-zinc-200/80">
          <table className="min-w-full divide-y divide-zinc-200 text-left text-xs">
            <thead className="sticky top-0 bg-zinc-50 text-zinc-600">
              <tr>
                <th className="px-3 py-2 font-medium">Type</th>
                <th className="px-3 py-2 font-medium">Subject ID</th>
                <th className="px-3 py-2 font-medium">Period</th>
                <th className="px-3 py-2 font-medium text-right">Rows</th>
                <th className="px-3 py-2 font-medium">SHA-256</th>
                <th className="px-3 py-2 font-medium">Seal</th>
                <th className="px-3 py-2 font-medium text-right">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 bg-white">
              {records.map((r) => (
                <tr key={r.id} className="hover:bg-zinc-50/70">
                  <td className="px-3 py-1.5 font-medium text-zinc-900">{r.subjectType}</td>
                  <td className="px-3 py-1.5 font-mono text-[11px] text-zinc-600">{r.subjectId}</td>
                  <td className="px-3 py-1.5 font-mono text-[11px]">{r.periodKey}</td>
                  <td className="px-3 py-1.5 text-right">{r.rowCount}</td>
                  <td className="px-3 py-1.5 font-mono text-[10px] text-zinc-500">
                    {r.hash.slice(0, 10)}…
                  </td>
                  <td className="px-3 py-1.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        r.sealedAt ? "bg-[var(--hinthar-green-light)] text-[var(--hinthar-green)]" : "bg-zinc-100 text-zinc-600"
                      }`}
                    >
                      {r.sealedAt ? `Sealed v${r.sealVersion}` : "Draft"}
                    </span>
                  </td>
                  <td className="px-3 py-1.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleOpen(r.id)}
                      className="font-medium text-[var(--hinthar-navy)] hover:underline"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div className="mt-4 rounded-none border border-zinc-200 bg-zinc-50/70 p-4 text-xs">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-zinc-900">
                {selected.subjectType} · {selected.subjectId} · {selected.periodKey}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  selected.integrity === "OK"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-red-100 text-red-700"
                }`}
              >
                Integrity: {selected.integrity}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="text-zinc-500 hover:text-zinc-800"
            >
              Close
            </button>
          </div>
          <pre className="max-h-72 overflow-auto rounded-none bg-white p-3 font-mono text-[11px] text-zinc-800 ring-1 ring-zinc-200">
            {JSON.stringify(selected.payloadJson, null, 2)}
          </pre>
        </div>
      )}
    </section>
  );
}
