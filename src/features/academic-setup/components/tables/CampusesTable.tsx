"use client";

import React from "react";
import type { CampusItem } from "../../types";

interface CampusesTableProps {
  campuses: CampusItem[];
  surfaceClass: string;
  mutedTextClass: string;
  onEdit: (campus: CampusItem) => void;
  onDelete: (id: string, name: string) => void;
}

export function CampusesTable({
  campuses,
  surfaceClass,
  mutedTextClass,
  onEdit,
  onDelete,
}: CampusesTableProps) {
  return (
    <div className={`rounded-none border overflow-x-auto ${surfaceClass}`}>
      <table className="w-full text-left text-[13px] font-sans tabular-nums">
        <thead className={`border-b text-[11px] font-medium tracking-[0.06em] uppercase ${mutedTextClass}`}>
          <tr>
            <th className="px-4 py-3.5">Code</th>
            <th className="px-4 py-3.5">Campus Name</th>
            <th className="px-4 py-3.5">Address / Phone</th>
            <th className="px-4 py-3.5">Classes</th>
            <th className="px-4 py-3.5">Students</th>
            <th className="px-4 py-3.5">Guides</th>
            <th className="px-4 py-3.5 text-right text-xs font-medium">Action</th>
          </tr>
        </thead>
        <tbody>
          {campuses.length === 0 ? (
            <tr>
              <td colSpan={7} className={`px-4 py-6 text-center font-mono ${mutedTextClass}`}>
                No campus records found.
              </td>
            </tr>
          ) : (
            campuses.map((cmp) => (
              <tr key={cmp.id} className="border-b last:border-b-0 border-zinc-200/60 hover:bg-zinc-50/80 transition-colors">
                <td className="px-4 py-3.5 font-mono text-xs font-medium">{cmp.campusCode}</td>
                <td className="px-4 py-3.5 font-medium">{cmp.name}</td>
                <td className="px-4 py-3.5 text-xs text-zinc-600">
                  <div>{cmp.address || "-"}</div>
                  {cmp.phone && <div className="font-mono">{cmp.phone}</div>}
                </td>
                <td className="px-4 py-3.5 font-mono text-xs">{cmp._count?.classes ?? 0}</td>
                <td className="px-4 py-3.5 font-mono text-xs">{cmp._count?.students ?? 0}</td>
                <td className="px-4 py-3.5 font-mono text-xs">{cmp._count?.guides ?? 0}</td>
                <td className="px-4 py-3.5 text-right text-xs font-medium">
                  <div className="inline-flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onEdit(cmp)}
                      className="inline-flex items-center rounded border border-zinc-300 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(cmp.id, cmp.name)}
                      className="inline-flex items-center rounded border border-red-200 px-2.5 py-1 text-[11px] font-mono font-medium text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
