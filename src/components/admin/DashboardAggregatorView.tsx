import React from "react";
import type { AdminSession } from "@/core/auth/session";
import {
  getLiveArrivedTodayCount,
  getLiveDashboardReport,
  getLiveRecentActivity,
} from "@/core/dashboard/live-backend";
import { getAccessToken } from "@/lib/auth";
import { BACKEND_API_URL } from "@/lib/backend-fetch";
import { KpiCard } from "@/components/admin/KpiCard";
import {
  LatestCommunicationsCard,
  type LatestCommunicationsData,
} from "@/components/admin/LatestCommunicationsCard";
import { RecentActivityCard } from "@/components/admin/RecentActivityCard";

async function getLatestCommunications(): Promise<LatestCommunicationsData> {
  const token = await getAccessToken();
  if (!token) return { announcements: [], notices: [] };
  try {
    const headers = { Authorization: `Bearer ${token}` };
    const [annRes, noticeRes] = await Promise.all([
      fetch(`${BACKEND_API_URL}/communications/announcements?page=1&limit=4`, {
        headers,
        cache: "no-store",
      }),
      fetch(`${BACKEND_API_URL}/communications/student-notices?page=1&limit=4`, {
        headers,
        cache: "no-store",
      }),
    ]);
    const annData = annRes.ok ? await annRes.json().catch(() => null) : null;
    const noticeData = noticeRes.ok ? await noticeRes.json().catch(() => null) : null;
    const annItems = Array.isArray(annData?.items) ? annData.items : Array.isArray(annData) ? annData : [];
    const noticeItems = Array.isArray(noticeData?.items)
      ? noticeData.items
      : Array.isArray(noticeData)
        ? noticeData
        : [];

    return {
      announcements: annItems.slice(0, 4).map((a: Record<string, unknown>) => ({
        id: String(a.id ?? ""),
        title: String(a.title ?? ""),
        category: String(a.category ?? "GENERAL"),
        status: String(a.status ?? "DRAFT"),
        eventDate: typeof a.eventDate === "string" ? a.eventDate : null,
        createdAt: String(a.createdAt ?? ""),
      })),
      notices: noticeItems.slice(0, 4).map((n: Record<string, unknown>) => {
        const st = n.student as Record<string, unknown> | undefined;
        return {
          id: String(n.id ?? ""),
          title: String(n.title ?? ""),
          category: String(n.category ?? "GENERAL"),
          severity: String(n.severity ?? "WARNING"),
          status: String(n.status ?? "SENT"),
          createdAt: String(n.createdAt ?? ""),
          studentName: st?.fullName ? String(st.fullName) : st?.name ? String(st.name) : undefined,
        };
      }),
    };
  } catch {
    return { announcements: [], notices: [] };
  }
}

export async function DashboardAggregatorView({
  session,
  term = "2026-T2",
}: {
  session: AdminSession;
  term?: string;
  query?: string;
}) {
  const [report, arrivedToday, activity, comms] = await Promise.all([
    getLiveDashboardReport(),
    getLiveArrivedTodayCount(),
    getLiveRecentActivity(),
    getLatestCommunications(),
  ]);

  const k = report?.kpis;
  const totalStudents = k?.totalStudents ?? 0;
  const teachersCount = k?.teachersCount ?? 0;
  const classesInYear = k?.classesInYear ?? 0;
  const yearLabel = report?.selectedAcademicYear?.label ?? term;

  return (
    <div className="space-y-6">
      {/* 4 Clean Mobile-First KPIs */}
      <section aria-label="Key Metrics" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          data={{
            label: "Arrived Today",
            value: String(arrivedToday),
            deltaLabel: `of ${totalStudents} students`,
            trend: arrivedToday > 0 ? "up" : "neutral",
            href: "/student-service/check-in",
          }}
        />
        <KpiCard
          data={{
            label: "Students",
            value: String(totalStudents),
            deltaLabel: `${k?.enrollmentsInYear ?? 0} enrolled`,
            trend: "neutral",
            href: "/student-service/students",
          }}
        />
        <KpiCard
          data={{
            label: "Teachers",
            value: String(teachersCount),
            deltaLabel: `${classesInYear} active classes`,
            trend: "neutral",
            href: "/academic/teachers",
          }}
        />
        <KpiCard
          data={{
            label: "Attendance",
            value:
              k?.attendanceRatePct !== null && k?.attendanceRatePct !== undefined
                ? `${k.attendanceRatePct.toFixed(1)}%`
                : "—",
            deltaLabel: `${k?.attendanceRecordsInYear ?? 0} sessions`,
            trend: k?.attendanceRatePct && k.attendanceRatePct >= 85 ? "up" : "neutral",
            href: "/student-service/student-attendance",
          }}
        />
      </section>

      {/* Notices & Events (Planned) + Recent Activity */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-none border border-black/[0.06] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[var(--hinthar-text)]">Notices &amp; Events</h3>
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-zinc-600">
              Planned
            </span>
          </div>
          <p className="mt-2 text-xs text-[var(--hinthar-muted)]">
            This feature is planned for a future release.
          </p>
        </div>
        <RecentActivityCard items={activity} />
      </section>
    </div>
  );
}
