"use client";

import React from "react";

export type CampusFormState = {
  campusCode: string;
  name: string;
  address: string;
  phone: string;
  notes: string;
};

interface CampusFormProps {
  form: CampusFormState;
  isEditing: boolean;
  saving: boolean;
  inputClass: string;
  mutedTextClass: string;
  primaryBtnClass: string;
  onChange: (next: CampusFormState) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function CampusForm({
  form,
  isEditing,
  saving,
  inputClass,
  mutedTextClass,
  primaryBtnClass,
  onChange,
  onSubmit,
}: CampusFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Campus Name *
        </label>
        <input
          required
          placeholder="e.g. Shwe Padauk"
          value={form.name}
          onChange={(e) => onChange({ ...form, name: e.target.value })}
          className={inputClass}
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
            Campus Code
          </label>
          <input
            placeholder="e.g. CMP-SP"
            value={form.campusCode}
            onChange={(e) => onChange({ ...form, campusCode: e.target.value })}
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
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Address
        </label>
        <input
          value={form.address}
          onChange={(e) => onChange({ ...form, address: e.target.value })}
          className={inputClass}
        />
      </div>
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Notes
        </label>
        <input
          value={form.notes}
          onChange={(e) => onChange({ ...form, notes: e.target.value })}
          className={inputClass}
        />
      </div>
      <button type="submit" disabled={saving} className={`w-full ${primaryBtnClass}`}>
        {saving ? "Saving..." : isEditing ? "Update Campus" : "Save Campus"}
      </button>
    </form>
  );
}
