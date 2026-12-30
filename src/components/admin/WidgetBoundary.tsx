"use client";

import React from "react";

interface BoundaryState {
  hasError: boolean;
  message?: string;
}

export class WidgetErrorBoundary extends React.Component<
  { widgetId: string; children: React.ReactNode },
  BoundaryState
> {
  constructor(props: { widgetId: string; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)]/70 p-4 text-xs text-red-700">
          <p className="font-semibold">Widget unavailable ({this.props.widgetId})</p>
          <p className="mt-1 opacity-80">Other dashboard modules remain unaffected.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

export function WidgetSkeleton({ className = "h-28" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-none border border-black/[0.06] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-4 shadow-2xs ${className}`}
    >
      <div className="h-3 w-24 rounded bg-zinc-200" />
      <div className="mt-3 h-7 w-16 rounded bg-zinc-200" />
      <div className="mt-3 h-2.5 w-32 rounded bg-zinc-100" />
    </div>
  );
}
