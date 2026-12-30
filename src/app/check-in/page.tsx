"use client";

import * as React from "react";
import Link from "next/link";
import {
  Archive,
  ClipboardCheck,
  HeartPulse,
  History,
  Lock,
  LogIn,
  Monitor,
  RotateCcw,
  Search,
  Trash2,
  Undo2,
  Unlock,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { ConfirmModal } from "@/components/confirm-modal";
import { CoverCard, type CoverPresetId } from "@/components/CoverCard";
import {
  FreezeStudentModal,
  type FreezeFormState,
} from "@/features/academic-setup/components/FreezeStudentModal";
import { cn, formatDateTime, formatTime, toLocalDateString } from "@/lib/date-utils";

interface RollRow {
  studentId: number;
  uniqueCode: string;
  name: string;
  className: string | null;
  isFrozen: boolean;
  checkIn: { id: number; timestamp: string; checkInType: string } | null;
}

interface LogRow {
  id: number;
  timestamp: string;
  checkInType: string;
  student: { id: number; uniqueCode: string; name: string };
}

interface ArchiveRow {
  id: number;
  date: string;
  savedAt: string;
  arrivedCount: number;
  medicalLeaveCount: number;
  frozenCount: number;
  missingCount: number;
  snapshotJson: string;
}

interface SnapRow {
  studentId: number;
  uniqueCode: string;
  name: string;
  className: string | null;
  status: string;
  timestamp: string | null;
}

function groupByCohort<T extends { className: string | null }>(items: T[]) {
  const m = new Map<string, T[]>();
  for (const x of items) {
    const k = x.className?.trim() || "Unassigned";
    m.set(k, [...(m.get(k) || []), x]);
  }
  return Array.from(m.entries()).sort(([a], [b]) =>
    a === "Unassigned"
      ? 1
      : b === "Unassigned"
        ? -1
        : a.localeCompare(b, undefined, { numeric: true })
  );
}

const PRESETS: CoverPresetId[] = [
  "sky-plaid",
  "slate-circles",
  "cobalt-pixels",
  "amber-hex",
  "ochre-triangles",
  "cool-facets",
];

export default function CheckInDashboardPage() {
  const [todayStr, setTodayStr] = React.useState("");
  const [selectedDate, setSelectedDate] = React.useState("");
  const [activeTab, setActiveTab] = React.useState<"roll" | "logs" | "history">("roll");
  const [roll, setRoll] = React.useState<RollRow[]>([]);
  const [logs, setLogs] = React.useState<LogRow[]>([]);
  const [archives, setArchives] = React.useState<ArchiveRow[]>([]);
  const [openCohort, setOpenCohort] = React.useState<string | null>(null);
  const [expArcId, setExpArcId] = React.useState<number | null>(null);
  const [histCohort, setHistCohort] = React.useState("all");
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<
    "ALL" | "MISSING" | "ARRIVED" | "MEDICAL_LEAVE" | "FROZEN"
  >("ALL");
  const [selLogs, setSelLogs] = React.useState<number[]>([]);
  const [undoId, setUndoId] = React.useState<number | null>(null);
  const [bulkUndo, setBulkUndo] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [banner, setBanner] = React.useState<string | null>(null);
  const [freezeTarget, setFreezeTarget] = React.useState<RollRow | null>(null);

  const notify = (m: string) => {
    setBanner(m);
    setTimeout(() => setBanner(null), 3500);
  };

  const loadData = React.useCallback(async () => {
    const targetDate = selectedDate || toLocalDateString();
    setLoading(true);
    try {
      const [cRes, hRes] = await Promise.all([
        fetch(`/api/check-ins?date=${targetDate}`, { cache: "no-store" }),
        fetch("/api/daily-history", { cache: "no-store" }),
      ]);
      if (cRes.ok) {
        const d = await cRes.json();
        setRoll(d.roll || []);
        setLogs(d.logs || []);
        setSelLogs([]);
      }
      if (hRes.ok) {
        const h = await hRes.json();
        setArchives(h.archives || []);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (!todayStr) {
        const today = toLocalDateString();
        setTodayStr(today);
        setSelectedDate(today);
        return;
      }
      void loadData();
    }, 0);
    const onSync = (e: Event) => {
      const entity = (e as CustomEvent<{ entity?: string }>).detail?.entity || "";
      if (["attendance", "students", "classes"].includes(entity)) {
        void loadData();
      }
    };
    window.addEventListener("hinthar:sync", onSync);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("hinthar:sync", onSync);
    };
  }, [loadData, todayStr]);

  const getStatus = (r: RollRow) =>
    r.checkIn?.checkInType === "medical_leave"
      ? "MEDICAL_LEAVE"
      : r.checkIn
        ? "ARRIVED"
        : r.isFrozen
          ? "FROZEN"
          : "MISSING";

  const filteredRoll = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return roll.filter(
      (r) =>
        (!openCohort || (r.className?.trim() || "Unassigned") === openCohort) &&
        (statusFilter === "ALL" || getStatus(r) === statusFilter) &&
        (!q || r.name.toLowerCase().includes(q) || r.uniqueCode.toLowerCase().includes(q))
    );
  }, [roll, openCohort, statusFilter, search]);

  const groupedRoll = React.useMemo(() => groupByCohort(filteredRoll), [filteredRoll]);
  const filteredLogs = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return q
      ? logs.filter(
          (l) =>
            l.student.name.toLowerCase().includes(q) ||
            l.student.uniqueCode.toLowerCase().includes(q)
        )
      : logs;
  }, [logs, search]);

  const totals = React.useMemo(() => {
    const arrived = roll.filter((r) => getStatus(r) === "ARRIVED").length;
    const leave = roll.filter((r) => getStatus(r) === "MEDICAL_LEAVE").length;
    const frozen = roll.filter((r) => getStatus(r) === "FROZEN").length;
    const missing = roll.filter((r) => getStatus(r) === "MISSING").length;
    const active = roll.length - frozen;
    return {
      total: roll.length,
      arrived,
      leave,
      frozen,
      missing,
      rate: active <= 0 ? 0 : Math.round((arrived / active) * 100),
    };
  }, [roll]);

  const recordStatus = async (
    studentId: number,
    name: string,
    checkInType: "manual" | "medical_leave"
  ) => {
    setBusy(true);
    try {
      const res = await fetch("/api/check-ins/commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, checkInType, date: selectedDate }),
      });
      if (res.ok) {
        notify(
          checkInType === "medical_leave"
            ? `${name} marked Medical Leave.`
            : `${name} checked in.`
        );
        await loadData();
      }
    } finally {
      setBusy(false);
    }
  };

  const toggleFreeze = async (row: RollRow) => {
    if (!row.isFrozen) {
      setFreezeTarget(row);
      return;
    }
    if (!confirm(`Unfreeze ${row.name}? They will return to active attendance and check-in rosters.`)) {
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/students/${row.studentId}/freeze`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isFrozen: false }),
      });
      if (res.ok) {
        notify(`${row.name} unfrozen.`);
        await loadData();
      }
    } finally {
      setBusy(false);
    }
  };

  const submitFreeze = async (form: FreezeFormState) => {
    if (!freezeTarget) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/students/${freezeTarget.studentId}/freeze`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isFrozen: true, ...form }),
      });
      if (res.ok) {
        notify(`${freezeTarget.name} marked as left (frozen).`);
        setFreezeTarget(null);
        await loadData();
      }
    } finally {
      setBusy(false);
    }
  };

  const saveHistory = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/daily-history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: selectedDate }),
      });
      if (res.ok) {
        notify(`Saved ${selectedDate} record by class.`);
        setActiveTab("history");
        await loadData();
      }
    } finally {
      setBusy(false);
    }
  };

  const showDetail = Boolean(openCohort) || search.trim().length > 0 || statusFilter !== "ALL";

  const toggleKpiFilter = (target: "ARRIVED" | "MEDICAL_LEAVE" | "FROZEN" | "MISSING") => {
    setActiveTab("roll");
    setOpenCohort(null);
    setStatusFilter((prev) => (prev === target && !openCohort ? "ALL" : target));
  };

  return (
    <AdminShell title="Gate Check-In">
      <div className="space-y-4">
        {banner && (
          <div className="rounded-none border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 font-mono text-xs text-emerald-700">
            {banner}
          </div>
        )}
        <div className="rounded-none border border-zinc-200 bg-white p-4">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h2 className="text-xl font-bold">Campus Check-In & Scan Ledger</h2>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex gap-4 border-r border-zinc-200 pr-4 font-mono">
                <button
                  type="button"
                  onClick={() => toggleKpiFilter("ARRIVED")}
                  className={cn(
                    "text-left cursor-pointer transition hover:opacity-80",
                    activeTab === "roll" &&
                      statusFilter === "ARRIVED" &&
                      "underline decoration-emerald-600 underline-offset-4"
                  )}
                >
                  <div className="text-[10px] text-zinc-500">ARRIVED</div>
                  <div className="text-lg font-bold text-emerald-600">{totals.arrived}</div>
                </button>
                <button
                  type="button"
                  onClick={() => toggleKpiFilter("MEDICAL_LEAVE")}
                  className={cn(
                    "text-left cursor-pointer transition hover:opacity-80",
                    activeTab === "roll" &&
                      statusFilter === "MEDICAL_LEAVE" &&
                      "underline decoration-amber-500 underline-offset-4"
                  )}
                >
                  <div className="text-[10px] text-zinc-500">LEAVE</div>
                  <div className="text-lg font-bold text-amber-500">{totals.leave}</div>
                </button>
                <button
                  type="button"
                  onClick={() => toggleKpiFilter("FROZEN")}
                  className={cn(
                    "text-left cursor-pointer transition hover:opacity-80",
                    activeTab === "roll" &&
                      statusFilter === "FROZEN" &&
                      "underline decoration-sky-500 underline-offset-4"
                  )}
                >
                  <div className="text-[10px] text-zinc-500">FROZEN</div>
                  <div className="text-lg font-bold text-sky-500">{totals.frozen}</div>
                </button>
                <button
                  type="button"
                  onClick={() => toggleKpiFilter("MISSING")}
                  className={cn(
                    "text-left cursor-pointer transition hover:opacity-80",
                    activeTab === "roll" &&
                      statusFilter === "MISSING" &&
                      "underline decoration-red-600 underline-offset-4"
                  )}
                >
                  <div className="text-[10px] text-zinc-500">MISSING</div>
                  <div className="text-lg font-bold text-red-600">{totals.missing}</div>
                </button>
                <div>
                  <div className="text-[10px] text-zinc-500">RATE</div>
                  <div className="text-lg font-bold">{totals.rate}%</div>
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void saveHistory()}
                className="inline-flex h-9 items-center gap-1.5 rounded-none border border-zinc-300 px-3 font-mono text-xs font-semibold uppercase hover:bg-zinc-100"
              >
                <Archive className="size-3.5" />
                Save 4:30 PM History
              </button>
              <Link
                href="/pending"
                className="inline-flex h-9 items-center gap-1.5 rounded-none border border-zinc-300 px-3 font-mono text-xs font-medium uppercase hover:bg-zinc-100"
              >
                <ClipboardCheck className="size-3.5" />
                Pending Screen
              </Link>
              <Link
                href="/terminal"
                className="inline-flex h-9 items-center gap-1.5 rounded-none bg-zinc-900 px-3 font-mono text-xs font-medium text-white uppercase hover:bg-zinc-800"
              >
                <Monitor className="size-3.5" />
                Launch Kiosk
              </Link>
            </div>
          </div>
          <div className="mt-4 flex gap-2 border-t border-zinc-200 pt-3 font-mono text-xs">
            <button
              type="button"
              onClick={() => setActiveTab("roll")}
              className={cn(
                "rounded-none px-3 py-1.5 uppercase",
                activeTab === "roll" ? "bg-zinc-900 text-white" : "text-zinc-500"
              )}
            >
              Daily Roll ({totals.total})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("logs")}
              className={cn(
                "rounded-none px-3 py-1.5 uppercase",
                activeTab === "logs" ? "bg-zinc-900 text-white" : "text-zinc-500"
              )}
            >
              Scan Log ({logs.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-none px-3 py-1.5 uppercase",
                activeTab === "history" ? "bg-zinc-900 text-white" : "text-zinc-500"
              )}
            >
              <History className="size-3.5" />
              Daily History ({archives.length})
            </button>
          </div>
        </div>

        {activeTab !== "history" && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-none border border-zinc-200 bg-white p-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute top-2 left-2.5 size-3.5 text-zinc-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-8 w-52 rounded-none border border-zinc-300 bg-transparent pl-8 pr-2 font-mono text-xs"
                />
              </div>
              {(showDetail || activeTab === "logs") && (
                <>
                  <input
                    type="date"
                    max={todayStr}
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value || todayStr)}
                    className="h-8 rounded-none border border-zinc-300 bg-transparent px-2 font-mono text-xs"
                  />
                  {activeTab === "roll" && (
                    <div className="inline-flex flex-wrap rounded-none border border-zinc-200 p-0.5">
                      {(["ALL", "MISSING", "ARRIVED", "MEDICAL_LEAVE", "FROZEN"] as const).map(
                        (f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => setStatusFilter(f)}
                            className={cn(
                              "rounded-none px-2 py-0.5 font-mono text-[11px] uppercase",
                              statusFilter === f ? "bg-zinc-900 text-white" : "text-zinc-500"
                            )}
                          >
                            {f.replace("_", " ")}
                          </button>
                        )
                      )}
                    </div>
                  )}
                  {activeTab === "logs" && selLogs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setBulkUndo(true)}
                      className="inline-flex h-8 items-center gap-1 rounded-none bg-red-600 px-2.5 font-mono text-xs text-white uppercase"
                    >
                      <Trash2 className="size-3.5" />
                      Undo ({selLogs.length})
                    </button>
                  )}
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => void loadData()}
              className="inline-flex h-7 items-center gap-1 rounded-none border border-zinc-300 px-2.5 font-mono text-[11px] uppercase"
            >
              <RotateCcw className={cn("size-3", loading && "animate-spin")} />
              Refresh
            </button>
          </div>
        )}

        {activeTab === "roll" &&
          (!showDetail ? (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 max-w-3xl mx-auto">
              {groupedRoll.map(([c, rows], idx) => {
                const arrivedCount = rows.filter((r) => getStatus(r) === "ARRIVED").length;
                const missingCount = rows.filter((r) => getStatus(r) === "MISSING").length;
                return (
                  <CoverCard
                    key={c}
                    cardKey={`checkin:cohort:${c}`}
                    title={c}
                    subtitle={`${rows.length} ${rows.length === 1 ? "Student" : "Students"}`}
                    defaultPreset={PRESETS[idx % PRESETS.length]}
                    onClick={() => {
                      setStatusFilter("ALL");
                      setOpenCohort(c);
                    }}
                    footer={
                      <div className="flex items-center gap-3 font-mono text-[11px]">
                        <span className="font-semibold text-emerald-600">
                          Arrived: {arrivedCount}
                        </span>
                        <span className="font-semibold text-red-600">Missing: {missingCount}</span>
                      </div>
                    }
                  />
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              {(openCohort || statusFilter !== "ALL") && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenCohort(null);
                      setStatusFilter("ALL");
                      setSearch("");
                    }}
                    aria-label="Back"
                    title="Back"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-none border border-zinc-300 bg-white font-mono text-sm font-semibold hover:bg-zinc-100"
                  >
                    &larr;
                  </button>
                  {statusFilter !== "ALL" && (
                    <span
                      className={cn(
                        "rounded-none px-2.5 py-1 font-mono text-xs font-semibold uppercase",
                        statusFilter === "MISSING" && "bg-red-50 text-red-600 border border-red-200",
                        statusFilter === "ARRIVED" &&
                          "bg-emerald-50 text-emerald-600 border border-emerald-200",
                        statusFilter === "MEDICAL_LEAVE" &&
                          "bg-amber-50 text-amber-600 border border-amber-200",
                        statusFilter === "FROZEN" && "bg-sky-50 text-sky-600 border border-sky-200"
                      )}
                    >
                      {statusFilter.replace("_", " ")} ({filteredRoll.length})
                    </span>
                  )}
                </div>
              )}
              {groupedRoll.length === 0 ? (
                <div className="rounded-none border border-zinc-200 bg-white py-4 text-center font-mono text-xs text-zinc-400">
                  No matching students found.
                </div>
              ) : (
                groupedRoll.map(([c, rows]) => (
                  <div
                    key={c}
                    className="overflow-x-auto rounded-none border border-zinc-200 bg-white"
                  >
                    <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-100/80 px-3.5 py-2 font-mono text-xs">
                      <span className="rounded-none bg-zinc-900 px-2 py-0.5 text-[11px] font-bold text-white uppercase">
                        CLASS: {c} ({rows.length})
                      </span>
                      <div className="flex gap-3 text-[11px]">
                        <span className="font-semibold text-emerald-600">
                          Arrived: {rows.filter((r) => getStatus(r) === "ARRIVED").length}
                        </span>
                        <span className="font-semibold text-red-600">
                          Missing: {rows.filter((r) => getStatus(r) === "MISSING").length}
                        </span>
                      </div>
                    </div>
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-zinc-200 bg-zinc-50 font-mono text-[11px] text-zinc-500 uppercase">
                        <tr>
                          <th className="px-3.5 py-2">Code</th>
                          <th className="px-3.5 py-2">Student Name</th>
                          <th className="px-3.5 py-2">Status</th>
                          <th className="px-3.5 py-2">Time / Method</th>
                          <th className="px-3.5 py-2 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200">
                        {rows.map((row) => {
                          const st = getStatus(row);
                          return (
                            <tr key={row.studentId} className={row.isFrozen ? "opacity-75" : undefined}>
                              <td className="px-3.5 py-2.5 font-mono font-medium">
                                {row.uniqueCode}
                              </td>
                              <td className="px-3.5 py-2.5 font-semibold">{row.name}</td>
                              <td className="px-3.5 py-2.5 font-mono">
                                <span
                                  className={cn(
                                    "rounded-none px-1.5 py-0.5 text-[10px] font-bold uppercase",
                                    st === "ARRIVED" && "bg-emerald-500/15 text-emerald-700",
                                    st === "MEDICAL_LEAVE" && "bg-amber-500/15 text-amber-700",
                                    st === "FROZEN" && "bg-sky-500/15 text-sky-700",
                                    st === "MISSING" && "bg-red-500/15 text-red-700"
                                  )}
                                >
                                  {st.replace("_", " ")}
                                </span>
                              </td>
                              <td className="px-3.5 py-2.5 font-mono text-zinc-500 uppercase">
                                {row.checkIn
                                  ? `${formatTime(row.checkIn.timestamp)} · ${row.checkIn.checkInType.replace("_", " ")}`
                                  : row.isFrozen
                                    ? "Account Frozen"
                                    : "—"}
                              </td>
                              <td className="px-3.5 py-2.5 text-right">
                                <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => void toggleFreeze(row)}
                                    className={cn(
                                      "inline-flex h-7 items-center gap-1 rounded-none border px-2 font-mono text-[11px] uppercase",
                                      row.isFrozen
                                        ? "border-sky-500/40 bg-sky-500/10 text-sky-600"
                                        : "border-zinc-300 text-zinc-600 hover:bg-zinc-100"
                                    )}
                                  >
                                    {row.isFrozen ? (
                                      <>
                                        <Unlock className="size-3" />
                                        Unfreeze
                                      </>
                                    ) : (
                                      <>
                                        <Lock className="size-3" />
                                        Freeze
                                      </>
                                    )}
                                  </button>
                                  {row.checkIn ? (
                                    <button
                                      type="button"
                                      onClick={() => setUndoId(row.checkIn!.id)}
                                      className="inline-flex h-7 items-center gap-1 rounded-none border border-zinc-300 px-2 font-mono text-[11px] text-red-600 uppercase"
                                    >
                                      <Undo2 className="size-3" />
                                      Undo
                                    </button>
                                  ) : (
                                    !row.isFrozen && (
                                      <>
                                        <button
                                          type="button"
                                          disabled={busy}
                                          onClick={() =>
                                            void recordStatus(
                                              row.studentId,
                                              row.name,
                                              "medical_leave"
                                            )
                                          }
                                          className="inline-flex h-7 items-center gap-1 rounded-none border border-amber-500/40 bg-amber-500/10 px-2 font-mono text-[11px] text-amber-700 uppercase hover:bg-amber-500/20"
                                        >
                                          <HeartPulse className="size-3" />
                                          Medical Leave
                                        </button>
                                        <button
                                          type="button"
                                          disabled={busy}
                                          onClick={() =>
                                            void recordStatus(row.studentId, row.name, "manual")
                                          }
                                          className="inline-flex h-7 items-center gap-1 rounded-none bg-zinc-900 px-2.5 font-mono text-[11px] text-white uppercase"
                                        >
                                          <LogIn className="size-3" />
                                          Check In
                                        </button>
                                      </>
                                    )
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ))
              )}
            </div>
          ))}

        {activeTab === "logs" && (
          <div className="overflow-x-auto rounded-none border border-zinc-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-200 bg-zinc-50 font-mono text-[11px] text-zinc-500 uppercase">
                <tr>
                  <th className="w-10 px-3.5 py-2.5">
                    <input
                      type="checkbox"
                      checked={
                        filteredLogs.length > 0 &&
                        filteredLogs.every((l) => selLogs.includes(l.id))
                      }
                      onChange={() =>
                        setSelLogs(
                          filteredLogs.every((l) => selLogs.includes(l.id))
                            ? []
                            : filteredLogs.map((l) => l.id)
                        )
                      }
                    />
                  </th>
                  <th className="px-3.5 py-2.5">Timestamp</th>
                  <th className="px-3.5 py-2.5">Code</th>
                  <th className="px-3.5 py-2.5">Student Name</th>
                  <th className="px-3.5 py-2.5">Method</th>
                  <th className="px-3.5 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {filteredLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-3.5 py-2.5">
                      <input
                        type="checkbox"
                        checked={selLogs.includes(l.id)}
                        onChange={() =>
                          setSelLogs((p) =>
                            p.includes(l.id) ? p.filter((x) => x !== l.id) : [...p, l.id]
                          )
                        }
                      />
                    </td>
                    <td className="px-3.5 py-2.5 font-mono">{formatDateTime(l.timestamp)}</td>
                    <td className="px-3.5 py-2.5 font-mono">{l.student.uniqueCode}</td>
                    <td className="px-3.5 py-2.5 font-semibold">{l.student.name}</td>
                    <td className="px-3.5 py-2.5 font-mono uppercase">
                      {l.checkInType.replace("_", " ")}
                    </td>
                    <td className="px-3.5 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setUndoId(l.id)}
                        className="inline-flex h-7 items-center gap-1 rounded-none px-2 font-mono text-[11px] text-red-600 uppercase"
                      >
                        <Undo2 className="size-3" />
                        Undo
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "history" && (
          <div className="divide-y divide-zinc-200 rounded-none border border-zinc-200 bg-white">
            {archives.length === 0 ? (
              <div className="py-6 text-center font-mono text-xs text-zinc-400">
                No daily records archived yet.
              </div>
            ) : (
              archives.map((arc) => {
                const isExp = expArcId === arc.id;
                let rows: SnapRow[] = [];
                try {
                  rows = JSON.parse(arc.snapshotJson);
                } catch {
                  rows = [];
                }
                const cohorts = Array.from(
                  new Set(rows.map((r) => r.className?.trim() || "Unassigned"))
                ).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
                const grouped = groupByCohort(
                  histCohort === "all"
                    ? rows
                    : rows.filter((r) => (r.className?.trim() || "Unassigned") === histCohort)
                );
                return (
                  <div key={arc.id} className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="font-mono text-sm font-bold">{arc.date}</div>
                        <div className="font-mono text-[11px] text-zinc-500">
                          Saved at {formatDateTime(arc.savedAt)} · {cohorts.length} Class(es)
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
                        <span className="font-semibold text-emerald-600">
                          Arrived: {arc.arrivedCount}
                        </span>
                        <span className="font-semibold text-amber-500">
                          Leave: {arc.medicalLeaveCount}
                        </span>
                        <span className="font-semibold text-sky-500">
                          Frozen: {arc.frozenCount}
                        </span>
                        <span className="font-semibold text-red-600">
                          Missing: {arc.missingCount}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setHistCohort("all");
                            setExpArcId(isExp ? null : arc.id);
                          }}
                          className="rounded-none border border-zinc-300 px-2.5 py-1 text-[11px] uppercase hover:bg-zinc-100"
                        >
                          {isExp ? "Hide Details" : "View By Class"}
                        </button>
                      </div>
                    </div>
                    {isExp && (
                      <div className="mt-4 rounded-none border border-zinc-200 bg-zinc-50/40 p-4">
                        {histCohort === "all" ? (
                          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 max-w-3xl mx-auto">
                            {groupByCohort(rows).map(([c, list], idx) => {
                              const arrivedCount = list.filter(
                                (s) => s.status.toUpperCase() === "ARRIVED"
                              ).length;
                              const missingCount = list.filter(
                                (s) => s.status.toUpperCase() === "MISSING"
                              ).length;
                              return (
                                <CoverCard
                                  key={c}
                                  cardKey={`checkin:cohort:${c}`}
                                  title={c}
                                  subtitle={`${list.length} ${list.length === 1 ? "Student" : "Students"}`}
                                  defaultPreset={PRESETS[idx % PRESETS.length]}
                                  onClick={() => setHistCohort(c)}
                                  footer={
                                    <div className="flex items-center gap-3 font-mono text-[11px]">
                                      <span className="font-semibold text-emerald-600">
                                        Arrived: {arrivedCount}
                                      </span>
                                      <span className="font-semibold text-red-600">
                                        Missing: {missingCount}
                                      </span>
                                    </div>
                                  }
                                />
                              );
                            })}
                          </div>
                        ) : (
                          grouped.map(([c, list]) => {
                            const arrivedCount = list.filter(
                              (s) => s.status.toUpperCase() === "ARRIVED"
                            ).length;
                            const missingCount = list.filter(
                              (s) => s.status.toUpperCase() === "MISSING"
                            ).length;
                            return (
                              <div
                                key={c}
                                className="overflow-x-auto rounded-none border border-zinc-200 bg-white"
                              >
                                <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-100/80 px-3 py-1.5 font-mono text-[11px]">
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setHistCohort("all")}
                                      aria-label="Back"
                                      title="Back"
                                      className="inline-flex h-6 w-6 items-center justify-center rounded border border-zinc-300 bg-white text-xs font-bold hover:bg-zinc-100"
                                    >
                                      &larr;
                                    </button>
                                    <span className="font-bold uppercase">
                                      CLASS: {c} ({list.length})
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-3">
                                    <span className="font-semibold text-emerald-600">
                                      Arrived: {arrivedCount}
                                    </span>
                                    <span className="font-semibold text-red-600">
                                      Missing: {missingCount}
                                    </span>
                                  </div>
                                </div>
                                <div className="hinthar-table-scroll">
                                <table className="w-full text-left text-xs">
                                  <thead className="bg-zinc-50 font-mono text-[11px] text-zinc-500 uppercase">
                                    <tr>
                                      <th className="px-3 py-2">Code</th>
                                      <th className="px-3 py-2">Student Name</th>
                                      <th className="px-3 py-2">Recorded Status</th>
                                      <th className="px-3 py-2">Time</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-zinc-200">
                                    {list.map((s) => {
                                      const st = s.status.toUpperCase();
                                      return (
                                        <tr key={s.studentId}>
                                          <td className="px-3 py-1.5 font-mono">{s.uniqueCode}</td>
                                          <td className="px-3 py-1.5 font-semibold">{s.name}</td>
                                          <td
                                            className={cn(
                                              "px-3 py-1.5 font-mono font-semibold uppercase",
                                              st === "ARRIVED" && "text-emerald-600",
                                              st === "MISSING" && "text-red-600",
                                              st === "MEDICAL_LEAVE" && "text-amber-500",
                                              st === "FROZEN" && "text-sky-500"
                                            )}
                                          >
                                            {s.status.replace("_", " ")}
                                          </td>
                                          <td className="px-3 py-1.5 font-mono text-zinc-500">
                                            {s.timestamp ? formatTime(s.timestamp) : "-"}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {freezeTarget && (
          <FreezeStudentModal
            student={{
              id: freezeTarget.studentId,
              name: freezeTarget.name,
              uniqueCode: freezeTarget.uniqueCode,
              className: freezeTarget.className,
            }}
            saving={busy}
            onClose={() => setFreezeTarget(null)}
            onSubmit={submitFreeze}
          />
        )}

        <ConfirmModal
          open={undoId !== null}
          title="Revert Attendance"
          description="Remove this record?"
          onConfirm={async () => {
            if (!undoId) return;
            setBusy(true);
            try {
              await fetch(`/api/check-ins/${undoId}`, { method: "DELETE" });
              setUndoId(null);
              notify("Reverted.");
              await loadData();
            } finally {
              setBusy(false);
            }
          }}
          onCancel={() => setUndoId(null)}
          loading={busy}
        />
        <ConfirmModal
          open={bulkUndo}
          title="Bulk Revert"
          description={`Delete ${selLogs.length} record(s)?`}
          onConfirm={async () => {
            setBusy(true);
            try {
              await fetch("/api/check-ins", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ids: selLogs }),
              });
              setBulkUndo(false);
              notify("Reverted.");
              await loadData();
            } finally {
              setBusy(false);
            }
          }}
          onCancel={() => setBulkUndo(false)}
          loading={busy}
        />
      </div>
    </AdminShell>
  );
}
