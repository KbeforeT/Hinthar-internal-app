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
    <header className="print:hidden sticky top-0 z-50 w-full bg-[linear-gradient(180deg,#FFFFFF_0%,var(--hinthar-pearl)_100%)] text-[var(--hinthar-navy)] border-b-2 border-[var(--hinthar-gold)] shadow-[0_6px_22px_rgba(20,40,90,0.08)]">
      <div className="mx-auto flex min-h-[60px] max-w-7xl items-center justify-between gap-3 px-3 sm:px-6 py-2">
        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
          {leftSlot}
          <Link href={href} className="flex items-center gap-2.5 sm:gap-3 min-w-0 group">
            <Image
              src="/hinthar-logo.webp"
              alt="Hinthar Education Logo"
              width={44}
              height={44}
              priority
              className="h-11 w-11 shrink-0 object-contain drop-shadow-[0_2px_6px_rgba(20,40,90,0.16)] select-none"
            />
            <span className="text-base sm:text-lg font-bold tracking-wide text-[var(--hinthar-navy)] truncate">
              Hinthar Education
            </span>
          </Link>
        </div>
        {rightSlot ? <div className="flex items-center gap-2 shrink-0">{rightSlot}</div> : null}
      </div>
    </header>
  );
}
