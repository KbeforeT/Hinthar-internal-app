"use client";

import React from "react";
import type { CampusItem, LevelOption } from "../../types";

export type CohortFormState = {
  selectedLevelKey: string;
  cohortLetter: string;
  subCohortNumber: string;
  campusId: string;
  room: string;
};

interface ClassFormProps {
  form: CohortFormState;
  levels: LevelOption[];
  campuses: CampusItem[];
  resultingIdentifier: string;
  isEditing: boolean;
  saving: boolean;
  inputClass: string;
  onChange: (next: CohortFormState) => void;
  onCancel: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

const BUILTIN_LEVEL_TITLES = [
  "IAL (A Level)",
  "IGCSE",
  "Year 1",
  "Year 2",
  "Year 3",
  "Year 4",
  "Year 5",
  "Year 6",
  "Year 7",
  "Year 8",
  "Year 9",
];

export function ClassForm({
  form,
  levels,
  campuses,
  resultingIdentifier,
  isEditing,
  saving,
  inputClass,
  onChange,
  onCancel,
  onSubmit,
}: ClassFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="border-b border-zinc-200 pb-3">
        <h3 className="text-base font-semibold text-zinc-900">
          {isEditing ? "Update Academic Class" : "Create Academic Class"}
        </h3>
      </div>

      <div>
        <label className="block text-xs font-medium text-zinc-700 mb-1.5">
          EDUCATION LEVEL <span className="text-zinc-400">*</span>
        </label>
        <select
          value={form.selectedLevelKey || ""}
          onChange={(e) => onChange({ ...form, selectedLevelKey: e.target.value })}
          className={inputClass}
        >
          <option value="IGCSE">IGCSE</option>
          <option value="Year 1">Year 1</option>
          <option value="Year 2">Year 2</option>
          <option value="Year 3">Year 3</option>
          <option value="Year 4">Year 4</option>
          <option value="Year 5">Year 5</option>
          <option value="Year 6">Year 6</option>
          <option value="Year 7">Year 7</option>
          <option value="Year 8">Year 8</option>
          <option value="Year 9">Year 9</option>
          {levels
            .filter((lvl) => !BUILTIN_LEVEL_TITLES.includes(String(lvl.title || "")))
            .map((lvl) => (
              <option key={String(lvl.id || lvl.title)} value={String(lvl.id || lvl.title)}>
                {lvl.title}
              </option>
            ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-zinc-700 mb-1.5">
          CLASS LETTER <span className="text-zinc-400">*</span>
        </label>
        <input
          maxLength={1}
          value={form.cohortLetter ?? ""}
          onChange={(e) =>
            onChange({
              ...form,
              cohortLetter: e.target.value.replace(/[^a-zA-Z]/g, "").toUpperCase(),
            })
          }
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-zinc-700 mb-1.5">
          SUB-CLASS NUMBER
        </label>
        <input
          inputMode="numeric"
          value={form.subCohortNumber ?? ""}
          onChange={(e) =>
            onChange({
              ...form,
              subCohortNumber: e.target.value.replace(/[^\d]/g, ""),
            })
          }
          className={inputClass}
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-zinc-700 mb-1.5">
          CAMPUS
        </label>
        <select
          value={form.campusId}
          onChange={(e) => {
            const cid = e.target.value;
            const cmp = campuses.find((c) => c.id === cid);
            onChange({
              ...form,
              campusId: cid,
              room: cmp?.name || form.room,
            });
          }}
          className={inputClass}
        >
          <option value="">-- Select Campus --</option>
          {campuses.map((cmp) => (
            <option key={cmp.id} value={cmp.id}>
              {cmp.name} ({cmp.campusCode})
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-between border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 text-xs">
        <span className="font-medium text-zinc-500">RESULTING IDENTIFIER:</span>
        <span className="border-l border-zinc-300 pl-3 font-medium text-zinc-700">
          {resultingIdentifier || "?"}
        </span>
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-zinc-200">
        <button
          type="button"
          onClick={onCancel}
          className="border border-zinc-300 bg-transparent px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
        >
          CANCEL
        </button>
        <button
          type="submit"
          disabled={saving}
          className="bg-zinc-800 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-700 disabled:opacity-50"
        >
          {saving ? "SAVING..." : isEditing ? "UPDATE CLASS" : "CREATE CLASS"}
        </button>
      </div>
    </form>
  );
}
