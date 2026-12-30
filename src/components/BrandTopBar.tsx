"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";

export function BrandTopBar({
  leftSlot,
  rightSlot,
  href = "/",
}: {
  leftSlot?: React.ReactNode;
  rightSlot?: React.ReactNode;
  href?: string;
}) {
  return (
    <header className="print:hidden sticky top-0 z-50 w-full bg-[var(--hinthar-navy)] text-white border-b-[3px] border-[var(--hinthar-gold)] shadow-[0_4px_14px_rgba(20,40,90,0.18)]">
      <div className="mx-auto flex min-h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 py-2">
        <div className="flex items-center gap-3 min-w-0">
          {leftSlot}
          <Link href={href} className="flex items-center gap-3 min-w-0 group">
            <Image
              src="/hinthar-logo.webp"
              alt="Hinthar Education Logo"
              width={36}
              height={36}
              priority
              className="h-9 w-9 shrink-0 object-contain bg-white/95 p-0.5 border border-[var(--hinthar-gold)] select-none"
            />
            <span className="text-sm sm:text-base font-bold tracking-wide text-white truncate">
              Hinthar Education
            </span>
          </Link>
        </div>
        {rightSlot ? <div className="flex items-center gap-2 shrink-0">{rightSlot}</div> : null}
      </div>
    </header>
  );
}
