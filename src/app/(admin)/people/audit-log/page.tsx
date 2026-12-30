import React from "react";
import Link from "next/link";
import { getAccessToken } from "@/lib/auth";
import { BACKEND_API_URL } from "@/lib/backend-fetch";

interface BackendActionLogRow {
  id: string;
  createdAt: string;
  action: string;
  targetEntity: string;
  targetId?: string | null;
  user?: {
    id: string;
    name: string;
    email: string;
    role: string;
  } | null;
}

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; action?: string; entity?: string; date?: string; page?: string }>;
}) {
  const params = await searchParams;
  const q = (params.q || "").trim().toLowerCase();
  const actionFilter = (params.action || "").trim().toUpperCase();
  const entityFilter = (params.entity || "").trim().toLowerCase();
  const dateFilter = (params.date || "").trim();
  const page = Math.max(1, Number(params.page || "1") || 1);
  const pageSize = 50;

  const token = await getAccessToken();

  let logs: BackendActionLogRow[] = [];
  if (token) {
    try {
      const res = await fetch(`${BACKEND_API_URL}/users/action-logs`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json().catch(() => []);
        if (Array.isArray(data)) logs = data;
      }
    } catch {
      logs = [];
    }
  }

  if (q) {
    logs = logs.filter(
      (l) =>
        l.action.toLowerCase().includes(q) ||
        (l.user?.email || "").toLowerCase().includes(q) ||
        (l.user?.name || "").toLowerCase().includes(q) ||
        l.targetEntity.toLowerCase().includes(q),
    );
  }
  if (actionFilter) {
    logs = logs.filter((l) => l.action.toUpperCase().includes(actionFilter));
  }
  if (entityFilter) {
    logs = logs.filter((l) => l.targetEntity.toLowerCase().includes(entityFilter));
  }
  if (dateFilter) {
    logs = logs.filter((l) => l.createdAt.slice(0, 10) === dateFilter);
  }

  const total = logs.length;
  const pagedLogs = logs.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold tracking-tight text-[var(--hinthar-text)]">Audit Log</h1>
        <form method="GET" className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            name="action"
            defaultValue={params.action || ""}
            placeholder="Action"
            className="h-9 w-36 rounded-none border border-black/[0.1] bg-white px-3 text-xs"
          />
          <input
            type="text"
            name="entity"
            defaultValue={params.entity || ""}
            placeholder="Entity"
            className="h-9 w-36 rounded-none border border-black/[0.1] bg-white px-3 text-xs"
          />
          <input
            type="date"
            name="date"
            defaultValue={dateFilter}
            className="h-9 rounded-none border border-black/[0.1] bg-white px-3 text-xs"
          />
          <button
            type="submit"
            className="h-9 rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--hinthar-navy-hover)]"
          >
            Filter
          </button>
        </form>
      </div>

      <section className="overflow-hidden rounded-none border border-black/[0.06] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-black/[0.06] bg-[var(--hinthar-navy-light)] text-[11px] font-semibold text-[var(--hinthar-muted)]">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05]">
              {pagedLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-[var(--hinthar-muted)]">
                    No action logs found.
                  </td>
                </tr>
              ) : (
                pagedLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-black/[0.015]">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-[var(--hinthar-muted)]">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-[var(--hinthar-text)]">
                      {log.action}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[var(--hinthar-text)]">
                        {log.user?.email ?? log.user?.name ?? "System"}
                      </div>
                      {log.user?.role && (
                        <div className="text-[11px] text-[var(--hinthar-muted)]">{log.user.role}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[var(--hinthar-muted)]">
                      {log.targetEntity}
                      {log.targetId ? `:${log.targetId.slice(0, 8)}` : ""}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {total > pageSize && (
          <div className="flex items-center justify-between border-t border-black/[0.06] px-4 py-2.5 text-xs text-[var(--hinthar-muted)]">
            <span>
              Page {page} · {total} events
            </span>
            <div className="flex items-center gap-2">
              {page > 1 && (
                <Link
                  href={`?page=${page - 1}${actionFilter ? `&action=${encodeURIComponent(actionFilter)}` : ""}${entityFilter ? `&entity=${encodeURIComponent(entityFilter)}` : ""}${dateFilter ? `&date=${encodeURIComponent(dateFilter)}` : ""}`}
                  className="rounded-none border border-black/[0.1] px-2.5 py-1 text-[11px]"
                >
                  Prev
                </Link>
              )}
              {page * pageSize < total && (
                <Link
                  href={`?page=${page + 1}${actionFilter ? `&action=${encodeURIComponent(actionFilter)}` : ""}${entityFilter ? `&entity=${encodeURIComponent(entityFilter)}` : ""}${dateFilter ? `&date=${encodeURIComponent(dateFilter)}` : ""}`}
                  className="rounded-none border border-black/[0.1] px-2.5 py-1 text-[11px]"
                >
                  Next
                </Link>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
