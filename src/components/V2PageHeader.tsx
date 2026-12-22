"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_LINKS = [
  { href: "/admissions", label: "Admissions" },
  { href: "/v2/resources", label: "Resources & People" },
  { href: "/v2/operations", label: "Schedule, Attendance & QR" },
  { href: "/v2/exams", label: "Exams & Marks" },
  { href: "/v2/payroll", label: "Teacher Payroll" },
];

export function V2PageHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  const pathname = usePathname();
  return (
    <header className="bg-[#0F1F4B] text-white border-b-4 border-[#D4AF37] shadow-sm">
      <div className="max-w-6xl mx-auto px-6 py-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            <p className="text-sm text-[#E8EEF8] mt-0.5">{subtitle}</p>
          </div>
          <Link
            href="/"
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#D4AF37] text-[#0F1F4B] hover:bg-[#B8941F]"
          >
            Admin Hub
          </Link>
        </div>
        <nav className="flex flex-wrap gap-2">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#D4AF37] text-[#0F1F4B]"
                    : "bg-[#1E3A8A] text-white hover:bg-[#1E40AF]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
