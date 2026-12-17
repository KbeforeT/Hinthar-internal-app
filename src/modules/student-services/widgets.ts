import React from "react";
import { registerWidget } from "@/core/dashboard/registry";
import { getLiveDashboardReport } from "@/core/dashboard/live-backend";
import { KpiCard, type KpiMetric } from "@/components/admin/KpiCard";
import { AttentionListCard, type AttentionGroupData } from "@/components/admin/AttentionListCard";
import { ModulePanelCard, type ModulePanelData } from "@/components/admin/ModulePanelCard";
import {
  LatestCommunicationsCard,
  type LatestCommunicationsData,
} from "@/components/admin/LatestCommunicationsCard";
import { getAccessToken } from "@/lib/auth";
import { BACKEND_API_URL } from "@/lib/backend-fetch";

function KpiWidgetView({ data }: { data: KpiMetric }) {
  return React.createElement(KpiCard, { data });
}

function AttentionWidgetView({ data }: { data: AttentionGroupData }) {
  return React.createElement(AttentionListCard, { data });
}

function PanelWidgetView({ data }: { data: ModulePanelData }) {
  return React.createElement(ModulePanelCard, { data });
}

function LatestCommunicationsWidgetView({ data }: { data: LatestCommunicationsData }) {
  return React.createElement(LatestCommunicationsCard, { data });
}

registerWidget<KpiMetric>({
  id: "ss-active-students",
  module: "student-services",
  zone: "kpi",
  permission: "students.read",
  size: "sm",
  order: 10,
  async load() {
    const report = await getLiveDashboardReport();
    const k = report?.kpis;
    const yearLabel = report?.selectedAcademicYear?.label ?? "Current year";
    return {
      label: "Total Students",
      value: String(k?.totalStudents ?? 0),
      deltaLabel: `${k?.enrollmentsInYear ?? 0} enrolled (${yearLabel})`,
      trend: "neutral",
      href: "/student-service/students",
    };
  },
  Component: KpiWidgetView,
});

registerWidget<KpiMetric>({
  id: "ss-today-attendance",
  module: "student-services",
  zone: "kpi",
  permission: "attendance.read",
  size: "sm",
  order: 20,
  async load() {
    const report = await getLiveDashboardReport();
    const k = report?.kpis;
    const pct = k?.attendanceRatePct;
    return {
      label: "Attendance Rate",
      value: pct !== null && pct !== undefined ? `${pct.toFixed(1)}%` : "—",
      deltaLabel: `${k?.attendanceRecordsInYear ?? 0} recorded sessions`,
      trend: pct !== null && pct !== undefined && pct >= 85 ? "up" : "neutral",
      href: "/student-service/student-attendance",
    };
  },
  Component: KpiWidgetView,
});

registerWidget<AttentionGroupData>({
  id: "ss-attention",
  module: "student-services",
  zone: "attention",
  permission: "students.read",
  size: "md",
  order: 10,
  async load() {
    const report = await getLiveDashboardReport();
    const frozen = report?.kpis.frozenStudents ?? 0;
    return {
      title: "Student Services Attention",
      items: [
        {
          id: "frozen-students",
          label: "Frozen / Leave Students",
          count: frozen,
          severity: frozen > 0 ? "medium" : "low",
          href: "/student-service/frozen-students",
        },
      ],
    };
  },
  Component: AttentionWidgetView,
});

registerWidget<ModulePanelData>({
  id: "ss-panel",
  module: "student-services",
  zone: "panel",
  permission: "students.read",
  size: "md",
  order: 10,
  async load() {
    const report = await getLiveDashboardReport();
    const k = report?.kpis;
    return {
      title: "Student Services",
      description: "Live enrollment, attendance & frozen student records.",
      href: "/student-service",
      stats: [
        { label: "Total Students", value: String(k?.totalStudents ?? 0) },
        { label: "Year Enrollments", value: String(k?.enrollmentsInYear ?? 0) },
        {
          label: "Attendance Rate",
          value:
            k?.attendanceRatePct !== null && k?.attendanceRatePct !== undefined
              ? `${k.attendanceRatePct.toFixed(1)}%`
              : "—",
        },
        { label: "Frozen / Leave", value: String(k?.frozenStudents ?? 0) },
      ],
    };
  },
  Component: PanelWidgetView,
});

registerWidget<LatestCommunicationsData>({
  id: "ss-latest-communications",
  module: "student-services",
  zone: "panel",
  permission: "dashboard.view",
  size: "lg",
  order: 5,
  async load() {
    const token = await getAccessToken();
    if (!token) {
      return { announcements: [], notices: [] };
    }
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
  },
  Component: LatestCommunicationsWidgetView,
});
