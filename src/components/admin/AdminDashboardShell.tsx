"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Bell,
  Building2,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Shield,
  Users,
  X,
} from "lucide-react";
import { useCampus } from "@/core/tenancy/CampusProvider";

export interface AdminNavPermissions {
  canViewDashboard: boolean;
  canManageStaff: boolean;
  canManageRoles: boolean;
  canReadAudit: boolean;
}

const TERM_OPTIONS = [
  { value: "2026-T2", label: "2026–2027 · Term 2 (Current)" },
  { value: "2026-T1", label: "2026–2027 · Term 1" },
  { value: "2025-T3", label: "2025–2026 · Term 3" },
] as const;

function TopbarFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { campuses, activeCampusId, hasOrgWideAccess, showSwitcher, isSwitching, switchCampus } =
    useCampus();

  const currentTerm = searchParams.get("term") ?? TERM_OPTIONS[0].value;
  const currentQuery = searchParams.get("q") ?? "";
  const [notifOpen, setNotifOpen] = useState(false);

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (value.trim()) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <div className="flex flex-1 flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        {showSwitcher && (
          <label className="inline-flex items-center gap-1.5 rounded-none border border-black/[0.08] bg-white px-2.5 py-1.5 text-xs shadow-2xs">
            <Building2 className="h-3.5 w-3.5 text-[var(--hinthar-muted)]" />
            <select
              aria-label="Active Campus"
              disabled={isSwitching}
              value={activeCampusId ?? ""}
              onChange={(e) => switchCampus(e.target.value || null)}
              className="bg-transparent font-medium text-[var(--hinthar-text)] outline-none disabled:opacity-60"
            >
              {hasOrgWideAccess && <option value="">All Campuses</option>}
              {campuses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </label>
        )}

        <select
          aria-label="Academic Year and Term"
          value={currentTerm}
          onChange={(e) => updateParam("term", e.target.value)}
          className="rounded-none border border-black/[0.08] bg-white px-3 py-1.5 text-xs font-medium text-[var(--hinthar-text)] shadow-2xs outline-none focus:border-[var(--hinthar-navy)]"
        >
          {TERM_OPTIONS.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--hinthar-muted)]" />
          <input
            type="search"
            aria-label="Search dashboard"
            placeholder="Search..."
            value={currentQuery}
            onChange={(e) => updateParam("q", e.target.value)}
            className="w-40 sm:w-56 rounded-none border border-black/[0.08] bg-white py-1.5 pl-8 pr-3 text-xs text-[var(--hinthar-text)] shadow-2xs outline-none focus:border-[var(--hinthar-navy)]"
          />
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Notifications"
            className="inline-flex h-8 w-8 items-center justify-center rounded-none border border-black/[0.08] bg-white text-[var(--hinthar-text)] shadow-2xs hover:bg-black/[0.03] transition"
          >
            <Bell className="h-4 w-4 text-[var(--hinthar-muted)]" />
          </button>
          {notifOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-none border border-black/[0.08] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-3 shadow-lg z-50">
              <p className="text-xs font-semibold text-[var(--hinthar-text)]">Notifications</p>
              <p className="mt-2 text-xs text-[var(--hinthar-muted)]">
                No new alerts. Actionable items appear in the Needs Attention queue.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminDashboardShell({
  user,
  permissions,
  children,
}: {
  user: { name: string; email: string };
  permissions: AdminNavPermissions;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    permissions.canViewDashboard && {
      href: "/dashboard",
      label: "Founder Dashboard",
      icon: LayoutDashboard,
    },
    permissions.canManageStaff && {
      href: "/people/staff",
      label: "Staff & Access",
      icon: Users,
    },
    permissions.canManageRoles && {
      href: "/people/roles",
      label: "Roles & Permissions",
      icon: Shield,
    },
    permissions.canReadAudit && {
      href: "/people/audit-log",
      label: "Audit Log",
      icon: FileText,
    },
  ].filter(Boolean) as Array<{
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;

  return (
    <div className="min-h-screen flex bg-[var(--hinthar-navy-light)] text-[var(--hinthar-text)]">
      <aside
        className={`${
          mobileOpen ? "fixed inset-y-0 left-0 z-40 flex" : "hidden md:flex"
        } w-64 shrink-0 flex-col justify-between border-r border-black/[0.08] bg-[var(--hinthar-navy-light)]/90 p-4 backdrop-blur-xl md:sticky md:top-0 md:h-screen`}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between px-1">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--hinthar-navy)]">
                Hinthar Education
              </p>
              <p className="text-sm font-bold tracking-tight text-[var(--hinthar-text)]">
                Founder &amp; Admin
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="md:hidden inline-flex h-8 w-8 items-center justify-center rounded-none border border-black/[0.08] bg-white"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 rounded-none px-3 py-2 text-[13.5px] transition ${
                    active
                      ? "bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] font-semibold text-white shadow-xs"
                      : "font-medium text-[var(--hinthar-text)]/85 hover:bg-black/[0.05]"
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? "text-white" : "text-[var(--hinthar-muted)]"}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-black/[0.08] pt-4">
            <Link
              href="/student-service"
              className="flex items-center justify-between rounded-none border border-black/[0.08] bg-white/80 px-3 py-2 text-xs font-medium text-[var(--hinthar-text)] hover:bg-white transition"
            >
              <span>Operational Console</span>
              <span className="text-[var(--hinthar-muted)]">&rarr;</span>
            </Link>
          </div>
        </div>

        <div className="space-y-2 border-t border-black/[0.08] pt-3">
          <div className="px-2">
            <p className="truncate text-xs font-semibold text-[var(--hinthar-text)]">{user.name}</p>
            <p className="truncate text-[11px] text-[var(--hinthar-muted)]">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => void signOut({ callbackUrl: "/admin-login" })}
            className="flex w-full items-center gap-2 rounded-none px-3 py-2 text-xs font-medium text-[var(--hinthar-red)] hover:bg-[var(--hinthar-red)]/10 transition"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-black/[0.08] bg-[var(--hinthar-navy-light)]/90 px-4 py-3 backdrop-blur-md sm:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="md:hidden inline-flex h-8 w-8 items-center justify-center rounded-none border border-black/[0.08] bg-white"
          >
            <Menu className="h-4 w-4" />
          </button>

          <Suspense fallback={<div className="h-8 flex-1" />}>
            <TopbarFilters />
          </Suspense>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
