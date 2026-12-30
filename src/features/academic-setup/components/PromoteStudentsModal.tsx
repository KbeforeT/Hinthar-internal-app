"use client";

import React from "react";
import type {
  CampusItem,
  ClassItem,
  PromoteFormState,
  StudentItem,
} from "../types";

interface PromoteStudentsModalProps {
  saving: boolean;
  promoteForm: PromoteFormState;
  promoteIds: number[];
  academicYears: { id: string; label: string }[];
  classes: ClassItem[];
  campuses: CampusItem[];
  students: StudentItem[];
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onFormChange: (next: PromoteFormState) => void;
  onPromoteIdsChange: React.Dispatch<React.SetStateAction<number[]>>;
}

export function PromoteStudentsModal({
  saving,
  promoteForm,
  promoteIds,
  academicYears,
  classes,
  campuses,
  students,
  onClose,
  onSubmit,
  onFormChange,
  onPromoteIdsChange,
}: PromoteStudentsModalProps) {
  const activeStudents = students.filter((s) => !s.isFrozen);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-lg rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
          <div>
            <h3 className="text-base font-bold text-zinc-900">Promote Students</h3>
            <p className="text-xs text-zinc-500">
              Creates a new year enrollment while preserving previous academic year history.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-zinc-300 px-2.5 py-1 text-xs text-zinc-700 hover:bg-zinc-100"
          >
            ✕
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600">
              Target Academic Year *
            </label>
            <select
              required
              value={promoteForm.targetAcademicYearId}
              onChange={(e) =>
                onFormChange({ ...promoteForm, targetAcademicYearId: e.target.value })
              }
              className="w-full rounded-none border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
            >
              <option value="">-- Select Year --</option>
              {academicYears.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600">
              Target Class (Optional)
            </label>
            <select
              value={promoteForm.targetClassId}
              onChange={(e) =>
                onFormChange({ ...promoteForm, targetClassId: e.target.value })
              }
              className="w-full rounded-none border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
            >
              <option value="">Keep current class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600">
              Target Campus (Optional)
            </label>
            <select
              value={promoteForm.targetCampusId}
              onChange={(e) =>
                onFormChange({ ...promoteForm, targetCampusId: e.target.value })
              }
              className="w-full rounded-none border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
            >
              <option value="">Keep current campus</option>
              {campuses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600">Note</label>
            <input
              value={promoteForm.notes}
              onChange={(e) => onFormChange({ ...promoteForm, notes: e.target.value })}
              placeholder="e.g. Promoted for 2027-2028"
              className="w-full rounded-none border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-zinc-700">
              Students Selected ({promoteIds.length})
            </span>
            <button
              type="button"
              onClick={() => {
                const activeIds = activeStudents.map((s) => s.id);
                onPromoteIdsChange(
                  promoteIds.length === activeIds.length ? [] : activeIds,
                );
              }}
              className="text-zinc-600 underline hover:text-zinc-900"
            >
              Toggle All
            </button>
          </div>
          <div className="max-h-48 overflow-y-auto divide-y divide-zinc-100 rounded-none border border-zinc-200">
            {activeStudents.map((s) => {
              const checked = promoteIds.includes(s.id);
              return (
                <label
                  key={s.id}
                  className="flex cursor-pointer items-center justify-between px-3 py-2 text-xs hover:bg-zinc-50"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        onPromoteIdsChange((prev) =>
                          checked ? prev.filter((id) => id !== s.id) : [...prev, s.id],
                        )
                      }
                    />
                    <span className="font-medium text-zinc-900">{s.name}</span>
                    <span className="font-mono text-zinc-400">{s.uniqueCode}</span>
                  </span>
                  <span className="text-zinc-500">{s.className || "-"}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-zinc-200 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-none border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || promoteIds.length === 0}
            className="rounded-none bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-black disabled:opacity-50"
          >
            {saving ? "Promoting..." : `Promote (${promoteIds.length})`}
          </button>
        </div>
      </form>
    </div>
  );
}
