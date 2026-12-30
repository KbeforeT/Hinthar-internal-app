"use client";

import React from "react";
import type { LevelOption, SubjectItem } from "../../types";

export type MajorFormState = {
  majorCode: string;
  title: string;
  description: string;
  levelId: string;
  courseIds: string[];
};

interface MajorFormProps {
  form: MajorFormState;
  levels: LevelOption[];
  subjects: SubjectItem[];
  isEditing: boolean;
  saving: boolean;
  inputClass: string;
  mutedTextClass: string;
  primaryBtnClass: string;
  onChange: React.Dispatch<React.SetStateAction<MajorFormState>>;
  onToggleCourse: (courseId: string) => void;
  onCancel: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function MajorForm({
  form,
  levels,
  subjects,
  isEditing,
  saving,
  inputClass,
  mutedTextClass,
  primaryBtnClass,
  onChange,
  onToggleCourse,
  onCancel,
  onSubmit,
}: MajorFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Major Title *
        </label>
        <input
          required
          value={form.title}
          onChange={(e) => onChange((prev) => ({ ...prev, title: e.target.value }))}
          className={inputClass}
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
            Major Code
          </label>
          <input
            value={form.majorCode}
            onChange={(e) => onChange((prev) => ({ ...prev, majorCode: e.target.value }))}
            className={inputClass}
          />
        </div>
        <div>
          <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
            Description
          </label>
          <input
            value={form.description}
            onChange={(e) => onChange((prev) => ({ ...prev, description: e.target.value }))}
            className={inputClass}
          />
        </div>
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Level (Optional)
        </label>
        <select
          value={form.levelId}
          onChange={(e) => onChange((prev) => ({ ...prev, levelId: e.target.value }))}
          className={inputClass}
        >
          <option value="">-- All / Any Level --</option>
          {levels
            .filter((l) => Boolean(l.id))
            .map((l) => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
        </select>
      </div>
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className={`block text-xs font-mono ${mutedTextClass}`}>
            Included Subjects
          </label>
          <span className={`text-[11px] font-mono ${mutedTextClass}`}>
            {form.courseIds.length} selected
          </span>
        </div>
        {subjects.length === 0 ? (
          <div className="rounded-none border border-dashed border-zinc-300 px-3 py-2 text-xs text-zinc-500">
            No subjects created yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-1.5 max-h-44 overflow-y-auto rounded-none border border-zinc-200 p-2 bg-zinc-50">
            {subjects.map((sub) => {
              const checked = form.courseIds.includes(sub.id);
              return (
                <label
                  key={sub.id}
                  className={`flex items-center justify-between gap-1.5 rounded border px-2 py-1.5 text-xs cursor-pointer transition ${
                    checked
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleCourse(sub.id)}
                    className="sr-only"
                  />
                  <span className="truncate font-medium">{sub.title}</span>
                  <span
                    className={`shrink-0 font-mono text-[10px] ${
                      checked ? "text-zinc-300" : "text-zinc-500"
                    }`}
                  >
                    {sub.courseCode}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>
      <div className="flex justify-end gap-2 pt-3 border-t border-zinc-200">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-none border border-zinc-300 bg-white px-4 py-2 text-sm text-zinc-900 hover:bg-zinc-100"
        >
          Cancel
        </button>
        <button type="submit" disabled={saving} className={primaryBtnClass}>
          {saving ? "Saving..." : isEditing ? "Save Major" : "+ Create Major"}
        </button>
      </div>
    </form>
  );
}
