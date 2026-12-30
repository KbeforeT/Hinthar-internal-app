"use client";

import React from "react";
import type { ParentItem } from "../../types";

interface ParentsTableProps {
  parents: ParentItem[];
  surfaceClass: string;
  mutedTextClass: string;
  onEdit: (parent: ParentItem) => void;
  onDelete: (id: string) => void;
}

export function ParentsTable({
  parents,
  surfaceClass,
  mutedTextClass,
  onEdit,
  onDelete,
}: ParentsTableProps) {
  return (
    <div className={`rounded-none border overflow-x-auto ${surfaceClass}`}>
      <table className="w-full text-left text-[13px] font-sans tabular-nums">
        <thead className={`border-b text-[11px] font-medium tracking-[0.06em] uppercase ${mutedTextClass}`}>
          <tr>
            <th className="px-4 py-3.5">Code</th>
            <th className="px-4 py-3.5">Name</th>
            <th className="px-4 py-3.5">Phone</th>
            <th className="px-4 py-3.5">Email</th>
            <th className="px-4 py-3.5">Linked Students</th>
            <th className="px-4 py-3.5 text-right text-xs font-medium">Action</th>
          </tr>
        </thead>
        <tbody>
          {parents.length === 0 ? (
            <tr>
              <td colSpan={6} className={`px-4 py-6 text-center font-mono ${mutedTextClass}`}>
                No guardian records found.
              </td>
            </tr>
          ) : (
            parents.map((p) => (
              <tr key={p.id} className="border-b last:border-b-0 border-zinc-200/60 hover:bg-zinc-50/80 transition-colors">
                <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">{p.parentCode || "-"}</td>
                <td className="px-4 py-3.5 font-medium">{p.name}</td>
                <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">{p.phone || "-"}</td>
                <td className="px-4 py-3.5">{p.email || "-"}</td>
                <td className="px-4 py-3.5">
                  {p.students && p.students.length > 0
                    ? p.students.map((st) => st.name).join(", ")
                    : "-"}
                </td>
                <td className="px-4 py-3.5 text-right text-xs font-medium">
                  <div className="inline-flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onEdit(p)}
                      className="inline-flex items-center rounded border border-zinc-300 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(p.id)}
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
