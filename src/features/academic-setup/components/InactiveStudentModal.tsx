"use client";

import React, { useState } from "react";
import { schoolDate } from "@/lib/date-utils";

export interface InactiveFormPayload {
  isInactive: boolean;
  date: string;
  reason: string;
}

interface InactiveStudentModalProps {
  student: {
    id: number;
    uniqueCode: string;
    name: string;
    accountStatus?: string | null;
  };
  mode: "deactivate" | "reactivate";
  saving: boolean;
  onClose: () => void;
  onSubmit: (payload: InactiveFormPayload) => void;
}

export function InactiveStudentModal({
  student,
  mode,
  saving,
  onClose,
  onSubmit,
}: InactiveStudentModalProps) {
  const [date, setDate] = useState<string>(() => schoolDate());
  const [reason, setReason] = useState<string>("");

  const isDeactivate = mode === "deactivate";
  const reasonMissing = reason.trim().length === 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (reasonMissing) return;
          onSubmit({
            isInactive: isDeactivate,
            date,
            reason: reason.trim(),
          });
        }}
        className="w-full max-w-md space-y-4 rounded-none border border-zinc-200 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-zinc-200 pb-3">
          <div>
            <h3 className="text-base font-bold text-zinc-900">
              {isDeactivate ? "Mark Student as Inactive (Left School)" : "Reactivate Student"}
            </h3>
            <p className="mt-1 text-xs text-zinc-500">
              {isDeactivate ? (
                <>
                  <strong>{student.name}</strong> ({student.uniqueCode}) will be hidden from active
                  lists, attendance, gate check-in, and new fee invoices, while staying greyed out
                  in class sheets, history, and Excel exports. (Separate from Frozen Students.)
                </>
              ) : (
                <>
                  Restore <strong>{student.name}</strong> ({student.uniqueCode}) to{" "}
                  <strong>ACTIVE</strong> status and record an audit log entry.
                </>
              )}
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
            {isDeactivate ? "Date Left School *" : "Reactivation Date *"}
          </label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-none border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-600">
            {isDeactivate ? "Reason for Leaving *" : "Reactivation Reason (Audit Log) *"}
          </label>
          <textarea
            required
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              isDeactivate
                ? "e.g. Transferred to another school / Completed studies abroad"
                : "e.g. Re-enrolled for current batch"
            }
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
            className={`rounded-none px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 ${
              isDeactivate
                ? "bg-red-600 hover:bg-red-700"
                : "bg-emerald-600 hover:bg-emerald-700"
            }`}
          >
            {saving
              ? "Saving..."
              : isDeactivate
                ? "Mark as Inactive"
                : "Reactivate Student"}
          </button>
        </div>
      </form>
    </div>
  );
}
