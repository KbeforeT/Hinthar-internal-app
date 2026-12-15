"use client";

import React from "react";

export type LevelFormState = {
  levelCode: string;
  title: string;
  sortOrder: string;
  stage: string;
};

interface LevelFormProps {
  form: LevelFormState;
  isEditing: boolean;
  saving: boolean;
  inputClass: string;
  mutedTextClass: string;
  primaryBtnClass: string;
  onChange: (next: LevelFormState) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function LevelForm({
  form,
  isEditing,
  saving,
  inputClass,
  mutedTextClass,
  primaryBtnClass,
  onChange,
  onSubmit,
}: LevelFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Level Title *
        </label>
        <input
          required
          placeholder="e.g. IGCSE O Level"
          value={form.title}
          onChange={(e) => onChange({ ...form, title: e.target.value })}
          className={inputClass}
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
            Level Code
          </label>
          <input
            placeholder="e.g. LVL-IGCSE"
            value={form.levelCode}
            onChange={(e) => onChange({ ...form, levelCode: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
            Sort Order
          </label>
          <input
            type="number"
            value={form.sortOrder}
            onChange={(e) => onChange({ ...form, sortOrder: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Stage (Optional)
        </label>
        <input
          placeholder="e.g. Secondary, Sixth Form"
          value={form.stage}
          onChange={(e) => onChange({ ...form, stage: e.target.value })}
          className={inputClass}
        />
      </div>
      <button type="submit" disabled={saving} className={`w-full ${primaryBtnClass}`}>
        {saving ? "Saving..." : isEditing ? "Update Level" : "Save Level"}
      </button>
    </form>
  );
}
