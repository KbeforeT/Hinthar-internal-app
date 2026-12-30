"use client";

import React from "react";
import Link from "next/link";

export type CoverPresetId =
  | "sky-plaid"
  | "slate-circles"
  | "cobalt-pixels"
  | "amber-hex"
  | "ochre-triangles"
  | "cool-facets";

export function CoverCard({
  title,
  subtitle,
  footerText,
  footer,
  href,
  onClick,
  onQuickCreate,
  quickCreateLabel,
}: {
  cardKey?: string;
  title: string;
  subtitle?: string;
  footerText?: string;
  footer?: React.ReactNode;
  defaultPreset?: CoverPresetId;
  href?: string;
  onClick?: () => void;
  onQuickCreate?: () => void;
  quickCreateLabel?: string;
}) {
  const itemClass =
    "hinthar-card group flex min-h-[68px] w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-[var(--hinthar-gold-light)]/45";

  const content = (
    <>
      <div className="min-w-0 flex-1 space-y-0.5">
        <h3 className="text-sm font-bold leading-snug text-[var(--hinthar-navy)] truncate">
          {title}
        </h3>
        {subtitle && (
          <p className="text-xs text-[var(--hinthar-muted)] truncate">{subtitle}</p>
        )}
        {(footer ?? footerText) && (
          <div className="pt-0.5 text-[11px] font-medium text-[var(--hinthar-muted)]">
            {footer ?? footerText}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {onQuickCreate && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onQuickCreate();
            }}
            title={quickCreateLabel || `Add ${title}`}
            aria-label={quickCreateLabel || `Add ${title}`}
            className="hinthar-btn-secondary min-h-[44px] min-w-[44px] text-sm"
          >
            +
          </button>
        )}
        <span
          aria-hidden="true"
          className="text-sm font-bold text-[var(--hinthar-navy)] transition-transform group-hover:translate-x-0.5"
        >
          &rarr;
        </span>
      </div>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={itemClass}>
        {content}
      </Link>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onClick?.()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick?.();
        }
      }}
      className={`${itemClass} cursor-pointer`}
    >
      {content}
    </div>
  );
}
