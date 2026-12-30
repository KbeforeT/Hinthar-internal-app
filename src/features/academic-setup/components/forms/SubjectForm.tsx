"use client";

import React from "react";
import type { LevelOption } from "../../types";

export type SubjectFormState = {
  courseCode: string;
  title: string;
  description: string;
  levelId: string;
};

interface SubjectFormProps {
  form: SubjectFormState;
  levels: LevelOption[];
  isEditing: boolean;
  saving: boolean;
  inputClass: string;
  mutedTextClass: string;
  primaryBtnClass: string;
  onChange: (next: SubjectFormState) => void;
  onCancel: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function SubjectForm({
  form,
  levels,
  isEditing,
  saving,
  inputClass,
  mutedTextClass,
  primaryBtnClass,
  onChange,
  onCancel,
  onSubmit,
}: SubjectFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Subject Name *
        </label>
        <input
          required
          value={form.title}
          onChange={(e) => onChange({ ...form, title: e.target.value })}
          className={inputClass}
        />
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Subject Code
        </label>
        <input
          value={form.courseCode}
          onChange={(e) => onChange({ ...form, courseCode: e.target.value })}
          className={inputClass}
        />
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Level (Optional)
        </label>
        <select
          value={form.levelId}
          onChange={(e) => onChange({ ...form, levelId: e.target.value })}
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
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Notes / Description
        </label>
        <input
          value={form.description}
          onChange={(e) => onChange({ ...form, description: e.target.value })}
          className={inputClass}
        />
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
          {saving ? "Saving..." : isEditing ? "Save Subject" : "+ Create Subject"}
        </button>
      </div>
    </form>
  );
}
