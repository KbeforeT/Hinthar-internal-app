"use client";

import React from "react";
import type { SubjectItem } from "../../types";

interface SubjectsTableProps {
  subjects: SubjectItem[];
  surfaceClass: string;
  mutedTextClass: string;
  onEdit: (subject: SubjectItem) => void;
  onDelete: (id: string, title: string) => void;
}

export function SubjectsTable({
  subjects,
  surfaceClass,
  mutedTextClass,
  onEdit,
  onDelete,
}: SubjectsTableProps) {
  return (
    <div className={`rounded-none border overflow-x-auto ${surfaceClass}`}>
      <table className="w-full text-left text-[13px] font-sans tabular-nums">
        <thead className={`border-b text-[11px] font-medium tracking-[0.06em] uppercase ${mutedTextClass}`}>
          <tr>
            <th className="px-4 py-3.5">Code</th>
            <th className="px-4 py-3.5">Title</th>
            <th className="px-4 py-3.5">Level</th>
            <th className="px-4 py-3.5">Description</th>
            <th className="px-4 py-3.5">Status</th>
            <th className="px-4 py-3.5 text-right text-xs font-medium">Action</th>
          </tr>
        </thead>
        <tbody>
          {subjects.length === 0 ? (
            <tr>
              <td colSpan={6} className={`px-4 py-6 text-center font-mono ${mutedTextClass}`}>
                No subject records found.
              </td>
            </tr>
          ) : (
            subjects.map((sub) => (
              <tr key={sub.id} className="border-b last:border-b-0 border-zinc-200/60 hover:bg-zinc-50/80 transition-colors">
                <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">{sub.courseCode || "-"}</td>
                <td className="px-4 py-3.5 font-medium">{sub.title}</td>
                <td className="px-4 py-3.5">{sub.level?.title || "-"}</td>
                <td className="px-4 py-3.5">{sub.description || "-"}</td>
                <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">{sub.status || "ACTIVE"}</td>
                <td className="px-4 py-3.5 text-right text-xs font-medium">
                  <div className="inline-flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onEdit(sub)}
                      className="inline-flex items-center rounded border border-zinc-300 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(sub.id, sub.title)}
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
