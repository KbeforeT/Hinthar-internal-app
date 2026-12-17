"use client";

import React from "react";
import { AdminShell } from "@/components/AdminShell";
import { TeachingHoursReportWorkspace } from "@/features/teaching-hours/TeachingHoursReportWorkspace";

export default function TeachingHoursPage() {
  return (
    <AdminShell title="Teaching Hours">
      <TeachingHoursReportWorkspace />
    </AdminShell>
  );
}
