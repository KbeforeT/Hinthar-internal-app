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
    <div className="rounded-none border border-black/[0.06] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[var(--hinthar-text)]">People &amp; Access</h3>
          <p className="text-xs text-[var(--hinthar-muted)]">
            {data.activeStaff} active · {data.invitedStaff} invited · {data.rolesCount} roles
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/people/roles"
            className="rounded-none border border-black/[0.08] bg-[var(--hinthar-navy-light)] px-3 py-1.5 text-xs font-medium text-[var(--hinthar-text)] hover:bg-black/[0.06]"
          >
            Roles
          </Link>
          <Link
            href="/people/audit-log"
            className="rounded-none border border-black/[0.08] bg-[var(--hinthar-navy-light)] px-3 py-1.5 text-xs font-medium text-[var(--hinthar-text)] hover:bg-black/[0.06]"
          >
            Audit Log
          </Link>
          {data.canInvite && (
            <Link
              href="/people/staff"
              className="rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--hinthar-navy-hover)]"
            >
              Invite Staff
            </Link>
          )}
        </div>
      </div>

      <div className="border-t border-black/[0.05] pt-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--hinthar-muted)]">
          Recent Audit Activity
        </p>
        {data.recentLogs.length === 0 ? (
          <p className="mt-2 text-xs text-[var(--hinthar-muted)]">No recent security events.</p>
        ) : (
          <ul className="mt-2 divide-y divide-black/[0.04] text-xs">
            {data.recentLogs.map((log) => (
              <li key={log.id} className="flex items-center justify-between gap-3 py-2">
                <span className="font-mono font-semibold text-[var(--hinthar-text)]">{log.action}</span>
                <span className="text-[var(--hinthar-muted)]">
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
