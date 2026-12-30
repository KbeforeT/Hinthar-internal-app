"use client";

import React from "react";
import type { LevelOption } from "../../types";

interface LevelsTableProps {
  levels: LevelOption[];
  surfaceClass: string;
  mutedTextClass: string;
  onEdit: (level: LevelOption) => void;
  onDelete: (id: string, title: string) => void;
}

export function LevelsTable({
  levels,
  surfaceClass,
  mutedTextClass,
  onEdit,
  onDelete,
}: LevelsTableProps) {
  const rows = levels.filter((l) => Boolean(l.id));

  return (
    <div className={`rounded-none border overflow-x-auto ${surfaceClass}`}>
      <table className="w-full text-left text-[13px] font-sans tabular-nums">
        <thead className={`border-b text-[11px] font-medium tracking-[0.06em] uppercase ${mutedTextClass}`}>
          <tr>
            <th className="px-4 py-3.5">Code</th>
            <th className="px-4 py-3.5">Level</th>
            <th className="px-4 py-3.5">Stage</th>
            <th className="px-4 py-3.5">Order</th>
            <th className="px-4 py-3.5">Classes</th>
            <th className="px-4 py-3.5">Students</th>
            <th className="px-4 py-3.5 text-right text-xs font-medium">Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={7} className={`px-4 py-6 text-center font-mono ${mutedTextClass}`}>
                No level records found.
              </td>
            </tr>
          ) : (
            rows.map((lvl) => (
              <tr key={lvl.id} className="border-b last:border-b-0 border-zinc-200/60 hover:bg-zinc-50/80 transition-colors">
                <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">{lvl.levelCode || lvl.code || "-"}</td>
                <td className="px-4 py-3.5 font-medium">{lvl.title}</td>
                <td className="px-4 py-3.5">{lvl.stage || "-"}</td>
                <td className="px-4 py-3.5 font-mono text-xs">{typeof lvl.sortOrder === "number" ? lvl.sortOrder : "-"}</td>
                <td className="px-4 py-3.5 font-mono text-xs">{lvl._count?.classes ?? 0}</td>
                <td className="px-4 py-3.5 font-mono text-xs">{lvl._count?.students ?? 0}</td>
                <td className="px-4 py-3.5 text-right text-xs font-medium">
                  <div className="inline-flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onEdit(lvl)}
                      className="inline-flex items-center rounded border border-zinc-300 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(lvl.id, lvl.title)}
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
