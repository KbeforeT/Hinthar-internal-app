"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const CHECKIN_URL = process.env.NEXT_PUBLIC_CHECKIN_APP_URL || "http://localhost:3001";
const THEME_STORAGE_KEY = "hinthar:dark-mode";

const CORE_MODULES = [
  { href: "/", label: "Admin Hub" },
  { href: "/academic-setup", label: "Directory" },
  { href: "/schedule", label: "Schedules" },
  { href: "/teachers", label: "Teachers" },
  { href: "/teacher-attendance", label: "Teacher Attendance" },
];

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
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      const initialDark = saved === "true";
      setDarkMode(initialDark);
      document.documentElement.classList.toggle("dark", initialDark);
    } catch {
      // Ignore storage errors
    }
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  }, []);

  const toggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, String(next));
    } catch {
      // Ignore storage errors
    }
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", next);
    }
    if (typeof window !== "undefined") {
      queueMicrotask(() => {
        window.dispatchEvent(
          new CustomEvent("hinthar:theme-changed", { detail: { darkMode: next } })
        );
      });
    }
  };

  return (
    <div
      className={`min-h-screen flex transition-colors duration-200 ${
        darkMode ? "bg-black text-white" : "bg-zinc-50 text-zinc-900"
      }`}
    >
      {sidebarOpen && (
        <aside className="fixed inset-y-0 left-0 z-40 w-64 shrink-0 bg-zinc-950 text-white p-4 flex flex-col justify-between border-r border-zinc-800/80 overflow-y-auto md:sticky md:top-0 md:h-screen">
          <div className="space-y-6">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-400">
                  Hinthar Core
                </p>
                <h2 className="text-base font-bold mt-0.5 text-white">
                  Student Service Admin
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                title="Hide sidebar"
                aria-label="Hide sidebar"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 hover:text-white transition"
              >
                <SidebarToggleIcon />
              </button>
            </div>

            <nav className="space-y-1">
              <p className="text-[10px] font-mono uppercase text-zinc-400 px-2 mb-1">
                Core Management
              </p>
              {CORE_MODULES.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href === "/academic-setup" &&
                    ["/levels", "/courses", "/majors", "/students", "/classes"].includes(
                      pathname
                    ));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => {
                      if (typeof window !== "undefined" && window.innerWidth < 768) {
                        setSidebarOpen(false);
                      }
                    }}
                    className={`block px-3 py-2 rounded-md text-sm transition ${
                      isActive
                        ? "bg-white text-zinc-950 font-semibold"
                        : "text-white hover:bg-zinc-800"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="space-y-2 pt-4 border-t border-zinc-800">
              <p className="text-[10px] font-mono uppercase text-zinc-400 px-2">
                Connected Mini-Apps
              </p>
              <a
                href={CHECKIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center justify-between px-3 py-2.5 rounded-md text-sm font-medium transition ${
                  darkMode
                    ? "bg-purple-600 text-white hover:bg-purple-500"
                    : "bg-black text-white border border-zinc-700 hover:bg-zinc-900"
                }`}
              >
                <span>Check-In System</span>
                <span className="text-xs text-white">&rarr;</span>
              </a>
              <div className="grid grid-cols-2 gap-1.5">
                <a
                  href={`${CHECKIN_URL}/terminal`} target="_blank" rel="noopener noreferrer" className="text-center px-2 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-xs text-white" > Scanner </a> <a href={`${CHECKIN_URL}/pending`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-center px-2 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-xs text-white"
                >
                  Pending
                </a>
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-zinc-800">
            <button
              type="button"
              onClick={toggleDarkMode}
              className="w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium bg-zinc-900 border border-zinc-700/80 text-white hover:bg-zinc-800 transition"
            >
              <span>{darkMode ? "Dark Mode: ON" : "Dark Mode: OFF"}</span>
              <span
                className={`font-mono text-[10px] uppercase ${
                  darkMode ? "text-purple-300" : "text-zinc-300"
                }`}
              >
                {darkMode ? "DARK" : "LIGHT"}
              </span>
            </button>
            <Link
              href="/profile"
              onClick={() => {
                if (typeof window !== "undefined" && window.innerWidth < 768) {
                  setSidebarOpen(false);
                }
              }}
              className={`block px-3 py-2 rounded-md text-xs font-medium transition ${
                pathname === "/profile"
                  ? "bg-white text-zinc-950 font-semibold"
                  : "text-zinc-200 hover:bg-zinc-800 hover:text-white"
              }`}
            >
              Admin Profile
            </Link>
            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="w-full text-left px-3 py-2 rounded-md text-xs text-zinc-300 hover:bg-zinc-800 hover:text-white"
              >
                Log out
              </button>
            </form>
          </div>
        </aside>
      )}

      <main className="flex-1 min-w-0 p-4 sm:p-6 pb-24 sm:pb-24 overflow-x-auto">
        <div className="max-w-7xl mx-auto space-y-6">
          <div
            className={`flex items-center justify-between gap-3 border-b pb-3 ${
              darkMode ? "border-zinc-800 text-white" : "border-zinc-200 text-zinc-900"
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              {!sidebarOpen && (
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  title="Show sidebar"
                  aria-label="Show sidebar"
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border transition ${
                    darkMode
                      ? "border-zinc-700 bg-zinc-900 text-white hover:bg-zinc-800"
                      : "border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100"
                  }`}
                >
                  <SidebarToggleIcon />
                </button>
              )}
              <h1
                className={`text-xl sm:text-2xl font-bold tracking-tight truncate ${
                  darkMode ? "text-white" : "text-zinc-900"
                }`}
              >
                {title}
              </h1>
            </div>
            <button
              type="button"
              onClick={toggleDarkMode}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold border transition ${
                darkMode
                  ? "border-purple-400/50 bg-purple-950/60 text-white hover:bg-purple-900/70 shadow-[0_0_12px_rgba(168,85,247,0.35)]"
                  : "border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100"
              }`}
            >
              {darkMode ? "Light Mode" : "Dark Mode"}
            </button>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
export default AdminShell;
