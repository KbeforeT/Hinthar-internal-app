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

export function FrozenStudentsWorkspace() {
  const { user } = useAuth();
  const canManage = ALLOWED_ROLES.has((user?.role || "").toUpperCase());

  const [students, setStudents] = useState<FrozenStudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("ALL");
  const [unfreezeTarget, setUnfreezeTarget] = useState<FrozenStudentRow | null>(null);
  const [unfreezing, setUnfreezing] = useState(false);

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
        const rows: FrozenStudentRow[] = Array.isArray(data)
          ? data
          : Array.isArray(data?.students)
            ? data.students
            : Array.isArray(data?.results)
              ? data.results
              : [];
        const frozenOnly = rows
          .filter((s) => Boolean(s.isFrozen))
          .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
        setStudents(frozenOnly);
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
      const rows: FrozenStudentRow[] = Array.isArray(data)
        ? data
        : Array.isArray(data?.students)
          ? data.students
          : Array.isArray(data?.results)
            ? data.results
            : [];
      setStudents(
        rows
          .filter((s) => Boolean(s.isFrozen))
          .sort((a, b) => (a.name || "").localeCompare(b.name || ""))
      );
    } catch {
      setError("Could not connect to server.");
    } finally {
      setLoading(false);
    }
  };

  const levelOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of students) {
      const label = s.level?.title?.trim() || "Unassigned";
      counts.set(label, (counts.get(label) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [students]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      const lvl = s.level?.title?.trim() || "Unassigned";
      if (selectedLevel !== "ALL" && lvl !== selectedLevel) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.uniqueCode.toLowerCase().includes(q) ||
        (s.className || "").toLowerCase().includes(q) ||
        (s.parent?.name || "").toLowerCase().includes(q) ||
        (s.guardianContact || "").toLowerCase().includes(q)
      );
    });
  }, [students, selectedLevel, query]);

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
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        Only <strong>Student Service Admin</strong>, <strong>Admin</strong>, and{" "}
        <strong>Super Admin</strong> can view or manage frozen students.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Frozen Students
            </h1>
            <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
              {students.length} archived
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Preserved records for frozen students. Gate QR check-in is blocked while attendance, enrollments, and notices remain safely saved.
          </p>
        </div>
        <button
          type="button"
          onClick={reload}
          disabled={loading}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {toast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {toast}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Dynamic Level Filters + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedLevel("ALL")}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
              selectedLevel === "ALL"
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            All ({students.length})
          </button>
          {levelOptions.map(([label, count]) => (
            <button
              key={label}
              type="button"
              onClick={() => setSelectedLevel(label)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                selectedLevel === label
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {label} ({count})
            </button>
          ))}
        </div>

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search frozen student by name, ID, class, or guardian..."
          className="w-full max-w-sm rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading frozen students...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            {students.length === 0
              ? "No frozen students right now."
              : "No frozen students match your search."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Student ID</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Level &amp; Batch</th>
                  <th className="px-4 py-3">Last Class</th>
                  <th className="px-4 py-3">Guardian</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                      {s.uniqueCode}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/students/${s.id}`}
                          className="font-medium text-slate-900 hover:text-blue-600 hover:underline"
                        >
                          {s.name}
                        </Link>
                        <span className="rounded-md border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-sky-700">
                          Frozen
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      <div>{s.level?.title || "—"}</div>
                      {s.academicYear && (
                        <div className="text-[11px] text-slate-400">{s.academicYear}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700 whitespace-nowrap">
                      {s.className || "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {s.parent?.name || s.guardianContact || "—"}
                      {s.parent?.phone && (
                        <div className="text-[11px] text-slate-400">{s.parent.phone}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/students/${s.id}`}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          View Profile
                        </Link>
                        <button
                          type="button"
                          onClick={() => setUnfreezeTarget(s)}
                          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          Unfreeze
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(unfreezeTarget)}
        title="Unfreeze Student Account"
        description={
          unfreezeTarget
            ? `Restore active status for ${unfreezeTarget.name} (${unfreezeTarget.uniqueCode})? They will be able to scan QR at the gate and appear in active rolls again.`
            : ""
        }
        confirmLabel="Unfreeze"
        loading={unfreezing}
        onCancel={() => setUnfreezeTarget(null)}
        onConfirm={handleConfirmUnfreeze}
      />
    </div>
  );
}
