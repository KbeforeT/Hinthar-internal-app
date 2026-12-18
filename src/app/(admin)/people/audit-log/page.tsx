import React from "react";
import Link from "next/link";
import { getAccessToken } from "@/lib/auth";
import { BACKEND_API_URL } from "@/lib/backend-fetch";

interface BackendAuditRow {
  id: string;
  createdAt: string;
  action: string;
  actorEmail?: string | null;
  actorRole?: string | null;
  entity: string;
  entityId?: string | null;
  campusId?: string | null;
  ip?: string | null;
  payloadJson?: string | null;
}

function summarizePayload(raw?: string | null): string {
  if (!raw) return "-";
  try {
    const obj = JSON.parse(raw) as Record<string, unknown>;
    return Object.entries(obj)
      .slice(0, 4)
      .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`)
      .join(" · ");
  } catch {
    return raw.slice(0, 80);
  }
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

  let logs: BackendAuditRow[] = [];
  if (token) {
    try {
      const res = await fetch(`${BACKEND_API_URL}/audit-logs?limit=500`, {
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
        (l.actorEmail || "").toLowerCase().includes(q) ||
        l.entity.toLowerCase().includes(q),
    );
  }
  if (actionFilter) {
    logs = logs.filter((l) => l.action.toUpperCase().includes(actionFilter));
  }
  if (entityFilter) {
    logs = logs.filter((l) => l.entity.toLowerCase().includes(entityFilter));
  }
  if (dateFilter) {
    logs = logs.filter((l) => l.createdAt.slice(0, 10) === dateFilter);
  }

  const total = logs.length;
  const pagedLogs = logs.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold tracking-tight text-[#1D1D1F]">Audit Log</h1>
        <form method="GET" className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            name="action"
            defaultValue={params.action || ""}
            placeholder="Action"
            className="h-9 w-36 rounded-xl border border-black/[0.1] bg-white px-3 text-xs"
          />
          <input
            type="text"
            name="entity"
            defaultValue={params.entity || ""}
            placeholder="Entity"
            className="h-9 w-36 rounded-xl border border-black/[0.1] bg-white px-3 text-xs"
          />
          <input
            type="date"
            name="date"
            defaultValue={dateFilter}
            className="h-9 rounded-xl border border-black/[0.1] bg-white px-3 text-xs"
          />
          <button
            type="submit"
            className="h-9 rounded-xl bg-[#2E4777] px-3.5 text-xs font-semibold text-white hover:bg-[#243960]"
          >
            Filter
          </button>
        </form>
      </div>

      <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-black/[0.06] bg-[#F5F5F7] text-[11px] font-semibold text-[#6E6E73]">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Details</th>
                <th className="px-4 py-3">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05]">
              {pagedLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#6E6E73]">
                    No audit events found.
                  </td>
                </tr>
              ) : (
                pagedLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-black/[0.015]">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-[#6E6E73]">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-[#1D1D1F]">
                      {log.action}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#1D1D1F]">
                        {log.actorEmail ?? "System"}
                      </div>
                      {log.actorRole && (
                        <div className="text-[11px] text-[#6E6E73]">{log.actorRole}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#6E6E73]">
                      {log.entity === "ImportBatch" && log.entityId ? (
                        <Link
                          href={`/data-imports?batchId=${encodeURIComponent(log.entityId)}`}
                          className="text-[#2E4777] hover:underline"
                        >
                          ImportBatch:{log.entityId.slice(0, 8)}
                        </Link>
                      ) : (
                        <>
                          {log.entity}
                          {log.entityId ? `:${log.entityId.slice(0, 8)}` : ""}
                        </>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#6E6E73] max-w-xs truncate">
                      {summarizePayload(log.payloadJson)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#6E6E73]">
                      {log.ip ?? "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {total > pageSize && (
          <div className="flex items-center justify-between border-t border-black/[0.06] px-4 py-2.5 text-xs text-[#6E6E73]">
            <span>
              Page {page} · {total} events
            </span>
            <div className="flex items-center gap-2">
              {page > 1 && (
                <Link
                  href={`?page=${page - 1}${actionFilter ? `&action=${encodeURIComponent(actionFilter)}` : ""}${entityFilter ? `&entity=${encodeURIComponent(entityFilter)}` : ""}${dateFilter ? `&date=${encodeURIComponent(dateFilter)}` : ""}`}
                  className="rounded-lg border border-black/[0.1] px-2.5 py-1 text-[11px]"
                >
                  Prev
                </Link>
              )}
              {page * pageSize < total && (
                <Link
                  href={`?page=${page + 1}${actionFilter ? `&action=${encodeURIComponent(actionFilter)}` : ""}${entityFilter ? `&entity=${encodeURIComponent(entityFilter)}` : ""}${dateFilter ? `&date=${encodeURIComponent(dateFilter)}` : ""}`}
                  className="rounded-lg border border-black/[0.1] px-2.5 py-1 text-[11px]"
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
