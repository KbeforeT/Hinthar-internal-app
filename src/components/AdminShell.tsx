"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandTopBar } from "@/components/BrandTopBar";
import { useScheduleStore } from "@/components/ScheduleStoreProvider";
import { useAttendanceStore } from "@/components/AttendanceStoreProvider";
import { useBrowserSyncStore } from "@/components/BrowserSyncStoreProvider";
import { useAuth } from "@/components/AuthProvider";
import {
  canAccessGateCheckIn,
  CHECKIN_SUBMODULES,
  getGroupedVisibleModulesForRole,
  type AppGroupKey,
  type CoreNavIcon,
} from "@/constant/routing/role-menu-registry";

type NavIconName =
  | CoreNavIcon
  | "scan"
  | "pending"
  | "profile"
  | "logout"
  | "menu";

function NavIcon({ name, className = "h-4 w-4 shrink-0" }: { name: NavIconName; className?: string }) {
  const props = {
    className,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.75",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  switch (name) {
    case "hub":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "directory":
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "snowflake":
      return (
        <svg {...props}>
          <line x1="12" y1="2" x2="12" y2="22" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
          <line x1="19.07" y1="4.93" x2="4.93" y2="19.07" />
        </svg>
      );
    case "schedule":
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      );
    case "teachers":
      return (
        <svg {...props}>
          <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
          <path d="M6 12v5c3 3 9 3 12 0v-5" />
        </svg>
      );
    case "attendance":
      return (
        <svg {...props}>
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      );
    case "teacher-attendance":
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="8.5" cy="7" r="4" />
          <polyline points="17 11 19 13 23 9" />
        </svg>
      );
    case "payroll":
      return (
        <svg {...props}>
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <line x1="2" y1="10" x2="22" y2="10" />
          <line x1="6" y1="15" x2="10" y2="15" />
        </svg>
      );
    case "calendar":
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
          <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01" />
        </svg>
      );
    case "megaphone":
      return (
        <svg {...props}>
          <path d="M3 11l18-5v12L3 13v-2z" />
          <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
        </svg>
      );
    case "shield":
      return (
        <svg {...props}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case "qr":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h2M20 14v2" />
        </svg>
      );
    case "scan":
      return (
        <svg {...props}>
          <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
          <line x1="7" y1="12" x2="17" y2="12" />
        </svg>
      );
    case "pending":
      return (
        <svg {...props}>
          <rect x="8" y="2" width="8" height="4" rx="1" />
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
          <path d="m9 14 2 2 4-4" />
        </svg>
      );
    case "profile":
      return (
        <svg {...props}>
          <circle cx="12" cy="8" r="4" />
          <path d="M20 21a8 8 0 1 0-16 0" />
        </svg>
      );
    case "logout":
      return (
        <svg {...props}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      );
    case "menu":
      return (
        <svg {...props}>
          <line x1="4" y1="6" x2="20" y2="6" />
          <line x1="4" y1="12" x2="20" y2="12" />
          <line x1="4" y1="18" x2="20" y2="18" />
        </svg>
      );
  }
}

const MOBILE_SHORT_LABELS: Record<AppGroupKey, string> = {
  overview: "Overview",
  "student-service": "Students",
  academic: "Academic",
  finance: "Finance",
  governance: "Admin",
};

