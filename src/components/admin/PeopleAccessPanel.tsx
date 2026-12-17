import React from "react";
import Link from "next/link";

export interface PeopleAccessPanelData {
  activeStaff: number;
  invitedStaff: number;
  rolesCount: number;
  recentLogs: Array<{
    id: string;
    action: string;
    actorEmail: string | null;
    createdAt: string;
  }>;
  canInvite: boolean;
}

export function PeopleAccessPanel({ data }: { data: PeopleAccessPanelData }) {
  return (
    <div className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#1D1D1F]">People &amp; Access</h3>
          <p className="text-xs text-[#6E6E73]">
            {data.activeStaff} active · {data.invitedStaff} invited · {data.rolesCount} roles
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/people/roles"
            className="rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 py-1.5 text-xs font-medium text-[#1D1D1F] hover:bg-black/[0.06]"
          >
            Roles
          </Link>
          <Link
            href="/people/audit-log"
            className="rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 py-1.5 text-xs font-medium text-[#1D1D1F] hover:bg-black/[0.06]"
          >
            Audit Log
          </Link>
          {data.canInvite && (
            <Link
              href="/people/staff"
              className="rounded-xl bg-[#2E4777] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#243960]"
            >
              Invite Staff
            </Link>
          )}
        </div>
      </div>

      <div className="border-t border-black/[0.05] pt-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6E6E73]">
          Recent Audit Activity
        </p>
        {data.recentLogs.length === 0 ? (
          <p className="mt-2 text-xs text-[#6E6E73]">No recent security events.</p>
        ) : (
          <ul className="mt-2 divide-y divide-black/[0.04] text-xs">
            {data.recentLogs.map((log) => (
              <li key={log.id} className="flex items-center justify-between gap-3 py-2">
                <span className="font-mono font-semibold text-[#1D1D1F]">{log.action}</span>
                <span className="text-[#6E6E73]">
                  {log.actorEmail ?? "System"} · {log.createdAt}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
