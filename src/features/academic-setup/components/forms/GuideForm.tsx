"use client";

import React from "react";
import type { CampusItem } from "../../types";

export type GuideFormState = {
  guideCode: string;
  fullName: string;
  phone: string;
  email: string;
  specialty: string;
  hourlyRate: string;
  campusId: string;
};

interface GuideFormProps {
  form: GuideFormState;
  campuses: CampusItem[];
  isEditing: boolean;
  saving: boolean;
  inputClass: string;
  mutedTextClass: string;
  primaryBtnClass: string;
  onChange: (next: GuideFormState) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function GuideForm({
  form,
  campuses,
  isEditing,
  saving,
  inputClass,
  mutedTextClass,
  primaryBtnClass,
  onChange,
  onSubmit,
}: GuideFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
          Guide Full Name *
        </label>
        <input
          required
          value={form.fullName}
          onChange={(e) => onChange({ ...form, fullName: e.target.value })}
          className={inputClass}
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
            Guide Code
          </label>
          <input
            placeholder="e.g. GDE-001"
            value={form.guideCode}
            onChange={(e) => onChange({ ...form, guideCode: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
            Campus
          </label>
          <select
            value={form.campusId}
            onChange={(e) => onChange({ ...form, campusId: e.target.value })}
            className={inputClass}
          >
            <option value="">-- Select Campus --</option>
            {campuses.map((cmp) => (
              <option key={cmp.id} value={cmp.id}>
                {cmp.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
            Specialty / Role
          </label>
          <input
            value={form.specialty}
            onChange={(e) => onChange({ ...form, specialty: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
            Hourly Rate (MMK)
          </label>
          <input
            type="number"
            min={0}
            value={form.hourlyRate}
            onChange={(e) => onChange({ ...form, hourlyRate: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>
      <button type="submit" disabled={saving} className={`w-full ${primaryBtnClass}`}>
        {saving ? "Saving..." : isEditing ? "Update Guide" : "Save Guide"}
      </button>
    </form>
  );
}
