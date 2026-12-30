"use client";

import React from "react";
import type { GuideItem } from "../../types";

interface GuidesTableProps {
  guides: GuideItem[];
  surfaceClass: string;
  mutedTextClass: string;
  onEdit: (guide: GuideItem) => void;
  onDelete: (id: string, fullName: string) => void;
}

export function GuidesTable({
  guides,
  surfaceClass,
  mutedTextClass,
  onEdit,
  onDelete,
}: GuidesTableProps) {
  return (
    <div className={`rounded-none border overflow-x-auto ${surfaceClass}`}>
      <table className="w-full text-left text-[13px] font-sans tabular-nums">
        <thead className={`border-b text-[11px] font-medium tracking-[0.06em] uppercase ${mutedTextClass}`}>
          <tr>
            <th className="px-4 py-3.5">Code</th>
            <th className="px-4 py-3.5">Guide Name</th>
            <th className="px-4 py-3.5">Campus</th>
            <th className="px-4 py-3.5">Specialty</th>
            <th className="px-4 py-3.5">Phone / Email</th>
            <th className="px-4 py-3.5">Sessions</th>
            <th className="px-4 py-3.5 text-right text-xs font-medium">Action</th>
          </tr>
        </thead>
        <tbody>
          {guides.length === 0 ? (
            <tr>
              <td colSpan={7} className={`px-4 py-6 text-center font-mono ${mutedTextClass}`}>
                No guide records found.
              </td>
            </tr>
          ) : (
            guides.map((g) => (
              <tr key={g.id} className="border-b last:border-b-0 border-zinc-200/60 hover:bg-zinc-50/80 transition-colors">
                <td className="px-4 py-3.5 font-mono text-xs font-medium">{g.guideCode}</td>
                <td className="px-4 py-3.5 font-medium">{g.fullName}</td>
                <td className="px-4 py-3.5">{g.campus?.name || "-"}</td>
                <td className="px-4 py-3.5">{g.specialty || "-"}</td>
                <td className="px-4 py-3.5 text-xs text-zinc-600">
                  <div>{g.phone || "-"}</div>
                  {g.email && <div>{g.email}</div>}
                </td>
                <td className="px-4 py-3.5 font-mono text-xs">{g._count?.attendances ?? 0}</td>
                <td className="px-4 py-3.5 text-right text-xs font-medium">
                  <div className="inline-flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onEdit(g)}
                      className="inline-flex items-center rounded border border-zinc-300 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(g.id, g.fullName)}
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
