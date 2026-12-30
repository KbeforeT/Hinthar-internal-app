"use client";

import React, { useEffect, useState } from "react";
import type { CloseYearPreviewPayload } from "./types";

interface Props {
  academicYearId: string;
  academicYearLabel: string;
  onClose: () => void;
  onClosed: () => void;
}

export function CloseYearConfirmModal({
  academicYearId,
  academicYearLabel,
  onClose,
  onClosed,
}: Props) {
  const [preview, setPreview] = useState<CloseYearPreviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmEarlyClose, setConfirmEarlyClose] = useState(false);
  const [closeReason, setCloseReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(
          `/api/academics/years/${encodeURIComponent(academicYearId)}/close-preview`,
          { cache: "no-store" },
        );
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) {
          setError(data?.message || "Failed to load year-close preview.");
          return;
        }
        setPreview(data as CloseYearPreviewPayload);
      } catch {
        if (active) setError("Could not reach server for close preview.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [academicYearId]);

  const blockedByStart = Boolean(preview?.cannotCloseBeforeStart);
  const earlyCloseNeedsConfirm =
    Boolean(preview?.isEarlyClose) &&
    (!confirmEarlyClose || closeReason.trim().length === 0);

  async function handleConfirmClose(e: React.FormEvent) {
    e.preventDefault();
    if (!preview || blockedByStart || earlyCloseNeedsConfirm) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(
        `/api/academics/years/${encodeURIComponent(academicYearId)}/close`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            confirmEarlyClose: preview.isEarlyClose ? confirmEarlyClose : undefined,
            closeReason: closeReason.trim() || undefined,
          }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || `Failed to close academic year (${res.status})`);
        return;
      }
      onClosed();
    } catch {
      setError("Network error while closing academic year.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <form
        onSubmit={handleConfirmClose}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between border-b border-zinc-200 pb-3">
          <div>
            <h3 className="text-base font-bold text-zinc-900">
              Close &amp; Archive Academic Year?
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              <strong>{academicYearLabel}</strong> — Permanent Read-Only Snapshot
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-none border border-zinc-300 px-2.5 py-1 text-xs text-zinc-700 hover:bg-zinc-100"
          >
            ✕
          </button>
        </div>

        {loading && (
          <div className="py-6 text-center text-xs text-zinc-500">
            Calculating enrollment snapshot &amp; date checks...
          </div>
        )}

        {error && (
          <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {preview && (
          <div className="space-y-4 text-xs">
            <div className="rounded-none border border-zinc-200 bg-zinc-50 p-3.5 space-y-2">
              <div className="font-semibold text-zinc-900">
                The following records will be snapshotted and become strictly READ-ONLY forever:
              </div>
              <ul className="list-disc space-y-1 pl-5 text-zinc-700">
                {preview.willLock.readOnlyItems.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              {preview.willLock.classes.length > 0 && (
                <div className="pt-1 text-[11px] text-zinc-500">
                  <strong>Classes:</strong> {preview.willLock.classes.join(", ")}
                </div>
              )}
              <div className="rounded-none border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900">
                No edits can be made to this archived year by anyone after closing (enforced in
                the UI, API, and PostgreSQL database triggers). Later changes to a student in
                future batches will never alter this closed year.
              </div>
            </div>

            {preview.dateWarnings.length > 0 && (
              <div className="rounded-none border border-amber-300 bg-amber-50 p-3 text-amber-900 space-y-1">
                <div className="font-bold">Date Sanity Notice</div>
                {preview.dateWarnings.map((w) => (
                  <p key={w}>{w}</p>
                ))}
              </div>
            )}

            {preview.cannotCloseBeforeStart && (
              <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] p-3 font-medium text-red-800">
                Cannot close this academic year because today ({preview.today}) is before its
                start date ({preview.academicYear.startDate}).
              </div>
            )}

            {preview.isEarlyClose && (
              <div className="rounded-none border border-amber-300 bg-amber-50 p-3.5 space-y-2.5 text-amber-950">
                <div className="font-bold text-amber-900">
                  Early Close Warning ({preview.daysBeforeEnd} day(s) before end date)
                </div>
                <p>
                  Today is <strong>{preview.today}</strong>, while this batch&apos;s scheduled end
                  date is <strong>{preview.academicYear.endDate}</strong>.
                </p>
                <label className="flex items-start gap-2 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirmEarlyClose}
                    onChange={(e) => setConfirmEarlyClose(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    I confirm closing this batch early before {preview.academicYear.endDate}.
                  </span>
                </label>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-amber-900">
                    Reason for Early Close *
                  </label>
                  <input
                    type="text"
                    required
                    value={closeReason}
                    onChange={(e) => setCloseReason(e.target.value)}
                    placeholder="e.g. Final exams completed ahead of schedule"
                    className="w-full rounded-none border border-amber-300 bg-white px-3 py-1.5 text-xs text-zinc-900"
                  />
                </div>
              </div>
            )}

            {!preview.isEarlyClose && !preview.cannotCloseBeforeStart && (
              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-600">
                  Closing Note (optional, stored in Audit Log)
                </label>
                <input
                  type="text"
                  value={closeReason}
                  onChange={(e) => setCloseReason(e.target.value)}
                  placeholder="e.g. Official end-of-batch close"
                  className="w-full rounded-none border border-zinc-300 bg-white px-3 py-1.5 text-xs text-zinc-900"
                />
              </div>
            )}
          </div>
        )}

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
            disabled={loading || submitting || !preview || blockedByStart || earlyCloseNeedsConfirm}
            className="rounded-none bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
          >
            {submitting ? "Snapshotting & Closing..." : "Close Year Permanently"}
          </button>
        </div>
      </form>
    </div>
  );
}
