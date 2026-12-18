"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useScheduleStore } from "@/components/ScheduleStoreProvider";
import { useAttendanceStore } from "@/components/AttendanceStoreProvider";
import { useBrowserSyncStore } from "@/components/BrowserSyncStoreProvider";
import { useAuth } from "@/components/AuthProvider";
import { BulkExcelImportModal } from "@/components/BulkExcelImportModal";
import { invalidateClientCache } from "@/lib/client-cache";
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
  | "logout";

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
  }
}

function SidebarToggleIcon() {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <line x1="9" y1="4" x2="9" y2="20" />
      <line x1="13" y1="9" x2="17" y2="9" />
      <line x1="13" y1="12" x2="17" y2="12" />
      <line x1="13" y1="15" x2="17" y2="15" />
    </svg>
  );
}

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
  const router = useRouter();
  const { flushToBackend: flushSchedule } = useScheduleStore();
  const { flushAttendance } = useAttendanceStore();
  const { flushQueue } = useBrowserSyncStore();
  const { user } = useAuth();
  const role = (user?.role || "").toUpperCase();

  const groupedModules = getGroupedVisibleModulesForRole(role);
  const canAccessCheckIn = canAccessGateCheckIn(role);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [quickImportStudentsOpen, setQuickImportStudentsOpen] = useState(false);

  const allQuickCreateActions: Array<{
    label: string;
    href: string;
    icon: NavIconName;
    roles: string[];
  }> = [
    {
      label: "Import Students",
      href: "/student-service/students",
      icon: "directory",
      roles: ["SUPER_ADMIN", "ADMIN", "STUDENT_SERVICE_ADMIN", "ACADEMIC_ADMIN"],
    },
    {
      label: "Directory Setup",
      href: "/student-service/directory",
      icon: "hub",
      roles: ["SUPER_ADMIN", "ADMIN", "STUDENT_SERVICE_ADMIN", "ACADEMIC_ADMIN"],
    },
    {
      label: "Academic Year",
      href: "/academic/calendar",
      icon: "calendar",
      roles: ["SUPER_ADMIN", "ADMIN", "ACADEMIC_ADMIN"],
    },
    {
      label: "Schedule Slot",
      href: "/academic/schedules",
      icon: "schedule",
      roles: ["SUPER_ADMIN", "ADMIN", "ACADEMIC_ADMIN"],
    },
    {
      label: "Add Teacher",
      href: "/academic/teachers",
      icon: "teachers",
      roles: ["SUPER_ADMIN", "ADMIN", "ACADEMIC_ADMIN"],
    },
    {
      label: "Notice / Event",
      href: "/student-service/communications",
      icon: "megaphone",
      roles: ["SUPER_ADMIN", "ADMIN", "STUDENT_SERVICE_ADMIN"],
    },
    {
      label: "Staff Account",
      href: "/staff-accounts",
      icon: "shield",
      roles: ["SUPER_ADMIN"],
    },
  ];
  const quickCreateActions = allQuickCreateActions.filter((a) => a.roles.includes(role));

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

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      const timer = setTimeout(() => {
        setSidebarOpen(false);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, []);

  return (
    <div className="min-h-screen flex bg-[#F5F5F7] print:bg-white text-[#1D1D1F] transition-colors duration-200">
      {sidebarOpen && (
        <aside className="print:hidden fixed inset-y-0 left-0 z-40 w-64 shrink-0 bg-[#EBEBF0]/85 backdrop-blur-2xl text-[#1D1D1F] p-4 flex flex-col justify-between border-r border-black/[0.08] overflow-y-auto md:sticky md:top-0 md:h-screen">
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="relative h-9 w-9 shrink-0 flex items-center justify-center">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-1 rounded-full bg-[radial-gradient(circle,rgba(201,162,39,0.28)_0%,rgba(30,58,138,0.14)_58%,transparent_78%)] blur-xs"
                  />
                  <Image
                    src="/hinthar-logo.webp"
                    alt="Hinthar Logo"
                    width={36}
                    height={36}
                    priority
                    className="relative h-9 w-9 object-contain select-none"
                  />
                </div>
                <div className="min-w-0">
                  <h2
                    style={{ fontFamily: "var(--font-cinzel), Georgia, serif" }}
                    className="text-[13px] font-bold leading-tight tracking-[0.12em] uppercase bg-gradient-to-r from-[#13295B] via-[#1E3A8A] to-[#B8922E] bg-clip-text text-transparent drop-shadow-[0_2px_10px_rgba(30,58,138,0.22)] select-none"
                  >
                    Hinthar Education
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                title="Hide sidebar"
                aria-label="Hide sidebar"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-black/[0.08] bg-white/70 text-[#1D1D1F] hover:bg-white transition shadow-2xs"
              >
                <SidebarToggleIcon />
              </button>
            </div>

            <nav className="space-y-1.5">
              {groupedModules.map((group) => {
                const groupIcons: Record<AppGroupKey, NavIconName> = {
                  overview: "hub",
                  "student-service": "directory",
                  academic: "schedule",
                  finance: "payroll",
                  governance: "shield",
                };

                const isCheckInPath = ["/student-service/check-in", "/check-in", "/terminal", "/pending"].includes(pathname);
                const navigateWithFlush = async (e: React.MouseEvent, targetHref: string) => {
                  if (typeof window !== "undefined" && window.innerWidth < 768) {
                    setSidebarOpen(false);
                  }
                  if (targetHref !== pathname) {
                    e.preventDefault();
                    await Promise.all([
                      flushSchedule(),
                      flushAttendance("all"),
                      flushQueue(),
                    ]);
                    router.push(targetHref);
                  }
                };

                if (!group.hubHref) {
                  return (
                    <div key={group.key} className="space-y-1 pt-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#86868B] px-2.5">
                        {group.label}
                      </p>
                      {group.items.map((item) => {
                        const isActive = pathname === item.href;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={(e) => void navigateWithFlush(e, item.href)}
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13.5px] transition ${
                              isActive
                                ? "bg-gradient-to-r from-[#1E3A8A] via-[#2E4777] to-[#243960] text-white font-semibold border border-[#C9A227]/50 shadow-[0_2px_10px_rgba(201,162,39,0.22)]"
                                : "text-[#1D1D1F]/85 hover:bg-black/[0.05] font-medium"
                            }`}
                          >
                            <NavIcon name={item.icon} className={`h-4 w-4 shrink-0 ${isActive ? "text-[#E6C96A]" : "text-[#86868B]"}`} />
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>
                  );
                }

                const isGroupActive =
                  pathname === group.hubHref ||
                  (group.key === "student-service" &&
                    !isCheckInPath &&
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
                      ].some((p) => pathname === p || pathname.startsWith(`${p}/`)))) ||
                  (group.key === "academic" &&
                    (pathname.startsWith("/academic/") ||
                      ["/academic-year", "/schedule", "/teacher-timetable", "/teachers", "/grading"].includes(
                        pathname
                      ))) ||
                  (group.key === "finance" &&
                    (pathname.startsWith("/finance/") || pathname === "/payroll"));

                const appHref = group.hubHref;
                return (
                  <Link
                    key={group.key}
                    href={appHref}
                    onClick={(e) => void navigateWithFlush(e, appHref)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13.5px] transition ${
                      isGroupActive
                        ? "bg-gradient-to-r from-[#1E3A8A] via-[#2E4777] to-[#243960] text-white font-semibold border border-[#C9A227]/50 shadow-[0_2px_10px_rgba(201,162,39,0.22)]"
                        : "text-[#1D1D1F]/85 hover:bg-black/[0.05] font-medium"
                    }`}
                  >
                    <NavIcon
                      name={groupIcons[group.key]}
                      className={`h-4 w-4 shrink-0 ${isGroupActive ? "text-[#E6C96A]" : "text-[#86868B]"}`}
                    />
                    <span>{group.label}</span>
                  </Link>
                );
              })}
            </nav>

            {canAccessCheckIn && (
              <div className="space-y-1.5 pt-4 border-t border-black/[0.08]">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#86868B] px-2.5">
                  Pinned · Daily
                </p>
                <Link
                  href="/student-service/check-in"
                  onClick={() => {
                    if (typeof window !== "undefined" && window.innerWidth < 768) {
                      setSidebarOpen(false);
                    }
                  }}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-semibold border transition ${
                    ["/student-service/check-in", "/check-in"].includes(pathname)
                      ? "bg-[#2E4777] text-white border-[#2E4777] shadow-xs"
                      : "bg-white/80 text-[#1D1D1F] border-black/[0.08] shadow-2xs hover:bg-white"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <NavIcon
                      name="qr"
                      className={`h-4 w-4 ${
                        ["/student-service/check-in", "/check-in"].includes(pathname)
                          ? "text-white"
                          : "text-[#2E4777]"
                      }`}
                    />
                    <span>Gate Check-In</span>
                  </span>
                  <span
                    className={`text-xs ${
                      ["/student-service/check-in", "/check-in"].includes(pathname)
                        ? "text-white"
                        : "text-[#2E4777]"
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
                        className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-xl border text-xs font-medium transition ${
                          subActive
                            ? "bg-[#2E4777] text-white border-[#2E4777]"
                            : "bg-white/70 border-black/[0.06] hover:bg-white text-[#1D1D1F]"
                        }`}
                      >
                        <NavIcon name={iconName} className={`h-3.5 w-3.5 ${subActive ? "text-white" : "text-[#86868B]"}`} />
                        <span>{sub.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-1.5 pt-3 border-t border-black/[0.08]">
            <Link
              href="/profile"
              onClick={() => {
                if (typeof window !== "undefined" && window.innerWidth < 768) {
                  setSidebarOpen(false);
                }
              }}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition ${
                pathname === "/profile"
                  ? "bg-[#2E4777] text-white font-semibold shadow-xs"
                  : "text-[#1D1D1F]/80 hover:bg-black/[0.05]"
              }`}
            >
              <NavIcon name="profile" className={`h-4 w-4 ${pathname === "/profile" ? "text-white" : "text-[#86868B]"}`} />
              <span>Admin Profile</span>
            </Link>
            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="flex w-full items-center gap-2.5 text-left px-3 py-2 rounded-xl text-xs font-medium text-[#FF3B30] hover:bg-[#FF3B30]/10 transition"
              >
                <NavIcon name="logout" className="h-4 w-4 text-[#FF3B30]" />
                <span>Log out</span>
              </button>
            </form>
          </div>
        </aside>
      )}

      <main className="flex-1 min-w-0 p-4 sm:p-7 pb-24 sm:pb-24 print:p-0 print:pb-0 overflow-x-auto">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="print:hidden flex items-center justify-between gap-3 border-b border-black/[0.08] pb-3.5 text-[#1D1D1F]">
            <div className="flex items-center gap-3 min-w-0">
              {!sidebarOpen && (
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  title="Show sidebar"
                  aria-label="Show sidebar"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-black/[0.08] bg-white text-[#1D1D1F] shadow-2xs hover:bg-white/80 transition"
                >
                  <SidebarToggleIcon />
                </button>
              )}
              {parentAppBack && (
                <Link
                  href={parentAppBack.href}
                  aria-label={`Back to ${parentAppBack.label}`}
                  title={`Back to ${parentAppBack.label}`}
                  className="inline-flex items-center gap-1.5 shrink-0 rounded-xl border border-black/[0.08] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1D1D1F] shadow-2xs hover:bg-black/[0.04] transition"
                >
                  <span>&larr;</span>
                  <span className="hidden sm:inline">{parentAppBack.label}</span>
                </Link>
              )}
              {!hidePageTitle && (
                <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] truncate text-[#1D1D1F]">
                  {title}
                </h1>
              )}
            </div>
            {quickCreateActions.length > 0 && (
              <button
                type="button"
                onClick={() => setQuickCreateOpen(true)}
                title="Quick Create"
                aria-label="Quick Create"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C9A227]/55 bg-gradient-to-br from-[#13295B] to-[#2E4777] text-lg font-bold text-[#E6C96A] shadow-[0_2px_10px_rgba(201,162,39,0.2)] hover:brightness-110 transition"
              >
                +
              </button>
            )}
          </div>
          {children}
        </div>
      </main>

      {quickCreateOpen && (
        <div
          className="print:hidden fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setQuickCreateOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#C9A227]/40 bg-white p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
              <h2 className="text-sm font-bold text-[#13295B]">Quick Create</h2>
              <button
                type="button"
                onClick={() => setQuickCreateOpen(false)}
                aria-label="Close Quick Create"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-black/[0.08] text-xs font-semibold text-[#6E6E73] hover:bg-black/[0.04]"
              >
                &times;
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {quickCreateActions.map((act) =>
                act.href === "/student-service/students" ? (
                  <button
                    key={act.href}
                    type="button"
                    onClick={() => {
                      setQuickCreateOpen(false);
                      setQuickImportStudentsOpen(true);
                    }}
                    className="group flex flex-col items-center justify-center rounded-2xl border border-black/[0.07] bg-white p-3 text-center transition hover:-translate-y-0.5 hover:border-[#C9A227]/65 hover:shadow-[0_4px_14px_rgba(201,162,39,0.16)]"
                  >
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#13295B]/10 via-[#2E4777]/10 to-[#C9A227]/15 text-[#13295B] ring-1 ring-[#C9A227]/30 group-hover:from-[#13295B] group-hover:to-[#2E4777] group-hover:text-[#E6C96A] transition-all">
                      <NavIcon name={act.icon} className="h-4 w-4" />
                    </span>
                    <span className="mt-2 text-[11px] font-semibold leading-tight text-[#1D1D1F] group-hover:text-[#13295B]">
                      {act.label}
                    </span>
                  </button>
                ) : (
                  <Link
                    key={act.href}
                    href={act.href}
                    onClick={() => setQuickCreateOpen(false)}
                    className="group flex flex-col items-center justify-center rounded-2xl border border-black/[0.07] bg-white p-3 text-center transition hover:-translate-y-0.5 hover:border-[#C9A227]/65 hover:shadow-[0_4px_14px_rgba(201,162,39,0.16)]"
                  >
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#13295B]/10 via-[#2E4777]/10 to-[#C9A227]/15 text-[#13295B] ring-1 ring-[#C9A227]/30 group-hover:from-[#13295B] group-hover:to-[#2E4777] group-hover:text-[#E6C96A] transition-all">
                      <NavIcon name={act.icon} className="h-4 w-4" />
                    </span>
                    <span className="mt-2 text-[11px] font-semibold leading-tight text-[#1D1D1F] group-hover:text-[#13295B]">
                      {act.label}
                    </span>
                  </Link>
                ),
              )}
            </div>
          </div>
        </div>
      )}

      {quickImportStudentsOpen && (
        <BulkExcelImportModal
          open={quickImportStudentsOpen}
          mode="students"
          endpoint="/api/academics/import/students"
          title="Import All Students (CSV / Excel)"
          onClose={() => setQuickImportStudentsOpen(false)}
          onImported={() => {
            setQuickImportStudentsOpen(false);
            invalidateClientCache();
            for (const entity of ["students", "classes", "courses", "levels"]) {
              window.dispatchEvent(new CustomEvent("hinthar:sync", { detail: { entity } }));
            }
          }}
        />
      )}
    </div>
  );
}
export default AdminShell;
