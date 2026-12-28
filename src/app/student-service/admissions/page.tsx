"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";

type BatchOpt = { id: string; batchCode: string };
type MajorOpt = { id: string; majorName?: string; title?: string };
type ApplicationItem = {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  note?: string | null;
  submittedDate: string;
  placementTest?: {
    applicantName?: string;
    email?: string;
    quizTitle?: string;
    totalScore?: number;
    maxScore?: number;
  } | null;
  enrollment?: {
    batch?: { batchCode?: string } | null;
    level?: { levelName?: string } | null;
    major?: { majorName?: string } | null;
  } | null;
};

function extractErr(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object") return fallback;
  const msg = (data as { message?: unknown }).message;
  if (Array.isArray(msg)) return msg.join(", ");
  if (typeof msg === "string" && msg.trim()) return msg;
  return fallback;
}

export default function StudentServiceAdmissionsPage() {
  const [statusFilter, setStatusFilter] = useState<"" | "PENDING" | "APPROVED" | "REJECTED">("");
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [batches, setBatches] = useState<BatchOpt[]>([]);
  const [majors, setMajors] = useState<MajorOpt[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<Record<string, string>>({});
  const [selectedMajor, setSelectedMajor] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  const loadAll = useCallback(async () => {
    try {
      const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : "";
      const [appRes, bRes, mRes] = await Promise.all([
        fetch(`/api/backend/admissions/applications${qs}`, { cache: "no-store" }),
        fetch("/api/backend/resources/batches", { cache: "no-store" }),
        fetch("/api/majors", { cache: "no-store" }),
      ]);
      const [appData, bData, mData] = await Promise.all([
        appRes.json().catch(() => []),
        bRes.json().catch(() => []),
        mRes.json().catch(() => []),
      ]);
      setApplications(Array.isArray(appData) ? appData : []);
      setBatches(Array.isArray(bData) ? bData : []);
      setMajors(Array.isArray(mData) ? mData : []);
    } catch {
      setError("Failed to load applications.");
    }
  }, [statusFilter]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => void loadAll());
    return () => cancelAnimationFrame(raf);
  }, [loadAll]);

  async function handleReview(appId: string, status: "APPROVED" | "REJECTED") {
    const batchId = selectedBatch[appId] || batches[0]?.id || "";
    const majorId = selectedMajor[appId] || majors[0]?.id || "";
    if (!batchId || !majorId) {
      setError("Select a batch and major before reviewing.");
      return;
    }
    setBusy(true);
    setError("");
    setBanner("");
    try {
      const res = await fetch(`/api/backend/admissions/applications/${encodeURIComponent(appId)}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, batchId, majorId }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) setError(extractErr(data, "Could not review application."));
      else {
        setBanner(status === "APPROVED" ? "Application approved and student enrolled." : "Application rejected.");
        await loadAll();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell title="Admissions Review">
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold text-[#1D1D1F]">Applications &amp; Enrollment</h1>
          <p className="text-xs text-[#6E6E73]">
            Review student applications from approved placement tests and enroll them into a batch &amp; major.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {error}
          </div>
        )}
        {banner && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">
            {banner}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {(["", "PENDING", "APPROVED", "REJECTED"] as const).map((st) => (
            <button
              key={st || "ALL"}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                statusFilter === st
                  ? "bg-zinc-900 text-white"
                  : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100"
              }`}
            >
              {st || "ALL"}
            </button>
          ))}
        </div>

        <div className="overflow-hidden rounded-2xl border border-black/[0.07] bg-white shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-black/[0.06] bg-[#F5F5F7] text-[11px] font-semibold uppercase text-[#6E6E73]">
              <tr>
                <th className="px-4 py-3">Applicant</th>
                <th className="px-4 py-3">Placement Test</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Assign Batch &amp; Major</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05]">
              {applications.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#86868B]">
                    No applications found.
                  </td>
                </tr>
              ) : (
                applications.map((app) => (
                  <tr key={app.id}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#1D1D1F]">
                        {app.placementTest?.applicantName || "—"}
                      </div>
                      <div className="text-[11px] text-[#6E6E73]">{app.placementTest?.email || ""}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div>{app.placementTest?.quizTitle || "—"}</div>
                      {app.placementTest?.maxScore !== undefined && (
                        <div className="font-mono text-[11px] text-[#6E6E73]">
                          Score: {app.placementTest.totalScore} / {app.placementTest.maxScore}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          app.status === "APPROVED"
                            ? "bg-emerald-100 text-emerald-700"
                            : app.status === "REJECTED"
                              ? "bg-red-100 text-red-700"
                              : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {app.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {app.enrollment ? (
                        <span className="text-[#6E6E73]">
                          {app.enrollment.batch?.batchCode || ""} · {app.enrollment.level?.levelName || ""} ·{" "}
                          {app.enrollment.major?.majorName || ""}
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          <select
                            value={selectedBatch[app.id] || batches[0]?.id || ""}
                            onChange={(e) => setSelectedBatch((p) => ({ ...p, [app.id]: e.target.value }))}
                            className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[11px]"
                          >
                            {batches.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.batchCode}
                              </option>
                            ))}
                          </select>
                          <select
                            value={selectedMajor[app.id] || majors[0]?.id || ""}
                            onChange={(e) => setSelectedMajor((p) => ({ ...p, [app.id]: e.target.value }))}
                            className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[11px]"
                          >
                            {majors.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.majorName || m.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                      {!app.enrollment && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleReview(app.id, "APPROVED")}
                            className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                          >
                            Approve &amp; Enroll
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleReview(app.id, "REJECTED")}
                            className="rounded-lg border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
