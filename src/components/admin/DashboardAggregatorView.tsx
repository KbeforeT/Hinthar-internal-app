import React, { Suspense } from "react";
import "@/modules";
import { can } from "@/core/auth/permissions";
import type { AdminSession } from "@/core/auth/session";
import {
  getWidgetsForZone,
  isModuleEnabled,
  type WidgetContext,
  type WidgetDefinition,
  type WidgetZone,
} from "@/core/dashboard/registry";
import { WidgetErrorBoundary, WidgetSkeleton } from "@/components/admin/WidgetBoundary";

async function WidgetSlot({
  widget,
  ctx,
}: {
  widget: WidgetDefinition;
  ctx: WidgetContext;
}) {
  const data = await widget.load(ctx);
  const Component = widget.Component;
  return <Component data={data} ctx={ctx} />;
}

async function filterZoneWidgets(zone: WidgetZone, campusId: string | null) {
  const candidates = getWidgetsForZone(zone);
  const checks = await Promise.all(candidates.map((w) => can(w.permission, campusId)));
  return candidates.filter((_, idx) => checks[idx]);
}

function renderWidgets(widgets: WidgetDefinition[], ctx: WidgetContext, skeletonClass?: string) {
  return widgets.map((widget) => (
    <WidgetErrorBoundary key={widget.id} widgetId={widget.id}>
      <Suspense fallback={<WidgetSkeleton className={skeletonClass} />}>
        <WidgetSlot widget={widget} ctx={ctx} />
      </Suspense>
    </WidgetErrorBoundary>
  ));
}

export async function DashboardAggregatorView({
  session,
  term = "2026-T2",
  query,
}: {
  session: AdminSession;
  term?: string;
  query?: string;
}) {
  const ctx: WidgetContext = {
    organizationId: session.organizationId,
    campusId: session.activeCampusId,
    term,
    query,
  };

  const [kpis, attention, trends, panels, peopleWidgets, isFounderView] = await Promise.all([
    filterZoneWidgets("kpi", ctx.campusId),
    filterZoneWidgets("attention", ctx.campusId),
    filterZoneWidgets("trends", ctx.campusId),
    filterZoneWidgets("panel", ctx.campusId),
    filterZoneWidgets("people", ctx.campusId),
    can("roles.manage", null),
  ]);

  const limitedKpis = kpis.slice(0, 6);
  const showFinancePlaceholder = !isModuleEnabled("finance") && isFounderView;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1D1D1F]">
            School Overview Dashboard
          </h1>
          <p className="text-xs text-[#6E6E73]">
            Signed in as <span className="font-medium text-[#1D1D1F]">{session.email}</span> · Term{" "}
            {ctx.term}
            {ctx.query ? ` · Filter: "${ctx.query}"` : ""}
          </p>
        </div>
      </div>

      {/* Zone 1: KPI Strip (max 6) */}
      <section aria-label="Key Performance Indicators" className="space-y-3">
        {limitedKpis.length === 0 ? (
          <div className="rounded-2xl border border-black/[0.06] bg-white p-6 text-xs text-[#6E6E73]">
            No KPI widgets are permitted for your current role.
          </div>
        ) : (
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {renderWidgets(limitedKpis, ctx, "h-28")}
          </div>
        )}
      </section>

      {/* Zone 2: Needs Attention Queue */}
      {attention.length > 0 && (
        <section aria-label="Needs Attention" className="space-y-3">
          <h2 className="text-sm font-semibold text-[#1D1D1F]">Needs Attention</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {renderWidgets(attention, ctx, "h-36")}
          </div>
        </section>
      )}

      {/* Zone 3: Trends */}
      {trends.length > 0 && (
        <section aria-label="Trends" className="space-y-3">
          <h2 className="text-sm font-semibold text-[#1D1D1F]">Trends</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {renderWidgets(trends, ctx, "h-60")}
          </div>
        </section>
      )}

      {/* Zone 4: Module Panels */}
      {(panels.length > 0 || showFinancePlaceholder) && (
        <section aria-label="Module Panels" className="space-y-3">
          <h2 className="text-sm font-semibold text-[#1D1D1F]">Modules</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {renderWidgets(panels, ctx, "h-44")}
            {showFinancePlaceholder && (
              <div className="flex flex-col justify-between rounded-2xl border border-dashed border-black/[0.14] bg-white/70 p-5 text-xs text-[#6E6E73]">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#1D1D1F]">Finance</h3>
                    <span className="rounded-full border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-600">
                      Not Enabled
                    </span>
                  </div>
                  <p className="mt-2">
                    Module not enabled. Register <code className="font-mono">src/modules/finance/widgets.ts</code> in{" "}
                    <code className="font-mono">src/modules/index.ts</code> to activate revenue &amp; fee widgets.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Zone 5: People & Access */}
      {peopleWidgets.length > 0 && (
        <section aria-label="People and Access" className="space-y-3">
          {renderWidgets(peopleWidgets, ctx, "h-48")}
        </section>
      )}
    </div>
  );
}
