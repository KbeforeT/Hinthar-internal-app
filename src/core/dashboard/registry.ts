import type React from "react";
import type { Permission } from "@/core/auth/permissions";

export type ModuleId = "student-services" | "academic" | "finance" | "people";
export type WidgetZone = "kpi" | "attention" | "trends" | "panel" | "people";
export type WidgetSize = "sm" | "md" | "lg" | "full";

export interface WidgetContext {
  organizationId: string;
  campusId: string | null;
  term: string;
  query?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface WidgetDefinition<TData = any> {
  id: string;
  module: ModuleId;
  zone: WidgetZone;
  permission: Permission;
  size: WidgetSize;
  order?: number;
  load: (ctx: WidgetContext) => Promise<TData>;
  Component: React.ComponentType<{ data: TData; ctx: WidgetContext }>;
}

const widgetMap = new Map<string, WidgetDefinition>();
const enabledModules = new Set<ModuleId>();

export function registerModule(moduleId: ModuleId): void {
  enabledModules.add(moduleId);
}

export function isModuleEnabled(moduleId: ModuleId): boolean {
  return enabledModules.has(moduleId);
}

export function registerWidget<TData>(widget: WidgetDefinition<TData>): void {
  enabledModules.add(widget.module);
  widgetMap.set(widget.id, widget);
}

export function getRegisteredWidgets(): WidgetDefinition[] {
  return Array.from(widgetMap.values()).sort((a, b) => (a.order ?? 100) - (b.order ?? 100));
}

export function getWidgetsForZone(zone: WidgetZone): WidgetDefinition[] {
  return getRegisteredWidgets().filter((w) => w.zone === zone);
}
