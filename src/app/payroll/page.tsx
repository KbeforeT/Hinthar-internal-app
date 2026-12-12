"use client";

import React from "react";
import { AdminShell } from "@/components/AdminShell";
import { TeacherCohortWorkspace } from "@/components/TeacherCohortWorkspace";

export default function PayrollPage() {
  return (
    <AdminShell title="Payroll">
      <TeacherCohortWorkspace initialScreen="payroll" hideBackFromPayroll />
    </AdminShell>
  );
}