export function AdminShell({
  title,
  hidePageTitle = false,
  children,
}: {
  title: string;
  hidePageTitle?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { flushToBackend: flushSchedule } = useScheduleStore();
  const { flushAttendance } = useAttendanceStore();
  const { flushQueue } = useBrowserSyncStore();
  const { user } = useAuth();
  const role = (user?.role || "").toUpperCase();

  const groupedModules = getGroupedVisibleModulesForRole(role);
  const canAccessCheckIn = canAccessGateCheckIn(role);
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null);
  const sidebarOpen = openMenuPath === pathname;
  const setSidebarOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    setOpenMenuPath((prevPath) => {
      const prevOpen = prevPath === pathname;
      const shouldOpen = typeof next === "function" ? next(prevOpen) : next;
      return shouldOpen ? pathname : null;
    });
  };

  const isStudentServiceModule =
    pathname !== "/student-service" &&
    (pathname.startsWith("/student-service/") ||
      [
        "/academic-setup",
        "/levels",
        "/courses",
        "/majors",
        "/classes",
        "/students",
        "/attendance",
        "/teacher-attendance",
        "/guide-attendance",
        "/teaching-hours",
        "/frozen-students",
        "/communications",
        "/check-in",
        "/terminal",
        "/pending",
      ].some((p) => pathname === p || pathname.startsWith(`${p}/`)));

  const isAcademicModule =
    pathname !== "/academic" &&
    (pathname.startsWith("/academic/") ||
      ["/academic-year", "/schedule", "/teacher-timetable", "/teachers", "/grading"].includes(
        pathname,
      ));

  const isFinanceModule =
    pathname !== "/finance" && (pathname.startsWith("/finance/") || pathname === "/payroll");

  const parentAppBack = isStudentServiceModule
    ? { href: "/student-service", label: "Student Service App" }
    : isAcademicModule
      ? { href: "/academic", label: "Academic App" }
      : isFinanceModule
        ? { href: "/finance", label: "Finance App" }
        : null;

  const isCheckInPath = ["/student-service/check-in", "/check-in", "/terminal", "/pending"].includes(pathname);
  const navigateWithFlush = (targetHref: string) => {
    setSidebarOpen(false);
    if (targetHref !== pathname) {
      void Promise.all([
        flushSchedule(),
        flushAttendance("all"),
        flushQueue(),
      ]);
    }
  };

  const groupIcons: Record<AppGroupKey, NavIconName> = {
    overview: "hub",
    "student-service": "directory",
    academic: "schedule",
    finance: "payroll",
    governance: "shield",
  };

  const isGroupActiveFor = (groupKey: AppGroupKey, hubHref?: string) =>
    (hubHref && pathname === hubHref) ||
    (groupKey === "student-service" && isStudentServiceModule && !isCheckInPath) ||
    (groupKey === "academic" && isAcademicModule) ||
    (groupKey === "finance" && isFinanceModule);

  const mobileTabs: Array<{
    href: string;
    label: string;
    icon: NavIconName;
    active: boolean;
  }> = [];

  for (const group of groupedModules) {
    if (!group.hubHref) continue;
    mobileTabs.push({
      href: group.hubHref,
      label: MOBILE_SHORT_LABELS[group.key],
      icon: groupIcons[group.key],
      active: isGroupActiveFor(group.key, group.hubHref),
    });
  }

  if (mobileTabs.length < 4 && canAccessCheckIn) {
    mobileTabs.push({
      href: "/student-service/check-in",
      label: "Check-In",
      icon: "qr",
      active: isCheckInPath,
    });
  }

  if (mobileTabs.length < 3) {
    for (const group of groupedModules) {
      for (const item of group.items) {
        if (mobileTabs.length >= 4) break;
        if (mobileTabs.some((t) => t.href === item.href)) continue;
        mobileTabs.push({
          href: item.href,
          label: item.label.split(" ")[0],
          icon: item.icon,
          active: pathname === item.href,
        });
      }
    }
  }

  const visibleMobileTabs = mobileTabs.slice(0, 4);
  const mobileTabHrefs = new Set(visibleMobileTabs.map((t) => t.href));
  const hasExtraNavOnMobile = groupedModules.some((group) =>
    group.hubHref
      ? !mobileTabHrefs.has(group.hubHref)
      : group.items.some((item) => !mobileTabHrefs.has(item.href))
  );
  const anyMobileTabActive = visibleMobileTabs.some((t) => t.active);
  const menuTabActive = sidebarOpen || !anyMobileTabActive;

  return (
    <div className="min-h-screen flex flex-col print:bg-white text-[var(--hinthar-text)]">
      <BrandTopBar
        rightSlot={
          user?.email ? (
            <div className="hidden min-[850px]:flex items-center gap-2.5 text-xs">
              <span className="border border-[var(--hinthar-gold)] bg-[var(--hinthar-gold-light)] px-2.5 py-1 text-[11px] font-bold text-[var(--hinthar-navy)]">
                {role || "STAFF"}
              </span>
              <span className="text-[var(--hinthar-navy)] font-normal truncate max-w-[200px]">{user.email}</span>
            </div>
          ) : null
        }
      />

      {sidebarOpen && (
        <div
          className="print:hidden fixed inset-x-0 top-[62px] bottom-[58px] z-30 bg-[var(--hinthar-navy)]/50 min-[850px]:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="flex flex-1 min-h-0">
          <aside
            className={`print:hidden fixed top-[62px] bottom-[58px] left-0 z-40 w-[260px] shrink-0 bg-white text-[var(--hinthar-text)] p-4 flex flex-col justify-between border-r border-[var(--hinthar-border)] shadow-[4px_0_24px_rgba(20,40,90,0.08)] overflow-y-auto transition-transform duration-200 ${
              sidebarOpen ? "translate-x-0" : "-translate-x-full"
            } min-[850px]:bottom-0 min-[850px]:translate-x-0 min-[850px]:sticky min-[850px]:top-[62px] min-[850px]:h-[calc(100dvh-62px)]`}
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-[var(--hinthar-border)] pb-3 min-[850px]:hidden">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--hinthar-navy)]">
                  More Menu
                </span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close navigation menu"
                  className="hinthar-btn-secondary min-h-[44px] px-3 text-xs"
                >
                  Close ✕
                </button>
              </div>
              <nav className={hasExtraNavOnMobile ? "space-y-1.5" : "hidden min-[850px]:block space-y-1.5"}>
                {groupedModules.map((group) => {
                  if (!group.hubHref) {
                    const hasMobileItem = group.items.some((item) => !mobileTabHrefs.has(item.href));
                    return (
                      <div
                        key={group.key}
                        className={`${hasMobileItem ? "block" : "hidden min-[850px]:block"} space-y-1 pt-2 first:pt-0`}
                      >
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--hinthar-muted)] px-2.5 pb-0.5">
                          {group.label}
                        </p>
                        {group.items.map((item) => {
                          const isActive = pathname === item.href;
                          const inBottomBar = mobileTabHrefs.has(item.href);
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={() => navigateWithFlush(item.href)}
                              className={`${inBottomBar ? "hidden min-[850px]:flex" : "flex"} items-center gap-2.5 px-3 py-2 rounded-none text-[13px] transition border ${
                                isActive
                                  ? "bg-[var(--hinthar-navy)] text-white font-bold border-[var(--hinthar-gold)] shadow-xs"
                                  : "border-transparent text-[var(--hinthar-navy)] hover:bg-[var(--hinthar-navy-light)] font-normal"
                              }`}
                            >
                              <NavIcon name={item.icon} className={`h-4 w-4 shrink-0 ${isActive ? "text-[var(--hinthar-gold)]" : "text-[var(--hinthar-navy)]/70"}`} />
                              <span>{item.label}</span>
                            </Link>
                          );
                        })}
                      </div>
                    );
                  }

                  const isGroupActive = isGroupActiveFor(group.key, group.hubHref);

                  const appHref = group.hubHref;
                  const inBottomBar = mobileTabHrefs.has(appHref);
                  return (
                    <Link
                      key={group.key}
                      href={appHref}
                      onClick={() => navigateWithFlush(appHref)}
                      className={`${inBottomBar ? "hidden min-[850px]:flex" : "flex"} items-center gap-2.5 px-3 py-2.5 rounded-none text-[13px] transition border ${
                        isGroupActive
                          ? "bg-[var(--hinthar-navy)] text-white font-bold border-[var(--hinthar-gold)] shadow-xs"
                          : "border-transparent text-[var(--hinthar-navy)] hover:bg-[var(--hinthar-navy-light)] font-normal"
                      }`}
                    >
                      <NavIcon
                        name={groupIcons[group.key]}
                        className={`h-4 w-4 shrink-0 ${isGroupActive ? "text-[var(--hinthar-gold)]" : "text-[var(--hinthar-navy)]/70"}`}
                      />
                      <span>{group.label}</span>
                    </Link>
                  );
                })}
              </nav>

              {canAccessCheckIn && (
                <div className={`space-y-2 ${hasExtraNavOnMobile ? "pt-4 border-t border-[var(--hinthar-border)]" : "min-[850px]:pt-4 min-[850px]:border-t min-[850px]:border-[var(--hinthar-border)]"}`}>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--hinthar-muted)] px-1">
                    Pinned · Daily
                  </p>
                  <Link
                    href="/student-service/check-in"
                    onClick={() => setSidebarOpen(false)}
                    className={`${mobileTabHrefs.has("/student-service/check-in") ? "hidden min-[850px]:flex" : "flex"} min-h-[44px] items-center justify-between px-3 py-2 rounded-none text-[13px] font-bold border transition ${
                      ["/student-service/check-in", "/check-in"].includes(pathname)
                        ? "bg-[var(--hinthar-navy)] text-white border-[var(--hinthar-gold)]"
                        : "bg-[var(--hinthar-gold-light)] text-[var(--hinthar-navy)] border-[var(--hinthar-gold)] hover:bg-[var(--hinthar-navy-light)]"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <NavIcon
                        name="qr"
                        className={`h-4 w-4 ${
                          ["/student-service/check-in", "/check-in"].includes(pathname)
                            ? "text-[var(--hinthar-gold)]"
                            : "text-[var(--hinthar-navy)]"
                        }`}
                      />
                      <span>Gate Check-In</span>
                    </span>
                    <span
                      className={`text-xs ${
                        ["/student-service/check-in", "/check-in"].includes(pathname)
                          ? "text-[var(--hinthar-gold)]"
                          : "text-[var(--hinthar-navy)]"
                      }`}
                    >
                      &rarr;
                    </span>
                  </Link>
                  <div className="grid grid-cols-2 gap-1.5">
                    {CHECKIN_SUBMODULES.map((sub) => {
                      const subActive = pathname === sub.href;
                      const iconName: NavIconName = sub.href === "/terminal" ? "scan" : "pending";
                      return (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          onClick={() => setSidebarOpen(false)}
                          className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 px-2 py-1.5 rounded-none border text-xs font-bold transition ${
                            subActive
                              ? "bg-[var(--hinthar-navy)] text-white border-[var(--hinthar-gold)]"
                              : "bg-white border-[var(--hinthar-navy)] text-[var(--hinthar-navy)] hover:bg-[var(--hinthar-navy-light)]"
                          }`}
                        >
                          <NavIcon name={iconName} className={`h-3.5 w-3.5 ${subActive ? "text-[var(--hinthar-gold)]" : "text-[var(--hinthar-navy)]"}`} />
                          <span>{sub.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1.5 pt-3 border-t border-[var(--hinthar-border)]">
              <Link
                href="/profile"
                onClick={() => setSidebarOpen(false)}
                className={`flex min-h-[44px] items-center gap-2.5 px-3 py-2 rounded-none text-xs font-bold border transition ${
                  pathname === "/profile"
                    ? "bg-[var(--hinthar-navy)] text-white border-[var(--hinthar-gold)]"
                    : "border-transparent text-[var(--hinthar-navy)] hover:bg-[var(--hinthar-navy-light)]"
                }`}
              >
                <NavIcon name="profile" className={`h-4 w-4 ${pathname === "/profile" ? "text-[var(--hinthar-gold)]" : "text-[var(--hinthar-navy)]/75"}`} />
                <span>Admin Profile</span>
              </Link>
              <form action="/api/auth/logout" method="POST">
                <button
                  type="submit"
                  className="flex min-h-[44px] w-full items-center gap-2.5 text-left px-3 py-2 rounded-none text-xs font-bold text-[var(--hinthar-red)] border border-transparent hover:border-[var(--hinthar-red)] hover:bg-[var(--hinthar-red-light)] transition"
                >
                  <NavIcon name="logout" className="h-4 w-4 text-[var(--hinthar-red)]" />
                  <span>Log out</span>
                </button>
              </form>
            </div>
          </aside>

        <main className="flex-1 min-w-0 p-3 sm:p-6 pb-24 min-[850px]:pb-16 print:p-0 print:pb-0 overflow-y-auto">
          <div className="max-w-7xl mx-auto space-y-6">
            {(parentAppBack || !hidePageTitle) && (
              <div className="print:hidden flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hinthar-border)] pb-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  {parentAppBack && (
                    <Link
                      href={parentAppBack.href}
                      aria-label={`Back to ${parentAppBack.label}`}
                      title={`Back to ${parentAppBack.label}`}
                      className="hinthar-btn-secondary inline-flex items-center gap-1.5 shrink-0 px-3 py-2 text-xs"
                    >
                      <span>&larr;</span>
                      <span className="hidden sm:inline">{parentAppBack.label}</span>
                    </Link>
                  )}
                  {!hidePageTitle && (
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight truncate text-[var(--hinthar-navy)]">
                      {title}
                    </h1>
                  )}
                </div>
              </div>
            )}
            {children}
          </div>
        </main>
      </div>

      <nav
        aria-label="Mobile bottom navigation"
        className="print:hidden min-[850px]:hidden fixed inset-x-0 bottom-0 z-40 h-[58px] border-t border-[var(--hinthar-border)] bg-white shadow-[0_-4px_16px_rgba(20,40,90,0.08)]"
      >
        <div
          className="grid h-full"
          style={{ gridTemplateColumns: `repeat(${visibleMobileTabs.length + 1}, minmax(0, 1fr))` }}
        >
          {visibleMobileTabs.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              onClick={() => navigateWithFlush(tab.href)}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[10px] leading-tight transition border-t-2 ${
                tab.active
                  ? "border-[var(--hinthar-gold)] bg-[var(--hinthar-navy-light)] font-bold text-[var(--hinthar-navy)]"
                  : "border-transparent font-normal text-[var(--hinthar-muted)] hover:bg-[var(--hinthar-navy-light)]/50"
              }`}
            >
              <NavIcon
                name={tab.icon}
                className={`h-5 w-5 shrink-0 ${tab.active ? "text-[var(--hinthar-navy)]" : "text-[var(--hinthar-muted)]"}`}
              />
              <span className="truncate max-w-full">{tab.label}</span>
            </Link>
          ))}
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label={sidebarOpen ? "Close menu" : "Open menu"}
            aria-expanded={sidebarOpen}
            className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[10px] leading-tight transition border-t-2 ${
              menuTabActive
                ? "border-[var(--hinthar-gold)] bg-[var(--hinthar-navy-light)] font-bold text-[var(--hinthar-navy)]"
                : "border-transparent font-normal text-[var(--hinthar-muted)] hover:bg-[var(--hinthar-navy-light)]/50"
            }`}
          >
            <NavIcon
              name="menu"
              className={`h-5 w-5 shrink-0 ${menuTabActive ? "text-[var(--hinthar-navy)]" : "text-[var(--hinthar-muted)]"}`}
            />
            <span>Menu</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
export default AdminShell;
