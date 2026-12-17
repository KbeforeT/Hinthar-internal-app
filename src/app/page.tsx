import React from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { getAdminSession } from "@/core/auth/session";
import { can } from "@/core/auth/permissions";
import { DashboardAggregatorView } from "@/components/admin/DashboardAggregatorView";

export default async function SchoolOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ term?: string; q?: string }>;
}) {
  const [session, canViewDashboard, params] = await Promise.all([
    getAdminSession(),
    can("dashboard.view"),
    searchParams,
  ]);

  if (session && canViewDashboard) {
    return (
      <AdminShell title="School Overview">
        <DashboardAggregatorView
          session={session}
          term={params.term ?? "2026-T2"}
          query={params.q}
        />
      </AdminShell>
    );
  }

  return (
    <AdminShell title="School Overview">
      <div className="mx-auto max-w-5xl space-y-6 text-zinc-900">
        <div className="rounded-2xl border border-black/[0.06] bg-white p-6 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2E4777]">
            School Overview
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1D1D1F]">
            Hinthar Education Workspace
          </h1>
          <p className="mt-1 text-sm text-[#6E6E73]">
            Select your domain app below to manage daily operations.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/student-service"
            className="group flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#2E4777]/50 hover:shadow-md"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
                Domain App
              </p>
              <h2 className="mt-2 text-base font-semibold text-zinc-900 group-hover:text-[#2E4777]">
                Student Service App
              </h2>
            </div>
            <p className="mt-4 text-xs font-medium text-zinc-400 group-hover:text-[#2E4777]">
              Open app &rarr;
            </p>
          </Link>

          <Link
            href="/academic"
            className="group flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#2E4777]/50 hover:shadow-md"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
                Domain App
              </p>
              <h2 className="mt-2 text-base font-semibold text-zinc-900 group-hover:text-[#2E4777]">
                Academic App
              </h2>
            </div>
            <p className="mt-4 text-xs font-medium text-zinc-400 group-hover:text-[#2E4777]">
              Open app &rarr;
            </p>
          </Link>

          <Link
            href="/finance"
            className="group flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#2E4777]/50 hover:shadow-md"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
                Domain App
              </p>
              <h2 className="mt-2 text-base font-semibold text-zinc-900 group-hover:text-[#2E4777]">
                Finance App
              </h2>
            </div>
            <p className="mt-4 text-xs font-medium text-zinc-400 group-hover:text-[#2E4777]">
              Open app &rarr;
            </p>
          </Link>
        </div>
      </div>
    </AdminShell>
  );
}
