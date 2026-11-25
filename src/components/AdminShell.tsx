"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const CHECKIN_URL = process.env.NEXT_PUBLIC_CHECKIN_APP_URL || "http://localhost:3001";
const THEME_STORAGE_KEY = "hinthar:dark-mode";

const CORE_MODULES = [
  { href: "/", label: "Admin Hub" },
  { href: "/academic-setup", label: "Academic Setup" },
  { href: "/schedule", label: "Schedules" },
  { href: "/parents", label: "Parents" },
  { href: "/teachers", label: "Teachers" },
  { href: "/teacher-attendance", label: "Teacher Attendance" },
];

export function AdminShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  
const pathname = usePathname();
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    
try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      const initialDark = saved === "true";
      setDarkMode(initialDark);
      document.documentElement.classList.toggle("dark", initialDark);
    }
catch {
      // Ignore storage errors
    }
  }, []);

  const toggleDarkMode = () => {
    
const next = !darkMode;
    setDarkMode(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, String(next));
    }
catch {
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
      <aside className="w-64 shrink-0 bg-zinc-950 text-white p-4 flex flex-col justify-between border-r border-zinc-800/80">
        <div className="space-y-6">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-400">
              Hinthar Core
            </p>
            <h2 className="text-base font-bold mt-0.5 text-white">Student Service Admin</h2>
          </div>

          <nav className="space-y-1">
            <p className="text-[10px] font-mono uppercase text-zinc-400 px-2 mb-1">
              Core Management
            </p>
            {CORE_MODULES.map((item) => {
              
const isActive =
                pathname === item.href ||
                (item.href === "/academic-setup" &&
                  ["/levels", "/courses", "/majors", "/students", "/classes"].includes(pathname));
              return (
                <Link
                  key={item.href}
                  href={item.href}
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
                href={`${CHECKIN_URL}/terminal`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-center px-2 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-xs text-white"
              >
                Scanner
              </a>
              <a
                href={`${CHECKIN_URL}/pending`}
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

      <main className="flex-1 p-6 overflow-x-auto">
        <div className="max-w-7xl mx-auto space-y-6">
          <div
            className={`flex items-center justify-between gap-4 border-b pb-3 ${
              darkMode ? "border-zinc-800 text-white" : "border-zinc-200 text-zinc-900"
            }`}
          >
            <h1 className={`text-2xl font-bold tracking-tight ${darkMode ? "text-white" : "text-zinc-900"}`}>
              {title}
            </h1>
            <button
              type="button"
              onClick={toggleDarkMode}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition ${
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
