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
      <div className="mx-auto max-w-5xl space-y-6 text-[var(--hinthar-text)]">
        <div className="hinthar-card p-6">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--hinthar-gold-hover)]">
            School Overview
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--hinthar-navy)]">
            Hinthar Education Workspace
          </h1>
          <p className="mt-1 text-sm text-[var(--hinthar-muted)]">
            Select your domain app below to manage daily operations.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/student-service"
            className="hinthar-card group flex flex-col justify-between p-5 transition hover:bg-[var(--hinthar-navy-light)]/50"
          >
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--hinthar-muted)]">
                Domain App
              </p>
              <h2 className="mt-2 text-base font-bold text-[var(--hinthar-navy)]">
                Student Service App
              </h2>
            </div>
            <p className="mt-4 text-xs font-bold text-[var(--hinthar-navy)] group-hover:underline">
              Open app &rarr;
            </p>
          </Link>

          <Link
            href="/academic"
            className="hinthar-card group flex flex-col justify-between p-5 transition hover:bg-[var(--hinthar-navy-light)]/50"
          >
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--hinthar-muted)]">
                Domain App
              </p>
              <h2 className="mt-2 text-base font-bold text-[var(--hinthar-navy)]">
                Academic App
              </h2>
            </div>
            <p className="mt-4 text-xs font-bold text-[var(--hinthar-navy)] group-hover:underline">
              Open app &rarr;
            </p>
          </Link>

          <Link
            href="/finance"
            className="hinthar-card group flex flex-col justify-between p-5 transition hover:bg-[var(--hinthar-navy-light)]/50"
          >
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--hinthar-muted)]">
                Domain App
              </p>
              <h2 className="mt-2 text-base font-bold text-[var(--hinthar-navy)]">
                Finance App
              </h2>
            </div>
            <p className="mt-4 text-xs font-bold text-[var(--hinthar-navy)] group-hover:underline">
              Open app &rarr;
            </p>
          </Link>
        </div>
      </div>
    </AdminShell>
  );
}
