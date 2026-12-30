"use client";

import React from "react";
import type { StudentItem } from "../../types";

export type ParentFormState = {
  parentCode: string;
  name: string;
  phone: string;
  email: string;
  studentIds: number[];
};

interface ParentFormProps {
  form: ParentFormState;
  students: StudentItem[];
  selectedStudentId: string;
  selectedParentStudents: StudentItem[];
  isEditing: boolean;
  saving: boolean;
  inputClass: string;
  mutedTextClass: string;
  primaryBtnClass: string;
  onChange: (next: ParentFormState) => void;
  onSelectedStudentIdChange: (value: string) => void;
  onAddStudent: () => void;
  onRemoveStudent: (id: number) => void;
  onCancel: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function ParentForm({
  form,
  students,
  selectedStudentId,
  selectedParentStudents,
  isEditing,
  saving,
  inputClass,
  mutedTextClass,
  primaryBtnClass,
  onChange,
  onSelectedStudentIdChange,
  onAddStudent,
  onRemoveStudent,
  onCancel,
  onSubmit,
}: ParentFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Guardian Name *
        </label>
        <input
          required
          value={form.name}
          onChange={(e) => onChange({ ...form, name: e.target.value })}
          className={inputClass}
        />
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Guardian ID
        </label>
        <input
          value={form.parentCode}
          onChange={(e) => onChange({ ...form, parentCode: e.target.value })}
          className={inputClass}
        />
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Phone
        </label>
        <input
          value={form.phone}
          onChange={(e) => onChange({ ...form, phone: e.target.value })}
          className={inputClass}
        />
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Email
        </label>
        <input
          type="email"
          value={form.email}
          onChange={(e) => onChange({ ...form, email: e.target.value })}
          className={inputClass}
        />
      </div>
      <div className="space-y-2 pt-2 border-t border-zinc-200/40">
        <label className={`block text-xs font-mono uppercase ${mutedTextClass}`}>
          Link Son / Daughter ({form.studentIds.length} Selected)
        </label>
        <div className="flex items-center gap-2">
          <select
            value={selectedStudentId}
            onChange={(e) => onSelectedStudentIdChange(e.target.value)}
            className={inputClass}
          >
            <option value="">-- Choose a student --</option>
            {students.map((st) => (
              <option key={st.id} value={String(st.id)}>
                {st.name} ({st.uniqueCode})
                {st.parent ? ` [Linked: ${st.parent.parentCode}]` : ""}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onAddStudent}
            disabled={!selectedStudentId}
            className="rounded-none border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-100 disabled:opacity-40"
          >
            + Add
          </button>
        </div>

        {selectedParentStudents.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {selectedParentStudents.map((st) => (
              <span
                key={st.id}
                className="inline-flex items-center gap-1.5 rounded-none bg-zinc-900 px-2.5 py-1 text-xs text-white"
              >
                <span>
                  {st.name} ({st.uniqueCode})
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveStudent(st.id)}
                  aria-label={`Remove ${st.name}`}
                  className="text-zinc-300 hover:text-white"
                >
                  &times;
                </button>
              </span>
            ))}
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
          {saving ? "Saving..." : isEditing ? "Save Guardian" : "+ Create Guardian"}
        </button>
      </div>
    </form>
  );
}
