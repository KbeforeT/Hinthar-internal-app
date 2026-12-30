"use client";

import React, { useMemo, useState } from "react";
import { schoolDate } from "@/lib/date-utils";
import type {
  SheetEnrollmentRow,
  SheetSubjectCatalogItem,
} from "./types";

interface Props {
  academicYearId: string;
  row: SheetEnrollmentRow;
  catalog: SheetSubjectCatalogItem[];
  readOnly: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export function SubjectChipsEditorModal({
  academicYearId,
  row,
  catalog,
  readOnly,
  onClose,
  onSaved,
}: Props) {
  const initialIds = useMemo(
    () => row.subjects.map((s) => s.courseId),
    [row.subjects],
  );
  const [selectedIds, setSelectedIds] = useState<string[]>(initialIds);
  const [effectiveDate, setEffectiveDate] = useState<string>(() => schoolDate());
  const [reason, setReason] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const initialSet = useMemo(() => new Set(initialIds), [initialIds]);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const addedTitles = useMemo(
    () =>
      catalog
        .filter((c) => selectedSet.has(c.id) && !initialSet.has(c.id))
        .map((c) => c.title),
    [catalog, selectedSet, initialSet],
  );

  const droppedTitles = useMemo(
    () =>
      catalog
        .filter((c) => initialSet.has(c.id) && !selectedSet.has(c.id))
        .map((c) => c.title),
    [catalog, selectedSet, initialSet],
  );

  const hasChanges = addedTitles.length > 0 || droppedTitles.length > 0;

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.courseCode.toLowerCase().includes(q) ||
        (c.levelTitle || "").toLowerCase().includes(q),
    );
  }, [catalog, search]);

  function toggleSubject(courseId: string) {
    if (readOnly) return;
    setSelectedIds((prev) =>
      prev.includes(courseId)
        ? prev.filter((id) => id !== courseId)
        : [...prev, courseId],
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (readOnly || !hasChanges) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch(
        `/api/academics/years/${encodeURIComponent(academicYearId)}/enrollments/${encodeURIComponent(row.enrollmentId)}/subjects`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            courseIds: selectedIds,
            effectiveDate,
            reason: reason.trim() || undefined,
          }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || `Failed to save subjects (${res.status})`);
        return;
      }
      onSaved();
    } catch {
      setError("Network error while updating subjects.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between border-b border-zinc-200 pb-3">
          <div>
            <h3 className="text-base font-bold text-zinc-900">
              {readOnly ? "Subjects & Change History" : "Edit Student Subjects"}
            </h3>
            <p className="mt-0.5 text-xs text-zinc-500">
              <strong>{row.studentName}</strong> ({row.studentCode}) · Class{" "}
              <strong>{row.classTitle}</strong>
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

        {error && (
          <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {!readOnly && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter 37 subjects..."
                className="h-8 w-56 rounded-none border border-zinc-300 bg-white px-2.5 text-xs text-zinc-900 outline-none focus:border-[#1B365D]"
              />
              <span className="text-xs font-medium text-zinc-600">
                {selectedIds.length} subject(s) selected
              </span>
            </div>

            <div className="grid max-h-52 grid-cols-2 gap-1.5 overflow-y-auto rounded-none border border-zinc-200 bg-zinc-50 p-2.5 sm:grid-cols-3">
              {filteredCatalog.map((subj) => {
                const active = selectedSet.has(subj.id);
                return (
                  <button
                    key={subj.id}
                    type="button"
                    onClick={() => toggleSubject(subj.id)}
                    className={`flex items-center justify-between rounded-none border px-2.5 py-1.5 text-left text-xs font-medium transition ${
                      active
                        ? "border-[#1B365D] bg-[#1B365D] text-white shadow-xs"
                        : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400"
                    }`}
                  >
                    <span className="truncate">{subj.title}</span>
                    <span
                      className={`ml-1.5 shrink-0 font-mono text-[10px] ${
                        active ? "text-blue-100" : "text-zinc-400"
                      }`}
                    >
                      {active ? "✓" : "+"}
                    </span>
                  </button>
                );
              })}
            </div>

            {hasChanges && (
              <div className="space-y-1.5 rounded-none border border-blue-200 bg-blue-50/60 p-3 text-xs">
                {addedTitles.length > 0 && (
                  <p className="text-emerald-800">
                    <strong>+ Adding:</strong> {addedTitles.join(", ")}
                  </p>
                )}
                {droppedTitles.length > 0 && (
                  <p className="text-amber-800">
                    <strong>− Dropping (history preserved):</strong>{" "}
                    {droppedTitles.join(", ")}
                  </p>
                )}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-600">
                  Change Effective Date *
                </label>
                <input
                  type="date"
                  required
                  value={effectiveDate}
                  onChange={(e) => setEffectiveDate(e.target.value)}
                  className="w-full rounded-none border border-zinc-300 bg-white px-3 py-1.5 text-xs text-zinc-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-zinc-600">
                  Change Note / Reason (optional)
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Switched from ICT to Computer Science"
                  className="w-full rounded-none border border-zinc-300 bg-white px-3 py-1.5 text-xs text-zinc-900"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-none border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || !hasChanges}
                className="rounded-none bg-[#1B365D] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#152a4a] disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Subject Changes"}
              </button>
            </div>
          </form>
        )}

        {/* Subject History Table */}
        <div className="space-y-2 border-t border-zinc-200 pt-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-700">
              Subject Change History ({row.subjectHistory.length})
            </h4>
            <span className="text-[11px] text-zinc-500">
              Current subjects = rows where End Date is empty
            </span>
          </div>

          {row.subjectHistory.length === 0 ? (
            <p className="text-xs text-zinc-500">No subject history recorded yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-none border border-zinc-200">
              <table className="min-w-full divide-y divide-zinc-200 text-left text-xs">
                <thead className="bg-zinc-50 text-zinc-600">
                  <tr>
                    <th className="px-3 py-2 font-medium">Subject</th>
                    <th className="px-3 py-2 font-medium">Start Date</th>
                    <th className="px-3 py-2 font-medium">End Date</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-3 py-2 font-medium">Changed By</th>
                    <th className="px-3 py-2 font-medium">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 bg-white">
                  {row.subjectHistory.map((h) => (
                    <tr key={h.id}>
                      <td className="px-3 py-2 font-medium text-zinc-900">
                        {h.title}{" "}
                        <span className="font-mono text-[10px] text-zinc-400">
                          ({h.courseCode})
                        </span>
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] text-zinc-700">
                        {h.startDate}
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] text-zinc-700">
                        {h.endDate || (
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-emerald-700">
                            Current
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-[11px] text-zinc-600">
                        {h.status}
                      </td>
                      <td className="px-3 py-2 text-[11px] text-zinc-600">
                        {h.changedBy || "-"}
                      </td>
                      <td className="px-3 py-2 text-[11px] text-zinc-500">
                        {h.reason || "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
