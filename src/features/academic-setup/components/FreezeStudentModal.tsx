"use client";

import React, { useState } from "react";
import type { StudentItem } from "../types";

export interface FreezeFormState {
  leftAt: string;
  leftReason: string;
  leftNote: string;
}

interface FreezeStudentModalProps {
  student: StudentItem;
  saving: boolean;
  onClose: () => void;
  onSubmit: (payload: FreezeFormState) => void;
}

function todayLocalDate(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

export function FreezeStudentModal({
  student,
  saving,
  onClose,
  onSubmit,
}: FreezeStudentModalProps) {
  const [form, setForm] = useState<FreezeFormState>({
    leftAt: todayLocalDate(),
    leftReason: "",
    leftNote: "",
  });

  const reasonMissing = form.leftReason.trim().length === 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (reasonMissing) return;
          onSubmit({
            leftAt: form.leftAt,
            leftReason: form.leftReason.trim(),
            leftNote: form.leftNote.trim(),
          });
        }}
        className="w-full max-w-md space-y-4 rounded-none border border-zinc-200 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-zinc-200 pb-3">
          <div>
            <h3 className="text-base font-bold text-zinc-900">Mark Student as Left</h3>
            <p className="text-xs text-zinc-500">
              {student.name} ({student.uniqueCode}) keeps their class and history for this
              academic year. They are excluded from rosters from the day after the leave date.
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

        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-600">
            Last day present *
          </label>
          <input
            type="date"
            required
            value={form.leftAt}
            onChange={(e) => setForm({ ...form, leftAt: e.target.value })}
            className="w-full rounded-none border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-600">Reason *</label>
          <textarea
            required
            rows={3}
            value={form.leftReason}
            onChange={(e) => setForm({ ...form, leftReason: e.target.value })}
            placeholder="e.g. Family relocated to Mandalay"
            className="w-full rounded-none border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-600">
            Internal note (optional)
          </label>
          <input
            value={form.leftNote}
            onChange={(e) => setForm({ ...form, leftNote: e.target.value })}
            placeholder="e.g. Transfer letter received"
            className="w-full rounded-none border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
          />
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
            disabled={saving || reasonMissing}
            className="rounded-none bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-black disabled:opacity-50"
          >
            {saving ? "Saving..." : "Freeze (Mark as Left)"}
          </button>
        </div>
      </form>
    </div>
  );
}
