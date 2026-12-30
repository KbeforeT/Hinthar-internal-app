"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AdminShell } from "@/components/AdminShell";

type CampusItem = {
  id: string;
  name: string;
  code?: string | null;
};

type GuideItem = {
  id: string;
  guideCode: string;
  fullName: string;
  phone?: string | null;
  email?: string | null;
  specialty?: string | null;
  hourlyRate?: number | null;
  campusId?: string | null;
  campus?: CampusItem | null;
  status: string;
};

type GuideAttendanceRow = {
  id: string;
  guideId: string;
  campusId?: string | null;
  className?: string | null;
  date: string;
  startTime: string;
  endTime: string;
  minutes: number;
  status: "PRESENT" | "LEAVE" | "ABSENT" | string;
  note?: string | null;
  guide?: {
    id: string;
    guideCode: string;
    fullName: string;
    hourlyRate?: number | null;
  } | null;
  campus?: CampusItem | null;
};

type AttendanceSummary = {
  total: number;
  presentCount: number;
  leaveCount: number;
  absentCount: number;
  taughtMinutes: number;
  exactHours: number;
  exactHoursLabel: string;
};

function buildMonthOptions(): { value: string; label: string }[] {
  const names = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth() + 2, 1);
  const out: { value: string; label: string }[] = [];
  for (let i = 0; i < 24; i++) {
    const d = new Date(base.getFullYear(), base.getMonth() - i, 1);
    const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    out.push({ value: val, label: `${names[d.getMonth()]} ${d.getFullYear()}` });
  }
  return out;
}

