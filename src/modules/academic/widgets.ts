import React from "react";
import { registerWidget } from "@/core/dashboard/registry";
import { getLiveDashboardReport } from "@/core/dashboard/live-backend";
import { KpiCard, type KpiMetric } from "@/components/admin/KpiCard";
import { ModulePanelCard, type ModulePanelData } from "@/components/admin/ModulePanelCard";

function KpiWidgetView({ data }: { data: KpiMetric }) {
  return React.createElement(KpiCard, { data });
}

function PanelWidgetView({ data }: { data: ModulePanelData }) {
  return React.createElement(ModulePanelCard, { data });
}

registerWidget<KpiMetric>({
  id: "acad-classes",
  module: "academic",
  zone: "kpi",
  permission: "academic.read",
  size: "sm",
  order: 40,
  async load() {
    const report = await getLiveDashboardReport();
    const k = report?.kpis;
    return {
      label: "Classes & Courses",
      value: String(k?.classesInYear ?? 0),
      deltaLabel: `${k?.coursesCount ?? 0} courses · ${k?.teachersCount ?? 0} teachers`,
      trend: "neutral",
      href: "/academic/schedules",
    };
  },
  Component: KpiWidgetView,
});

registerWidget<ModulePanelData>({
  id: "acad-panel",
  module: "academic",
  zone: "panel",
  permission: "academic.read",
  size: "md",
  order: 20,
  async load() {
    const report = await getLiveDashboardReport();
    const k = report?.kpis;
    return {
      title: "Academic",
      description: "Live classes, courses, teachers, and exam records.",
      href: "/academic",
      stats: [
        { label: "Classes", value: String(k?.classesInYear ?? 0) },
        { label: "Courses", value: String(k?.coursesCount ?? 0) },
        { label: "Teachers", value: String(k?.teachersCount ?? 0) },
        { label: "Exams / Marks", value: `${k?.examsInYear ?? 0} / ${k?.examMarksInYear ?? 0}` },
      ],
    };
  },
  Component: PanelWidgetView,
});
