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
} from "lucide-react";
import { BrandTopBar } from "@/components/BrandTopBar";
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

      <div className="flex flex-1 flex-wrap items-center gap-2.5 min-w-0">
        <div className="relative flex-1 min-w-0 sm:flex-initial">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--hinthar-muted)]" />
          <input
            type="search"
            aria-label="Search dashboard"
            placeholder="Search..."
            value={currentQuery}
            onChange={(e) => updateParam("q", e.target.value)}
            className="w-full sm:w-56 rounded-none border border-[var(--hinthar-border)] bg-white py-2 pl-9 pr-3 text-base text-[var(--hinthar-text)] outline-none focus:border-[var(--hinthar-gold)]"
          />
        </div>

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Notifications"
            className="hinthar-btn-secondary min-h-[44px] min-w-[44px] px-2"
          >
            <Bell className="h-4 w-4 text-[var(--hinthar-navy)]" />
          </button>
          {notifOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-none border border-black/[0.08] bg-white p-3 shadow-lg z-50">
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
    <div className="min-h-screen flex flex-col text-[var(--hinthar-text)]">
      <BrandTopBar
        leftSlot={
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="min-[850px]:hidden hinthar-btn-secondary inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-xl"
          >
            ☰
          </button>
        }
      />

      {mobileOpen && (
        <div
          className="fixed inset-0 top-[62px] z-30 bg-[var(--hinthar-navy)]/50 min-[850px]:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="flex flex-1 min-h-0">
      <aside
        className={`${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } fixed inset-y-0 top-[62px] left-0 z-40 flex w-64 shrink-0 flex-col justify-between border-r border-[var(--hinthar-border)] bg-white p-4 transition-transform duration-200 min-[850px]:translate-x-0 min-[850px]:sticky min-[850px]:top-[62px] min-[850px]:h-[calc(100dvh-62px)]`}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between px-1">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--hinthar-navy)]">
                Hinthar International School
              </p>
              <p className="text-sm font-bold tracking-tight text-[var(--hinthar-text)]">
                Founder &amp; Admin
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="min-[850px]:hidden hinthar-btn-secondary px-3 text-xs"
              aria-label="Close navigation"
            >
              Close ✕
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
                  className={`flex min-h-[44px] items-center gap-2.5 rounded-none px-3 py-2 text-[13.5px] transition ${
                    active
                      ? "bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] font-semibold text-white shadow-xs"
                      : "font-medium text-[var(--hinthar-text)]/85 hover:bg-[var(--hinthar-navy-light)]"
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? "text-[var(--hinthar-gold)]" : "text-[var(--hinthar-muted)]"}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-[var(--hinthar-border)] pt-4">
            <Link
              href="/student-service"
              onClick={() => setMobileOpen(false)}
              className="flex min-h-[44px] items-center justify-between rounded-none border border-[var(--hinthar-navy)] bg-white px-3 py-2 text-xs font-bold text-[var(--hinthar-navy)] hover:bg-[var(--hinthar-navy-light)] transition"
            >
              <span>Operational Console</span>
              <span>&rarr;</span>
            </Link>
          </div>
        </div>

        <div className="space-y-2 border-t border-[var(--hinthar-border)] pt-3">
          <div className="px-2">
            <p className="truncate text-xs font-semibold text-[var(--hinthar-text)]">{user.name}</p>
            <p className="truncate text-[11px] text-[var(--hinthar-muted)]">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => void signOut({ callbackUrl: "/admin-login" })}
            className="flex min-h-[44px] w-full items-center gap-2 rounded-none px-3 py-2 text-xs font-bold text-[var(--hinthar-red)] hover:bg-[var(--hinthar-red-light)] transition"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="border-b border-[var(--hinthar-border)] bg-white px-3 py-3 sm:px-6">
          <Suspense fallback={<div className="h-11 flex-1" />}>
            <TopbarFilters />
          </Suspense>
        </div>

        <main className="flex-1 p-3 sm:p-6 pb-24 min-[850px]:pb-6">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
      </div>

      <nav
        aria-label="Mobile bottom navigation"
        className="print:hidden min-[850px]:hidden fixed inset-x-0 bottom-0 z-20 border-t border-[var(--hinthar-border)] bg-white shadow-[0_-4px_16px_rgba(20,40,90,0.08)]"
      >
        <div
          className="grid"
          style={{ gridTemplateColumns: `repeat(${Math.min(navItems.length, 4) + 1}, minmax(0, 1fr))` }}
        >
          {navItems.slice(0, 4).map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const shortLabel =
              item.href === "/dashboard"
                ? "Dashboard"
                : item.href === "/people/staff"
                  ? "Staff"
                  : item.href === "/people/roles"
                    ? "Roles"
                    : item.href === "/people/audit-log"
                      ? "Audit"
                      : item.label.split(" ")[0];
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[10px] leading-tight transition border-t-2 ${
                  active
                    ? "border-[var(--hinthar-gold)] bg-[var(--hinthar-navy-light)] font-bold text-[var(--hinthar-navy)]"
                    : "border-transparent font-normal text-[var(--hinthar-muted)] hover:bg-[var(--hinthar-navy-light)]/50"
                }`}
              >
                <Icon className={`h-5 w-5 shrink-0 ${active ? "text-[var(--hinthar-navy)]" : "text-[var(--hinthar-muted)]"}`} />
                <span className="truncate max-w-full">{shortLabel}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[10px] leading-tight transition border-t-2 ${
              mobileOpen
                ? "border-[var(--hinthar-gold)] bg-[var(--hinthar-navy-light)] font-bold text-[var(--hinthar-navy)]"
                : "border-transparent font-normal text-[var(--hinthar-muted)] hover:bg-[var(--hinthar-navy-light)]/50"
            }`}
          >
            <Menu className={`h-5 w-5 shrink-0 ${mobileOpen ? "text-[var(--hinthar-navy)]" : "text-[var(--hinthar-muted)]"}`} />
            <span>Menu</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