function formatMinutesLabel(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export default function GuideAttendancePage() {
  const monthOptions = useMemo(() => buildMonthOptions(), []);
  const [guides, setGuides] = useState<GuideItem[]>([]);
  const [campuses, setCampuses] = useState<CampusItem[]>([]);
  const [rows, setRows] = useState<GuideAttendanceRow[]>([]);
  const [summary, setSummary] = useState<AttendanceSummary>({
    total: 0,
    presentCount: 0,
    leaveCount: 0,
    absentCount: 0,
    taughtMinutes: 0,
    exactHours: 0,
    exactHoursLabel: "0h",
  });

  const [filterGuideId, setFilterGuideId] = useState("");
  const [filterCampusId, setFilterCampusId] = useState("");
  const [filterMonth, setFilterMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  const [form, setForm] = useState(() => {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    return {
      guideId: "",
      campusId: "",
      className: "",
      date: today,
      startTime: "09:00",
      endTime: "12:00",
      status: "PRESENT" as "PRESENT" | "LEAVE" | "ABSENT",
      note: "",
    };
  });

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/guides", { cache: "no-store" }).then((r) => (r.ok ? r.json() : [])),
      fetch("/api/campuses", { cache: "no-store" }).then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([gData, cData]) => {
        if (!active) return;
        const gList = Array.isArray(gData) ? gData : [];
        const cList = Array.isArray(cData) ? cData : [];
        setGuides(gList);
        setCampuses(cList);
        if (gList.length > 0) {
          setForm((prev) => ({
            ...prev,
            guideId: prev.guideId || gList[0].id,
            campusId: prev.campusId || gList[0].campusId || "",
          }));
        }
      })
      .catch(() => {
        if (active) setError("Could not load guides or campuses.");
      });
    return () => {
      active = false;
    };
  }, []);

  const loadAttendance = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams();
      if (filterGuideId) qs.set("guideId", filterGuideId);
      if (filterCampusId) qs.set("campusId", filterCampusId);
      if (filterMonth) qs.set("month", filterMonth);
      const res = await fetch(`/api/guides/attendance/list?${qs.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.message || "Failed to load guide attendance.");
        setRows([]);
      } else {
        setRows(Array.isArray(data?.rows) ? data.rows : []);
        if (data?.summary) setSummary(data.summary);
      }
    } catch {
      setError("Network error while loading guide attendance.");
    } finally {
      setLoading(false);
    }
  }, [filterGuideId, filterCampusId, filterMonth]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      void loadAttendance();
    });
    return () => cancelAnimationFrame(raf);
  }, [loadAttendance]);

  async function handleLogAttendance(e: React.FormEvent) {
    e.preventDefault();
    if (!form.guideId) {
      setError("Please select a guide.");
      return;
    }
    setSaving(true);
    setError("");
    setBanner("");
    try {
      const res = await fetch("/api/guides/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guideId: form.guideId,
          campusId: form.campusId || undefined,
          className: form.className.trim() || undefined,
          date: form.date,
          startTime: form.startTime,
          endTime: form.endTime,
          status: form.status,
          note: form.note.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(
          Array.isArray(data?.message)
            ? data.message.join(", ")
            : data?.message || "Could not log guide attendance.",
        );
      } else {
        setBanner("Guide attendance logged.");
        setForm((prev) => ({ ...prev, note: "" }));
        await loadAttendance();
      }
    } catch {
      setError("Network error while logging guide attendance.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this guide attendance record?")) return;
    setError("");
    try {
      const res = await fetch(`/api/guides/attendance/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setError("Failed to delete record.");
        return;
      }
      await loadAttendance();
    } catch {
      setError("Network error while deleting record.");
    }
  }

  const estimatedPayMmk = useMemo(() => {
    let total = 0;
    for (const r of rows) {
      if (r.status !== "PRESENT") continue;
      const rate = r.guide?.hourlyRate ?? guides.find((g) => g.id === r.guideId)?.hourlyRate ?? 0;
      if (rate > 0 && r.minutes > 0) {
        total += Math.round((r.minutes / 60) * rate);
      }
    }
    return total;
  }, [rows, guides]);

  return (
    <AdminShell title="Guide Attendance">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-zinc-900">Guide Attendance &amp; Hours</h1>
            <p className="text-xs text-zinc-500">
              Track academic guide shifts by campus, date, time, and professional hours.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Filter by Guide"
              value={filterGuideId}
              onChange={(e) => setFilterGuideId(e.target.value)}
              className="rounded-none border border-zinc-300 bg-white px-3 py-1.5 font-medium text-zinc-800"
            >
              <option value="">All Guides ({guides.length})</option>
              {guides.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.fullName} ({g.guideCode})
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by Campus"
              value={filterCampusId}
              onChange={(e) => setFilterCampusId(e.target.value)}
              className="rounded-none border border-zinc-300 bg-white px-3 py-1.5 font-medium text-zinc-800"
            >
              <option value="">All Campuses</option>
              {campuses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by Month"
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              className="rounded-none border border-zinc-300 bg-white px-3 py-1.5 font-semibold text-zinc-900"
            >
              <option value="">All Months</option>
              {monthOptions.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {banner && (
          <div className="rounded-none border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] px-4 py-3 text-sm text-emerald-700">
            {banner}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Total Logs</p>
            <p className="mt-1 text-2xl font-bold text-zinc-900">{summary.total}</p>
          </div>
          <div className="rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600">Present</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{summary.presentCount}</p>
          </div>
          <div className="rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600">On Leave</p>
            <p className="mt-1 text-2xl font-bold text-amber-700">{summary.leaveCount}</p>
          </div>
          <div className="rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-red-600">Absent</p>
            <p className="mt-1 text-2xl font-bold text-red-700">{summary.absentCount}</p>
          </div>
          <div className="rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Prof. Hours</p>
            <p className="mt-1 text-2xl font-bold text-zinc-900">{summary.exactHoursLabel}</p>
          </div>
          <div className="rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Est. Pay</p>
            <p className="mt-1 text-xl font-bold text-zinc-900">
              {estimatedPayMmk > 0 ? `${estimatedPayMmk.toLocaleString()} MMK` : "-"}
            </p>
          </div>
        </div>

        <form
          onSubmit={handleLogAttendance}
          className="rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-900">Log Guide Shift</h2>
            {guides.length === 0 && (
              <span className="text-xs text-amber-700">
                No guides yet — add guides in Directory &rarr; Guide first.
              </span>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">Guide *</label>
              <select
                required
                value={form.guideId}
                onChange={(e) => {
                  const gid = e.target.value;
                  const g = guides.find((item) => item.id === gid);
                  setForm((prev) => ({
                    ...prev,
                    guideId: gid,
                    campusId: g?.campusId || prev.campusId,
                  }));
                }}
                className="w-full rounded-none border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
              >
                <option value="">-- Select Guide --</option>
                {guides.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.fullName} ({g.guideCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">Campus</label>
              <select
                value={form.campusId}
                onChange={(e) => setForm({ ...form, campusId: e.target.value })}
                className="w-full rounded-none border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
              >
                <option value="">-- Select Campus --</option>
                {campuses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">Class / Room</label>
              <input
                placeholder="e.g. L2B, Study Hall"
                value={form.className}
                onChange={(e) => setForm({ ...form, className: e.target.value })}
                className="w-full rounded-none border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">Status *</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    status: e.target.value as "PRESENT" | "LEAVE" | "ABSENT",
                  })
                }
                className="w-full rounded-none border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
              >
                <option value="PRESENT">Present</option>
                <option value="LEAVE">On Leave</option>
                <option value="ABSENT">Absent</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">Date *</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-none border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">Start Time *</label>
              <input
                type="time"
                required
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="w-full rounded-none border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">End Time *</label>
              <input
                type="time"
                required
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="w-full rounded-none border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">Note</label>
              <input
                placeholder="Optional note"
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                className="w-full rounded-none border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving || guides.length === 0}
              className="rounded-none bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-black disabled:opacity-50"
            >
              {saving ? "Saving..." : "+ Log Guide Shift"}
            </button>
          </div>
        </form>

        <div className="overflow-hidden rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Guide</th>
                  <th className="px-4 py-3">Campus</th>
                  <th className="px-4 py-3">Class / Room</th>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Hours</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Note</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-xs text-zinc-500">
                      Loading guide attendance...
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-xs text-zinc-500">
                      No guide attendance records for this filter.
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => (
                    <tr key={r.id} className="hover:bg-zinc-50">
                      <td className="px-4 py-3 font-mono text-xs text-zinc-800">{r.date}</td>
                      <td className="px-4 py-3 font-medium text-zinc-900">
                        {r.guide?.fullName || "-"}
                        {r.guide?.guideCode ? (
                          <span className="ml-1.5 font-mono text-[11px] text-zinc-400">
                            {r.guide.guideCode}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-700">
                        {r.campus?.name || "-"}
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-700">{r.className || "-"}</td>
                      <td className="px-4 py-3 font-mono text-xs text-zinc-700">
                        {r.startTime} - {r.endTime}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-medium text-zinc-900">
                        {formatMinutesLabel(r.minutes)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            r.status === "PRESENT"
                              ? "bg-emerald-100 text-emerald-700"
                              : r.status === "LEAVE"
                                ? "bg-amber-100 text-amber-700"
                                : "bg-red-100 text-red-700"
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-500">{r.note || "-"}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void handleDelete(r.id)}
                          className="rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
