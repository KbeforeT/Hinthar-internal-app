"use client";

import React from "react";
import { resolveStudentLevelTitle, type ClassItem, type StudentItem } from "../../types";

interface StudentsTableProps {
  students: StudentItem[];
  classes: ClassItem[];
  studentSearch: string;
  showFrozenStudents: boolean;
  frozenCount: number;
  showInactiveStudents?: boolean;
  inactiveCount?: number;
  canManageInactive?: boolean;
  surfaceClass: string;
  mutedTextClass: string;
  onSearchChange: (value: string) => void;
  onToggleShowFrozen: () => void;
  onToggleShowInactive?: () => void;
  onViewQr: (student: StudentItem) => void;
  onEdit: (student: StudentItem) => void;
  onToggleFreeze: (student: StudentItem) => void;
  onToggleInactive?: (student: StudentItem) => void;
}

export function StudentsTable({
  students,
  classes,
  studentSearch,
  showFrozenStudents,
  frozenCount,
  showInactiveStudents = false,
  inactiveCount = 0,
  canManageInactive = false,
  surfaceClass,
  mutedTextClass,
  onSearchChange,
  onToggleShowFrozen,
  onToggleShowInactive,
  onViewQr,
  onEdit,
  onToggleFreeze,
  onToggleInactive,
}: StudentsTableProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={studentSearch}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by name, major, series, or class..."
            aria-label="Search students"
            className="h-9 w-full sm:w-80 rounded-none border border-black/[0.1] bg-white px-3 text-sm text-[var(--hinthar-text)] outline-none"
          />
          <button
            type="button"
            onClick={onToggleShowFrozen}
            className={`h-9 rounded-none border px-3 text-xs font-semibold transition ${
              showFrozenStudents
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "border-black/[0.1] bg-white text-zinc-700 hover:bg-zinc-100"
            }`}
          >
            {showFrozenStudents ? `Showing Frozen (${frozenCount})` : `Frozen (${frozenCount})`}
          </button>
          {onToggleShowInactive && (
            <button
              type="button"
              onClick={onToggleShowInactive}
              className={`h-9 rounded-none border px-3 text-xs font-semibold transition ${
                showInactiveStudents
                  ? "border-zinc-700 bg-zinc-700 text-white"
                  : "border-black/[0.1] bg-white text-zinc-600 hover:bg-zinc-100"
              }`}
            >
              {showInactiveStudents
                ? `Showing Inactive (${inactiveCount})`
                : `Inactive (${inactiveCount})`}
            </button>
          )}
        </div>
        <span className="text-xs text-[var(--hinthar-muted)]">{students.length} student(s)</span>
      </div>
      <div className={`rounded-none border overflow-x-auto ${surfaceClass}`}>
        <table className="w-full text-left text-[13px] font-sans tabular-nums">
          <thead className={`border-b text-[11px] font-medium tracking-[0.06em] uppercase ${mutedTextClass}`}>
            <tr>
              <th className="px-4 py-3.5">Code</th>
              <th className="px-4 py-3.5">Name</th>
              <th className="px-4 py-3.5">Email</th>
              <th className="px-4 py-3.5">Year</th>
              <th className="px-4 py-3.5">Level</th>
              <th className="px-4 py-3.5">Class</th>
              <th className="px-4 py-3.5">Major</th>
              <th className="px-4 py-3.5">Subjects</th>
              <th className="px-4 py-3.5 text-right text-xs font-medium">Action</th>
            </tr>
          </thead>
          <tbody>
            {students.length === 0 ? (
              <tr>
                <td colSpan={9} className={`px-4 py-6 text-center font-mono ${mutedTextClass}`}>
                  No student records found.
                </td>
              </tr>
            ) : (
              students.map((s) => {
                const isFrozen = Boolean(s.isFrozen || s.accountStatus === "FROZEN");
                const isInactive = !isFrozen && s.accountStatus === "INACTIVE";
                return (
                <tr
                  key={s.id}
                  className={`border-b last:border-b-0 border-zinc-200/60 transition-colors ${
                    isInactive ? "bg-zinc-100/80 text-zinc-400" : "hover:bg-zinc-50/80"
                  }`}
                >
                  <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">{s.uniqueCode}</td>
                  <td className="px-4 py-3.5 font-medium">
                    <div className="flex items-center gap-2">
                      <span>{s.name}</span>
                      {isFrozen && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-amber-800">
                          FROZEN
                        </span>
                      )}
                      {isInactive && (
                        <span className="rounded bg-zinc-200 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-zinc-700">
                          INACTIVE
                        </span>
                      )}
                    </div>
                    {(s.dateOfBirth || s.enrollmentDate || s.guardianContact || s.parent?.name || s.examCandidateNumber) && (
                      <div className={`mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] font-mono ${mutedTextClass}`}>
                        {s.dateOfBirth && <span>DOB: {s.dateOfBirth}</span>}
                        {s.enrollmentDate && <span>Enrolled: {s.enrollmentDate}</span>}
                        {(s.parent?.name || s.guardianContact) && (
                          <span>
                            Guardian: {s.parent?.name || s.guardianContact}
                            {s.parent?.phone ? ` (${s.parent.phone})` : ""}
                          </span>
                        )}
                        {s.examCandidateNumber && <span>UCI: {s.examCandidateNumber}</span>}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5">{s.email || "-"}</td>
                  <td className="px-4 py-3.5">{s.academicYear || "-"}</td>
                  <td className="px-4 py-3.5">{s.level?.title || resolveStudentLevelTitle(s.className, classes) || "-"}</td>
                  <td className="px-4 py-3.5">{s.className && classes.some((c) => c.title === s.className || c.classCode === s.className) ? s.className : "-"}</td>
                  <td className="px-4 py-3.5">{s.major?.title || "-"}</td>
                  <td className="px-4 py-3.5">
                    {Array.isArray(s.courses) && s.courses.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {s.courses.map((c) => (
                          <span
                            key={c.id}
                            className="inline-flex items-center rounded border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-800"
                          >
                            {c.title}
                          </span>
                        ))}
                      </div>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right text-xs font-medium">
                    <div className="inline-flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onViewQr(s)}
                        className="inline-flex items-center gap-1 rounded border border-zinc-300 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100"
                      >
                        QR
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(s)}
                        className="inline-flex items-center rounded border border-zinc-300 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100"
                      >
                        Edit
                      </button>
                      {!isInactive && (
                        <button
                          type="button"
                          onClick={() => onToggleFreeze(s)}
                          className={`inline-flex items-center rounded border px-2.5 py-1 text-[11px] font-mono font-medium ${
                            isFrozen
                              ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                              : "border-amber-200 text-amber-700 hover:bg-amber-50"
                          }`}
                        >
                          {isFrozen ? "Unfreeze" : "Freeze"}
                        </button>
                      )}
                      {canManageInactive && onToggleInactive && !isFrozen && (
                        <button
                          type="button"
                          onClick={() => onToggleInactive(s)}
                          className={`inline-flex items-center rounded border px-2.5 py-1 text-[11px] font-mono font-medium ${
                            isInactive
                              ? "border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50"
                              : "border-red-200 text-red-700 hover:bg-red-50"
                          }`}
                        >
                          {isInactive ? "Reactivate" : "Mark Inactive"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
