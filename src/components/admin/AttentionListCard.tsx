import React from "react";
import Link from "next/link";

export interface AttentionItem {
  id: string;
  label: string;
  count: number;
  severity: "high" | "medium" | "low";
  href: string;
}

export interface AttentionGroupData {
  title: string;
  items: AttentionItem[];
}

const SEVERITY_BADGE: Record<AttentionItem["severity"], string> = {
  high: "border-red-200 bg-[var(--hinthar-red-light)] text-[var(--hinthar-red)]",
  medium: "border-amber-200 bg-amber-50 text-amber-700",
  low: "border-zinc-200 bg-zinc-100 text-zinc-700",
};

export function AttentionListCard({ data }: { data: AttentionGroupData }) {
  return (
    <div className="rounded-none border border-black/[0.06] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-4 shadow-sm space-y-3">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--hinthar-muted)]">
        {data.title}
      </h3>
      {data.items.length === 0 ? (
        <p className="py-2 text-xs text-[var(--hinthar-muted)]">Nothing needs attention right now.</p>
      ) : (
        <ul className="divide-y divide-black/[0.05]">
          {data.items.map((item) => (
            <li key={item.id}>
              <Link
                href={item.href}
                className="flex items-center justify-between gap-3 py-2.5 text-xs hover:text-[var(--hinthar-navy)] transition"
              >
                <span className="font-medium text-[var(--hinthar-text)]">{item.label}</span>
                <span
                  className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${SEVERITY_BADGE[item.severity]}`}
                >
                  {item.count}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
