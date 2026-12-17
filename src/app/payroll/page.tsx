"use client";

import React from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { TeacherCohortWorkspace } from "@/components/TeacherCohortWorkspace";
import { PayrollCutoffPanel } from "@/features/reports/PayrollCutoffPanel";

export default function PayrollPage() {
  return (
    <AdminShell title="Payroll">
      <div className="mb-4 flex justify-end">
        <Link
          href="/teaching-hours"
          className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-[#2E4777] hover:bg-zinc-50"
        >
          View teaching hours &rarr;
        </Link>
      </div>
      <PayrollCutoffPanel />
      <TeacherCohortWorkspace initialScreen="payroll" hideBackFromPayroll />
    </AdminShell>
  );
}
