import React from "react";
import Link from "next/link";

export interface ModulePanelData {
  title: string;
  description: string;
  href: string;
  stats: Array<{ label: string; value: string }>;
}

export function ModulePanelCard({ data }: { data: ModulePanelData }) {
  return (
    <div className="flex flex-col justify-between rounded-none border border-black/[0.06] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-sm space-y-4">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[var(--hinthar-text)]">{data.title}</h3>
          <Link href={data.href} className="text-xs font-medium text-[var(--hinthar-navy)] hover:underline">
            Open &rarr;
          </Link>
        </div>
        <p className="mt-1 text-xs text-[var(--hinthar-muted)]">{data.description}</p>
      </div>

      <dl className="grid grid-cols-2 gap-3 border-t border-black/[0.05] pt-3">
        {data.stats.map((st) => (
          <div key={st.label}>
            <dt className="text-[11px] text-[var(--hinthar-muted)]">{st.label}</dt>
            <dd className="mt-0.5 text-base font-bold text-[var(--hinthar-text)]">{st.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
