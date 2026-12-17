"use client";

import React from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { useAuth } from "@/components/AuthProvider";
import {
  getGroupedVisibleModulesForRole,
  type AppGroupKey,
} from "@/constant/routing/role-menu-registry";

export function MiniAppLauncher({
  appKey,
  title,
  accentClass = "from-[#1B2B4B] to-[#2E4777]",
}: {
  appKey: Exclude<AppGroupKey, "overview" | "governance">;
  title: string;
  accentClass?: string;
}) {
  const { user } = useAuth();
  const role = (user?.role || "").toUpperCase();
  const group = getGroupedVisibleModulesForRole(role).find((g) => g.key === appKey);
  const items = group?.items ?? [];

  return (
    <AdminShell title={title}>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className={`rounded-2xl bg-gradient-to-r ${accentClass} p-6 text-white shadow-sm`}>
          <p className="text-xs font-semibold uppercase tracking-wider text-white/75">
            Hinthar Mini-App
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">{title}</h1>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
            No modules available for your role in this mini-app.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#2E4777]/50 hover:shadow-md"
              >
                <div>
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 text-xs font-bold uppercase text-[#13295B] group-hover:bg-[#2E4777] group-hover:text-white transition-colors">
                    {item.label.slice(0, 2)}
                  </span>
                  <h2 className="mt-3 text-base font-semibold text-zinc-900 group-hover:text-[#2E4777]">
                    {item.label}
                  </h2>
                </div>
                <p className="mt-4 text-xs font-medium text-zinc-400 group-hover:text-[#2E4777]">
                  Open module →
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
