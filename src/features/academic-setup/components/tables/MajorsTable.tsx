"use client";

import React from "react";
import type { MajorItem } from "../../types";

interface MajorsTableProps {
  majors: MajorItem[];
  surfaceClass: string;
  mutedTextClass: string;
  onEdit: (major: MajorItem) => void;
  onDelete: (id: string, title: string) => void;
}

export function MajorsTable({
  majors,
  surfaceClass,
  mutedTextClass,
  onEdit,
  onDelete,
}: MajorsTableProps) {
  return (
    <div className={`rounded-none border overflow-x-auto ${surfaceClass}`}>
      <table className="w-full text-left text-[13px] font-sans tabular-nums">
        <thead className={`border-b text-[11px] font-medium tracking-[0.06em] uppercase ${mutedTextClass}`}>
          <tr>
            <th className="px-4 py-3.5">Code</th>
            <th className="px-4 py-3.5">Major</th>
            <th className="px-4 py-3.5">Level</th>
            <th className="px-4 py-3.5">Included Subjects</th>
            <th className="px-4 py-3.5">Students</th>
            <th className="px-4 py-3.5 text-right text-xs font-medium">Action</th>
          </tr>
        </thead>
        <tbody>
          {majors.length === 0 ? (
            <tr>
              <td colSpan={6} className={`px-4 py-6 text-center font-mono ${mutedTextClass}`}>
                No major records found.
              </td>
            </tr>
          ) : (
            majors.map((m) => (
              <tr key={m.id} className="border-b last:border-b-0 border-zinc-200/60 hover:bg-zinc-50/80 transition-colors">
                <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">{m.majorCode || "-"}</td>
                <td className="px-4 py-3.5 font-medium">
                  <div>{m.title}</div>
                  {m.description && (
                    <div className={`text-[11px] font-normal ${mutedTextClass}`}>{m.description}</div>
                  )}
                </td>
                <td className="px-4 py-3.5">{m.level?.title || "-"}</td>
                <td className="px-4 py-3.5">
                  {Array.isArray(m.courses) && m.courses.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {m.courses.map((c) => (
                        <span
                          key={c.id}
                          className="inline-flex items-center rounded border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-800"
                        >
                          {c.title}
                        </span>
                      ))}
                    </div>
                  ) : (
                    "-"
                  )}
                </td>
                <td className="px-4 py-3.5 font-mono text-xs">{m._count?.students ?? 0}</td>
                <td className="px-4 py-3.5 text-right text-xs font-medium">
                  <div className="inline-flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onEdit(m)}
                      className="inline-flex items-center rounded border border-zinc-300 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(m.id, m.title)}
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
