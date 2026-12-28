"use client";

import React from "react";
import { AdminShell } from "@/components/AdminShell";
import { TeacherCohortWorkspace } from "@/components/TeacherCohortWorkspace";

export default function TeacherAttendancePage() {
  return (
    <AdminShell title="Teacher Attendance">
      <TeacherCohortWorkspace hidePayrollButton />
    </AdminShell>
  );
}
