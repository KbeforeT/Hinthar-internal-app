import React from "react";
import { registerWidget } from "@/core/dashboard/registry";
import { getLiveDashboardReport } from "@/core/dashboard/live-backend";
import { KpiCard, type KpiMetric } from "@/components/admin/KpiCard";
import { AttentionListCard, type AttentionGroupData } from "@/components/admin/AttentionListCard";
import { ModulePanelCard, type ModulePanelData } from "@/components/admin/ModulePanelCard";

function KpiWidgetView({ data }: { data: KpiMetric }) {
  return React.createElement(KpiCard, { data });
}

function AttentionWidgetView({ data }: { data: AttentionGroupData }) {
  return React.createElement(AttentionListCard, { data });
}

function PanelWidgetView({ data }: { data: ModulePanelData }) {
  return React.createElement(ModulePanelCard, { data });
}

function formatMmkShort(amount: number): string {
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}M MMK`;
  return `${Math.round(amount).toLocaleString("en-US")} MMK`;
}

registerWidget<KpiMetric>({
  id: "fin-fees-collected",
  module: "finance",
  zone: "kpi",
  permission: "finance.read",
  size: "sm",
  order: 60,
  async load() {
    const report = await getLiveDashboardReport();
    const f = report?.finance;
    const invoiced = f?.totalInvoicedMmk ?? 0;
    const collected = f?.totalCollectedMmk ?? 0;
    const pct = invoiced > 0 ? Math.round((collected / invoiced) * 1000) / 10 : 0;
    return {
      label: "Fees Collected vs Due",
      value: invoiced > 0 ? `${pct}%` : "0%",
      deltaLabel: `${formatMmkShort(collected)} / ${formatMmkShort(invoiced)}`,
      trend: pct >= 85 ? "up" : "neutral",
      href: "/finance",
    };
  },
  Component: KpiWidgetView,
});

registerWidget<AttentionGroupData>({
  id: "fin-attention",
  module: "finance",
  zone: "attention",
  permission: "finance.read",
  size: "md",
  order: 40,
  async load() {
    const report = await getLiveDashboardReport();
    const outstanding = report?.finance?.totalOutstandingMmk ?? 0;
    return {
      title: "Finance Attention",
      items: [
        {
          id: "outstanding-balance",
          label: `Outstanding: ${formatMmkShort(outstanding)}`,
          count: outstanding > 0 ? 1 : 0,
          severity: outstanding > 0 ? "medium" : "low",
          href: "/finance",
        },
      ],
    };
  },
  Component: AttentionWidgetView,
});

registerWidget<ModulePanelData>({
  id: "fin-panel",
  module: "finance",
  zone: "panel",
  permission: "finance.read",
  size: "md",
  order: 30,
  async load() {
    const report = await getLiveDashboardReport();
    const f = report?.finance;
    return {
      title: "Finance",
      description: "Live invoice totals, collections, and outstanding balances.",
      href: "/finance",
      stats: [
        { label: "Invoices", value: String(f?.invoiceCount ?? 0) },
        { label: "Invoiced", value: formatMmkShort(f?.totalInvoicedMmk ?? 0) },
        { label: "Collected", value: formatMmkShort(f?.totalCollectedMmk ?? 0) },
        { label: "Outstanding", value: formatMmkShort(f?.totalOutstandingMmk ?? 0) },
      ],
    };
  },
  Component: PanelWidgetView,
});
