import React from "react";
import Link from "next/link";
import type { LiveActivityItem } from "@/core/dashboard/live-backend";

function formatTimeAgo(raw: string): string {
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function RecentActivityCard({ items }: { items: LiveActivityItem[] }) {
  return (
    <div className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-sm space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#1D1D1F]">Recent Activity</h3>
          <p className="mt-0.5 text-xs text-[#6E6E73]">Latest operational actions across school</p>
        </div>
        <Link
          href="/people/audit-log"
          className="text-xs font-medium text-[#2E4777] hover:underline shrink-0"
        >
          Audit Log &rarr;
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="border-t border-black/[0.05] pt-3 text-xs text-[#6E6E73]">
          No recent activity recorded yet.
        </p>
      ) : (
        <ul className="divide-y divide-black/[0.05] border-t border-black/[0.05]">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
              <div className="min-w-0">
                <p className="truncate font-medium text-[#1D1D1F]">
                  {item.action.replace(/_/g, " ")}
                </p>
                <p className="truncate text-[11px] text-[#6E6E73]">
                  {item.entity}
                  {item.actorEmail ? ` · ${item.actorEmail}` : ""}
                </p>
              </div>
              <span className="shrink-0 font-mono text-[11px] text-[#6E6E73]">
                {formatTimeAgo(item.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
