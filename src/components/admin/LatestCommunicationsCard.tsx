import React from "react";
import Link from "next/link";

export interface DashboardAnnouncementItem {
  id: string;
  title: string;
  category: string;
  status: string;
  eventDate: string | null;
  createdAt: string;
}

export interface DashboardNoticeItem {
  id: string;
  title: string;
  category: string;
  severity: string;
  status: string;
  createdAt: string;
  studentName?: string;
}

export interface LatestCommunicationsData {
  announcements: DashboardAnnouncementItem[];
  notices: DashboardNoticeItem[];
}

function formatShortDate(raw: string | null | undefined): string {
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

export function LatestCommunicationsCard({ data }: { data: LatestCommunicationsData }) {
  return (
    <div className="md:col-span-3 rounded-2xl border border-black/[0.06] bg-white p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#1D1D1F]">Newest Events &amp; Notices</h3>
          <p className="mt-0.5 text-xs text-[#6E6E73]">
            Latest school announcements, events, and student notices.
          </p>
        </div>
        <Link
          href="/student-service/communications"
          className="text-xs font-medium text-[#2E4777] hover:underline shrink-0"
        >
          View all &rarr;
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2 border-t border-black/[0.05] pt-4">
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
            Events &amp; Announcements
          </p>
          {data.announcements.length === 0 ? (
            <p className="text-xs text-[#6E6E73]">No recent events or announcements.</p>
          ) : (
            <ul className="divide-y divide-black/[0.05]">
              {data.announcements.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#1D1D1F]">{item.title}</p>
                    <p className="text-[11px] text-[#6E6E73]">
                      {item.category} · {item.status}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-[#6E6E73]">
                    {formatShortDate(item.eventDate || item.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
            Student Notices
          </p>
          {data.notices.length === 0 ? (
            <p className="text-xs text-[#6E6E73]">No recent student notices.</p>
          ) : (
            <ul className="divide-y divide-black/[0.05]">
              {data.notices.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#1D1D1F]">{item.title}</p>
                    <p className="text-[11px] text-[#6E6E73]">
                      {item.studentName ? `${item.studentName} · ` : ""}
                      {item.severity} · {item.status}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-[#6E6E73]">
                    {formatShortDate(item.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
