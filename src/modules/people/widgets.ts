import React from "react";
import { registerWidget } from "@/core/dashboard/registry";
import { getLiveStaffList } from "@/core/dashboard/live-backend";
import { KpiCard, type KpiMetric } from "@/components/admin/KpiCard";
import { AttentionListCard, type AttentionGroupData } from "@/components/admin/AttentionListCard";
import { PeopleAccessPanel, type PeopleAccessPanelData } from "@/components/admin/PeopleAccessPanel";
import { getPeopleSummary, canInvitePeople } from "@/modules/people/summary";

function KpiWidgetView({ data }: { data: KpiMetric }) {
  return React.createElement(KpiCard, { data });
}

function AttentionWidgetView({ data }: { data: AttentionGroupData }) {
  return React.createElement(AttentionListCard, { data });
}

function PeoplePanelView({ data }: { data: PeopleAccessPanelData }) {
  return React.createElement(PeopleAccessPanel, { data });
}

registerWidget<KpiMetric>({
  id: "people-active-staff",
  module: "people",
  zone: "kpi",
  permission: "staff.manage",
  size: "sm",
  order: 50,
  async load() {
    const staff = await getLiveStaffList();
    const active = staff.filter((s) => s.isActive).length;
    const invited = staff.filter((s) => !s.isActive && s.isInvited).length;
    return {
      label: "Active Staff",
      value: String(active),
      deltaLabel: `${invited} awaiting activation`,
      trend: invited > 0 ? "neutral" : "up",
      href: "/staff-accounts",
    };
  },
  Component: KpiWidgetView,
});

registerWidget<AttentionGroupData>({
  id: "people-attention",
  module: "people",
  zone: "attention",
  permission: "staff.manage",
  size: "md",
  order: 30,
  async load() {
    const staff = await getLiveStaffList();
    const invited = staff.filter((s) => !s.isActive && s.isInvited).length;
    return {
      title: "Staff Activation",
      items: [
        {
          id: "staff-awaiting-activation",
          label: "Staff Awaiting Activation",
          count: invited,
          severity: invited > 0 ? "medium" : "low",
          href: "/staff-accounts",
        },
      ],
    };
  },
  Component: AttentionWidgetView,
});

registerWidget<PeopleAccessPanelData>({
  id: "people-access-panel",
  module: "people",
  zone: "people",
  permission: "staff.manage",
  size: "full",
  order: 10,
  async load(ctx) {
    const [staff, auditSummary, canInvite] = await Promise.all([
      getLiveStaffList(),
      getPeopleSummary(ctx.campusId),
      canInvitePeople(ctx.campusId),
    ]);
    const activeStaff = staff.filter((s) => s.isActive).length;
    const invitedStaff = staff.filter((s) => !s.isActive && s.isInvited).length;
    const distinctRoles = new Set(staff.map((s) => s.role)).size;
    return {
      activeStaff,
      invitedStaff,
      rolesCount: distinctRoles,
      recentLogs: auditSummary.recentLogs,
      canInvite,
    };
  },
  Component: PeoplePanelView,
});
