"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

type AbsenceAlert = {
  studentId: number;
  uniqueCode: string;
  name: string;
  classLabel: string;
  parentName: string | null;
  parentPhone: string | null;
  absentDayCount: number;
  absentSessionCount: number;
  absentDates: string[];
};

type AlertResponse = {
  generatedAt: string;
  window: { from: string; to: string; days: number; minAbsentDays: number };
  count: number;
  alerts: AbsenceAlert[];
};

export function WeeklyAbsenceAlertPanel() {
  const [data, setData] = useState<AlertResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/reports/absences/weekly-alert?days=7&minAbsentDays=3", { cache: "no-store" })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json?.message || `Failed to load alerts (${res.status})`);
        return json as AlertResponse;
      })
      .then((json) => {
        if (active) setData(json);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Could not load absence alerts.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) return null;
  if (error) {
    return (
      <div className="mb-4 rounded-none border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
        Weekly Absence Alert: {error}
      </div>
    );
  }
  if (!data) return null;
  const alerts = Array.isArray(data.alerts) ? data.alerts : [];
  const count = data.count ?? alerts.length;
  const windowFrom = data.window?.from ?? "";
  const windowTo = data.window?.to ?? "";

  return (
    <section
      className={`mb-5 rounded-none border p-4 shadow-sm ${
        count > 0
          ? "border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)]/40"
          : "border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)]/30"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">
            3-Day Unexcused Absence Alert ({count})
          </h3>
          <p className="text-xs text-zinc-600">
            Shwe Padauk rule: report to Manager &amp; contact parent directly when a student has 3+ unexcused absent days
            {windowFrom && windowTo ? ` (${windowFrom} to ${windowTo})` : ""}.
          </p>
        </div>
      </div>

      {count > 0 && (
        <div className="mt-3 overflow-x-auto rounded-none border border-red-200/70 bg-white">
          <table className="min-w-full divide-y divide-zinc-200 text-left text-xs">
            <thead className="bg-red-50/60 text-zinc-700">
              <tr>
                <th className="px-3 py-2 font-medium">Student</th>
                <th className="px-3 py-2 font-medium">Class</th>
                <th className="px-3 py-2 font-medium">Absent Days</th>
                <th className="px-3 py-2 font-medium">Parent Contact</th>
                <th className="px-3 py-2 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {alerts.map((a) => (
                <tr key={a.studentId}>
                  <td className="px-3 py-2 font-medium text-zinc-900">
                    {a.name}{" "}
                    <span className="font-mono text-[10px] text-zinc-400">{a.uniqueCode}</span>
                  </td>
                  <td className="px-3 py-2 text-zinc-600">{a.classLabel}</td>
                  <td className="px-3 py-2">
                    <span className="rounded-full bg-red-100 px-2 py-0.5 font-medium text-red-700">
                      {a.absentDayCount} days ({a.absentDates.join(", ")})
                    </span>
                  </td>
                  <td className="px-3 py-2 text-zinc-600">
                    {a.parentName || "-"} {a.parentPhone ? `· ${a.parentPhone}` : ""}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <Link
                      href={`/students/${a.studentId}`}
                      className="font-medium text-[var(--hinthar-navy)] hover:underline"
                    >
                      Send Notice →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
