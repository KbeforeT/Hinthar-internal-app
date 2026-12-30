"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { ConfirmModal } from "@/components/confirm-modal";
import { apiFetch } from "@/core/transport/api-client";

interface FrozenStudentRow {
  id: number;
  uniqueCode: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  className?: string | null;
  academicYear?: string | null;
  guardianContact?: string | null;
  isFrozen?: boolean;
  level?: { id: string; title: string } | null;
  major?: { id: string; title: string } | null;
  parent?: { id: string; name: string; phone?: string | null } | null;
  updatedAt?: string | null;
}

const ALLOWED_ROLES = new Set(["SUPER_ADMIN", "ADMIN", "STUDENT_SERVICE_ADMIN"]);

function compareStudentCode(a: FrozenStudentRow, b: FrozenStudentRow): number {
  return (a.uniqueCode || "").localeCompare(b.uniqueCode || "", undefined, {
    numeric: true,
    sensitivity: "base",
  });
}

function compareText(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

export function FrozenStudentsWorkspace() {
  const { user } = useAuth();
  const canManage = ALLOWED_ROLES.has((user?.role || "").toUpperCase());

  const [students, setStudents] = useState<FrozenStudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [selectedYear, setSelectedYear] = useState("ALL");
  const [selectedBatch, setSelectedBatch] = useState("ALL");
  const [unfreezeTarget, setUnfreezeTarget] = useState<FrozenStudentRow | null>(null);
  const [unfreezing, setUnfreezing] = useState(false);

  const normalizeFrozen = (data: unknown): FrozenStudentRow[] => {
    const obj = data as { students?: FrozenStudentRow[]; results?: FrozenStudentRow[] } | null;
    const rows: FrozenStudentRow[] = Array.isArray(data)
      ? (data as FrozenStudentRow[])
      : Array.isArray(obj?.students)
        ? obj.students
        : Array.isArray(obj?.results)
          ? obj.results
          : [];
    return rows.filter((s) => Boolean(s.isFrozen)).sort(compareStudentCode);
  };

  useEffect(() => {
    if (!canManage) return;
    let active = true;
    (async () => {
      try {
        const res = await apiFetch("/api/students");
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) {
          setError(data?.message || "Failed to load frozen students.");
          return;
        }
        setStudents(normalizeFrozen(data));
      } catch {
        if (active) setError("Could not connect to server.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [canManage]);

  const reload = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch("/api/students");
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || "Failed to load frozen students.");
        return;
      }
      setStudents(normalizeFrozen(data));
    } catch {
      setError("Could not connect to server.");
    } finally {
      setLoading(false);
    }
  };

  const yearOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of students) {
      const label = s.academicYear?.trim() || "Unassigned Year";
      counts.set(label, (counts.get(label) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => compareText(b[0], a[0]));
  }, [students]);

  const batchOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of students) {
      const yr = s.academicYear?.trim() || "Unassigned Year";
      if (selectedYear !== "ALL" && yr !== selectedYear) continue;
      const batch = s.className?.trim() || "Unassigned Batch";
      counts.set(batch, (counts.get(batch) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => compareText(a[0], b[0]));
  }, [students, selectedYear]);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = students.filter((s) => {
      const yr = s.academicYear?.trim() || "Unassigned Year";
      const batch = s.className?.trim() || "Unassigned Batch";
      if (selectedYear !== "ALL" && yr !== selectedYear) return false;
      if (selectedBatch !== "ALL" && batch !== selectedBatch) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.uniqueCode.toLowerCase().includes(q) ||
        batch.toLowerCase().includes(q) ||
        yr.toLowerCase().includes(q) ||
        (s.parent?.name || "").toLowerCase().includes(q) ||
        (s.guardianContact || "").toLowerCase().includes(q)
      );
    });

    // Group: Academic Year (newest first) -> Batch/Class (natural ASC) -> Students (uniqueCode ASC)
    const yearMap = new Map<string, Map<string, FrozenStudentRow[]>>();
    for (const s of filtered) {
      const yr = s.academicYear?.trim() || "Unassigned Year";
      const batch = s.className?.trim() || "Unassigned Batch";
      if (!yearMap.has(yr)) yearMap.set(yr, new Map());
      const batchMap = yearMap.get(yr)!;
      if (!batchMap.has(batch)) batchMap.set(batch, []);
      batchMap.get(batch)!.push(s);
    }

    return Array.from(yearMap.entries())
      .sort((a, b) => compareText(b[0], a[0]))
      .map(([yearLabel, batchMap]) => {
        const batches = Array.from(batchMap.entries())
          .sort((a, b) => compareText(a[0], b[0]))
          .map(([batchLabel, rows]) => ({
            batchLabel,
            rows: [...rows].sort(compareStudentCode),
          }));
        const total = batches.reduce((acc, b) => acc + b.rows.length, 0);
        return { yearLabel, total, batches };
      });
  }, [students, selectedYear, selectedBatch, query]);

  const totalFiltered = useMemo(
    () => grouped.reduce((sum, y) => sum + y.total, 0),
    [grouped],
  );

  const handleConfirmUnfreeze = async () => {
    if (!unfreezeTarget) return;
    setUnfreezing(true);
    setError(null);
    try {
      const res = await apiFetch(`/api/students/${unfreezeTarget.id}/freeze`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isFrozen: false }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || "Failed to unfreeze student.");
        return;
      }
      const restoredName = unfreezeTarget.name;
      setUnfreezeTarget(null);
      await reload();
      setToast(`${restoredName} has been unfrozen and restored to active students.`);
      setTimeout(() => setToast(null), 4000);
    } finally {
      setUnfreezing(false);
    }
  };

  if (!canManage) {
    return (
      <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] p-6 text-sm text-red-700">
        Only <strong>Student Service Admin</strong>, <strong>Admin</strong>, and{" "}
        <strong>Super Admin</strong> can view or manage frozen students.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">
            Frozen Students by Batch ({totalFiltered})
          </h2>
          <p className="text-xs text-zinc-500">
            Grouped by <strong>Academic Year → Batch / Class</strong> and sorted by student code for consistent tracking.
          </p>
        </div>

        <button
          type="button"
          onClick={reload}
          disabled={loading}
          className="rounded-none border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {toast && (
        <div className="rounded-none border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] px-4 py-2.5 text-xs font-medium text-emerald-800">
          {toast}
        </div>
      )}
      {error && (
        <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-4 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-none border border-zinc-200/80 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-4 shadow-sm sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-[11px] font-medium text-zinc-600">Academic Year</label>
          <select
            value={selectedYear}
            onChange={(e) => {
              setSelectedYear(e.target.value);
              setSelectedBatch("ALL");
            }}
            className="w-full rounded-none border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-[var(--hinthar-navy)] focus:bg-white focus:outline-none"
          >
            <option value="ALL">All Academic Years ({students.length})</option>
            {yearOptions.map(([label, count]) => (
              <option key={label} value={label}>
                {label} ({count})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-zinc-600">Batch / Class</label>
          <select
            value={selectedBatch}
            onChange={(e) => setSelectedBatch(e.target.value)}
            className="w-full rounded-none border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-[var(--hinthar-navy)] focus:bg-white focus:outline-none"
          >
            <option value="ALL">All Batches</option>
            {batchOptions.map(([label, count]) => (
              <option key={label} value={label}>
                {label} ({count})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-zinc-600">Search</label>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Code, name, batch, guardian..."
            className="w-full rounded-none border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-[var(--hinthar-navy)] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Grouped Results */}
      {loading && students.length === 0 ? (
        <div className="rounded-none border border-zinc-200/80 bg-white p-8 text-center text-xs text-zinc-500">
          Loading frozen students...
        </div>
      ) : grouped.length === 0 ? (
        <div className="rounded-none border border-dashed border-zinc-200 bg-white p-8 text-center text-xs text-zinc-500">
          No frozen students match the current filter.
        </div>
      ) : (
        <div className="space-y-6">
          {grouped.map((yearGroup) => (
            <section key={yearGroup.yearLabel} className="space-y-3">
              <div className="flex items-center justify-between border-b border-zinc-200 pb-2">
                <h3 className="text-sm font-semibold text-zinc-900">{yearGroup.yearLabel}</h3>
                <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-medium text-sky-700">
                  {yearGroup.total} frozen
                </span>
              </div>

              <div className="space-y-4">
                {yearGroup.batches.map((batch) => (
                  <div
                    key={`${yearGroup.yearLabel}-${batch.batchLabel}`}
                    className="overflow-hidden rounded-none border border-zinc-200/80 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] shadow-sm"
                  >
                    <div className="flex items-center justify-between bg-zinc-50 px-4 py-2.5 border-b border-zinc-200/70">
                      <span className="text-xs font-semibold text-zinc-900">
                        Batch / Class: {batch.batchLabel}
                      </span>
                      <span className="text-[11px] font-medium text-zinc-500">
                        {batch.rows.length} student{batch.rows.length === 1 ? "" : "s"}
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-zinc-100 text-left text-xs">
                        <thead className="bg-white text-zinc-500">
                          <tr>
                            <th className="px-4 py-2 font-medium">Code</th>
                            <th className="px-4 py-2 font-medium">Student</th>
                            <th className="px-4 py-2 font-medium">Level</th>
                            <th className="px-4 py-2 font-medium">Guardian</th>
                            <th className="px-4 py-2 font-medium text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                          {batch.rows.map((s) => (
                            <tr key={s.id} className="hover:bg-zinc-50/70">
                              <td className="px-4 py-2.5 font-mono text-[11px] text-zinc-600">
                                {s.uniqueCode}
                              </td>
                              <td className="px-4 py-2.5 font-medium text-zinc-900">
                                <Link href={`/students/${s.id}`} className="hover:text-[var(--hinthar-navy)] hover:underline">
                                  {s.name}
                                </Link>
                              </td>
                              <td className="px-4 py-2.5 text-zinc-600">{s.level?.title || "-"}</td>
                              <td className="px-4 py-2.5 text-zinc-600">
                                {s.parent?.name || s.guardianContact || "-"}
                                {s.parent?.phone ? ` · ${s.parent.phone}` : ""}
                              </td>
                              <td className="px-4 py-2.5 text-right space-x-2">
                                <Link
                                  href={`/students/${s.id}`}
                                  className="text-xs font-medium text-[var(--hinthar-navy)] hover:underline"
                                >
                                  Record / PDF
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => setUnfreezeTarget(s)}
                                  className="rounded-none border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] px-2.5 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                                >
                                  Unfreeze
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(unfreezeTarget)}
        title="Unfreeze Student?"
        description={
          unfreezeTarget
            ? `Restore ${unfreezeTarget.name} (${unfreezeTarget.uniqueCode}) in ${unfreezeTarget.className || "their batch"} to ACTIVE? Their past records stay intact.`
            : ""
        }
        confirmLabel={unfreezing ? "Restoring..." : "Unfreeze Student"}
        onCancel={() => setUnfreezeTarget(null)}
        onConfirm={handleConfirmUnfreeze}
      />
    </div>
  );
}
