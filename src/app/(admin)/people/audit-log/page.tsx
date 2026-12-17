import React from "react";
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
}

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const q = (params.q || "").trim().toLowerCase();
  const token = await getAccessToken();

  let logs: BackendAuditRow[] = [];
  if (token) {
    try {
      const res = await fetch(`${BACKEND_API_URL}/audit-logs?limit=100`, {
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

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#1D1D1F]">Audit Log</h1>
        <p className="text-xs text-[#6E6E73]">
          Immutable record of staff invitations, role changes, imports, and security events.
        </p>
      </div>

      <section className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-black/[0.06] bg-[#F5F5F7] text-[11px] font-semibold uppercase tracking-wider text-[#6E6E73]">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Campus</th>
                <th className="px-4 py-3">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05]">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#6E6E73]">
                    No audit events found.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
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
                      {log.entity}
                      {log.entityId ? `:${log.entityId.slice(0, 8)}` : ""}
                    </td>
                    <td className="px-4 py-3 text-[#6E6E73]">
                      {log.campusId ?? "Org-wide"}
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
      </section>
    </div>
  );
}
