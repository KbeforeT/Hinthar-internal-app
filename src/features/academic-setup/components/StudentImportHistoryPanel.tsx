"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { getStatusChipClass } from "@/constant/resources/status-badge";

interface HistoryItem {
  id: string;
  rowNumber: number;
  action: string;
  status: string;
  changedFieldsJson: string | null;
  createdAt: string;
  batch: {
    id: string;
    kind: string;
    fileName: string | null;
    status: string;
    importedByEmail: string | null;
    committedAt: string | null;
    createdAt: string;
  };
}

export function StudentImportHistoryPanel({ studentId }: { studentId: number }) {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(
      `/api/academics/import-batches/entity-history?entityType=STUDENT&entityId=${encodeURIComponent(String(studentId))}`,
      { cache: "no-store" },
    )
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => {
        if (active) setItems(Array.isArray(d?.items) ? d.items : []);
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [studentId]);

  return (
    <section className="rounded-none border border-black/[0.08] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-2xs space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-[var(--hinthar-text)]">Import &amp; Change History</h3>
        <span className="text-[11px] text-[var(--hinthar-muted)]">{items.length} record(s)</span>
      </div>

      {loading ? (
        <p className="text-xs text-[var(--hinthar-muted)]">Loading import history...</p>
      ) : items.length === 0 ? (
        <p className="text-xs text-[var(--hinthar-muted)]">No import history for this student.</p>
      ) : (
        <div className="overflow-x-auto rounded-none border border-black/[0.06]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-black/[0.06] bg-[var(--hinthar-navy-light)] text-[11px] font-semibold text-[var(--hinthar-muted)]">
              <tr>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Actor</th>
                <th className="px-3 py-2">File / Row</th>
                <th className="px-3 py-2">Changed</th>
                <th className="px-3 py-2">Batch</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05]">
              {items.map((item) => {
                const changed = item.changedFieldsJson
                  ? (JSON.parse(item.changedFieldsJson) as string[]).join(", ")
                  : item.action;
                return (
                  <tr key={item.id}>
                    <td className="whitespace-nowrap px-3 py-2 text-[var(--hinthar-muted)]">
                      {new Date(item.batch.committedAt || item.createdAt).toLocaleString()}
                    </td>
                    <td className="px-3 py-2">{item.batch.importedByEmail || "-"}</td>
                    <td className="px-3 py-2 font-mono text-[11px]">
                      {item.batch.fileName || item.batch.kind} #{item.rowNumber}
                    </td>
                    <td className="px-3 py-2">{changed || "-"}</td>
                    <td className="px-3 py-2">
                      <Link
                        href={`/data-imports?batchId=${encodeURIComponent(item.batch.id)}`}
                        className="inline-flex items-center gap-1.5 text-[var(--hinthar-navy)] hover:underline"
                      >
                        <span className={getStatusChipClass(item.batch.status)}>{item.batch.status}</span>
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
