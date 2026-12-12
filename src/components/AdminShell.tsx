"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useScheduleStore } from "@/components/ScheduleStoreProvider";
import { useAttendanceStore } from "@/components/AttendanceStoreProvider";
import { useBrowserSyncStore } from "@/components/BrowserSyncStoreProvider";
import { useAuth } from "@/components/AuthProvider";

const CORE_MODULES = [
  { href: "/", label: "Admin Hub", icon: "hub" },
  { href: "/academic-setup", label: "Directory", icon: "directory" },
  { href: "/schedule", label: "Schedules", icon: "schedule" },
  { href: "/teachers", label: "Teachers", icon: "teachers" },
  { href: "/attendance", label: "Student Attendance", icon: "attendance" },
  { href: "/teacher-attendance", label: "Teacher Attendance", icon: "teacher-attendance" },
  { href: "/guide-attendance", label: "Guide Attendance", icon: "teacher-attendance" },
  { href: "/finance", label: "Finance", icon: "payroll" },
  { href: "/grading", label: "Exams & Grades", icon: "attendance" },
  { href: "/academic-year", label: "Academic Calendar", icon: "calendar" },
] as const;

// Payroll is a sub-app of Finance (Finance > Payroll / Payment).
const FINANCE_SUBMODULES = [{ href: "/payroll", label: "Payroll" }] as const;
const FINANCE_ROLES = ["ADMIN", "FINANCE_ADMIN"];

type NavIconName =
  | (typeof CORE_MODULES)[number]["icon"]
  | "qr"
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
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { flushToBackend: flushSchedule } = useScheduleStore();
  const { flushAttendance } = useAttendanceStore();
  const { flushQueue } = useBrowserSyncStore();
  const { user } = useAuth();
  const role = (user?.role || "ADMIN").toUpperCase();

  const visibleModules = CORE_MODULES.filter((item) => {
    if (role === "ADMIN") return true;
    if (role === "STUDENT_SERVICE_ADMIN") {
      return ["/", "/academic-setup", "/attendance"].includes(item.href);
    }
    if (role === "ACADEMIC_ADMIN") {
      return ["/", "/academic-setup", "/schedule", "/teachers", "/teacher-attendance", "/guide-attendance", "/grading", "/academic-year"].includes(item.href);
    }
    if (role === "FINANCE_ADMIN") {
      return ["/", "/academic-setup", "/finance"].includes(item.href);
    }
    return item.href === "/";
  });

  const canAccessCheckIn = role === "ADMIN" || role === "STUDENT_SERVICE_ADMIN";
  const [sidebarOpen, setSidebarOpen] = useState(true);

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
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#007AFF] to-[#5856D6] text-white shadow-xs">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                    <path d="M6 12v5c3 3 9 3 12 0v-5" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#86868B]">
                    Hinthar Education
                  </p>
                  <h2 className="text-[14px] font-semibold tracking-tight text-[#1D1D1F] truncate">
                    Education SMS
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

            <nav className="space-y-1">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#86868B] px-2.5 mb-1.5">
                Core Management
              </p>
              {visibleModules.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href === "/academic-setup" &&
                    ["/levels", "/courses", "/majors", "/students", "/classes"].includes(
                      pathname
                    ));
                const moduleLink = (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={async (e) => {
                      if (typeof window !== "undefined" && window.innerWidth < 768) {
                        setSidebarOpen(false);
                      }
                      if (item.href !== pathname) {
                        e.preventDefault();
                        await Promise.all([
                          flushSchedule(),
                          flushAttendance("all"),
                          flushQueue(),
                        ]);
                        router.push(item.href);
                      }
                    }}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13.5px] transition ${
                      isActive
                        ? "bg-[#007AFF] text-white font-semibold shadow-xs"
                        : "text-[#1D1D1F]/85 hover:bg-black/[0.05] font-medium"
                    }`}
                  >
                    <NavIcon name={item.icon} className={`h-4 w-4 shrink-0 ${isActive ? "text-white" : "text-[#86868B]"}`} />
                    <span>{item.label}</span>
                  </Link>
                );

                if (item.href !== "/finance" || !FINANCE_ROLES.includes(role)) {
                  return moduleLink;
                }

                return (
                  <div key={item.href} className="space-y-1">
                    {moduleLink}
                    {FINANCE_SUBMODULES.map((sub) => {
                      const subActive = pathname === sub.href;
                      return (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          onClick={async (e) => {
                            if (typeof window !== "undefined" && window.innerWidth < 768) {
                              setSidebarOpen(false);
                            }
                            if (sub.href !== pathname) {
                              e.preventDefault();
                              await Promise.all([
                                flushSchedule(),
                                flushAttendance("all"),
                                flushQueue(),
                              ]);
                              router.push(sub.href);
                            }
                          }}
                          className={`flex items-center gap-2.5 pl-9 pr-3 py-1.5 rounded-xl text-[13px] transition ${
                            subActive
                              ? "bg-[#007AFF]/15 text-[#007AFF] font-semibold"
                              : "text-[#1D1D1F]/70 hover:bg-black/[0.05] font-medium"
                          }`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
                          <span>{sub.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                );
              })}
            </nav>

            {canAccessCheckIn && (
            <div className="space-y-2 pt-4 border-t border-black/[0.08]">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#86868B] px-2.5">
                Gate Check-In
              </p>
              <Link
                href="/check-in"
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-semibold border transition ${
                  pathname === "/check-in"
                    ? "bg-[#007AFF] text-white border-[#007AFF] shadow-xs"
                    : "bg-white/80 text-[#1D1D1F] border-black/[0.08] shadow-2xs hover:bg-white"
                }`}
              >
                <span className="flex items-center gap-2">
                  <NavIcon name="qr" className={`h-4 w-4 ${pathname === "/check-in" ? "text-white" : "text-[#007AFF]"}`} />
                  <span>Check-In System</span>
                </span>
                <span className={`text-xs ${pathname === "/check-in" ? "text-white" : "text-[#007AFF]"}`}>&rarr;</span>
              </Link>
              <div className="grid grid-cols-2 gap-1.5">
                <Link
                  href="/terminal"
                  className="inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-xl bg-white/70 border border-black/[0.06] hover:bg-white text-xs font-medium text-[#1D1D1F] transition"
                >
                  <NavIcon name="scan" className="h-3.5 w-3.5 text-[#86868B]" />
                  <span>Scanner</span>
                </Link>
                <Link
                  href="/pending"
                  className="inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-xl bg-white/70 border border-black/[0.06] hover:bg-white text-xs font-medium text-[#1D1D1F] transition"
                >
                  <NavIcon name="pending" className="h-3.5 w-3.5 text-[#86868B]" />
                  <span>Pending</span>
                </Link>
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
                  ? "bg-[#007AFF] text-white font-semibold shadow-xs"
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
              <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] truncate text-[#1D1D1F]">
                {title}
              </h1>
            </div>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
export default AdminShell;
