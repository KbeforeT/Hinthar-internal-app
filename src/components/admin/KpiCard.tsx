import React from "react";
import Link from "next/link";

export interface KpiMetric {
  label: string;
  value: string;
  deltaLabel: string;
  trend: "up" | "down" | "neutral";
  href: string;
  emptyReason?: string;
}

const TREND_STYLE: Record<KpiMetric["trend"], string> = {
  up: "text-emerald-700 bg-emerald-50 border-emerald-200",
  down: "text-red-700 bg-red-50 border-red-200",
  neutral: "text-zinc-600 bg-zinc-100 border-zinc-200",
};

export function KpiCard({ data }: { data: KpiMetric }) {
  return (
    <Link
      href={data.href}
      className="group flex flex-col justify-between rounded-none border border-black/[0.06] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--hinthar-navy)]/40 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--hinthar-muted)]">
          {data.label}
        </span>
        <span className="text-[11px] text-[var(--hinthar-muted)] group-hover:text-[var(--hinthar-navy)]">&rarr;</span>
      </div>

      {data.emptyReason ? (
        <p className="mt-3 text-xs text-[var(--hinthar-muted)]">{data.emptyReason}</p>
      ) : (
        <>
          <div className="mt-2 text-2xl font-bold tracking-tight text-[var(--hinthar-text)]">
            {data.value}
          </div>
          <div className="mt-2.5 flex items-center gap-1.5">
            <span
              className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${TREND_STYLE[data.trend]}`}
            >
              {data.deltaLabel}
            </span>
          </div>
        </>
      )}
    </Link>
  );
}
