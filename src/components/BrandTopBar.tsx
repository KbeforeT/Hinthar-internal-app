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
    <header className="print:hidden sticky top-0 z-50 w-full bg-[var(--hinthar-navy)] text-white border-b-[3px] border-[var(--hinthar-gold)] shadow-[0_6px_22px_rgba(20,40,90,0.22)]">
      <div className="mx-auto flex min-h-[64px] max-w-7xl items-center justify-between gap-3 px-3 sm:px-6 py-2">
        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
          {leftSlot}
          <Link href={href} className="flex items-center gap-2.5 sm:gap-3 min-w-0 group">
            <Image
              src="/hinthar-logo.webp"
              alt="Hinthar International School Logo"
              width={44}
              height={44}
              priority
              className="h-11 w-11 shrink-0 bg-white p-0.5 object-contain select-none"
            />
            <span className="text-sm sm:text-lg font-bold tracking-wide text-white truncate">
              Hinthar International School
            </span>
          </Link>
        </div>
        {rightSlot ? <div className="flex items-center gap-2 shrink-0 text-white">{rightSlot}</div> : null}
      </div>
    </header>
  );
}
