import React from "react";
import { requireAdminSession } from "@/core/auth/session";
import { getCampusContext } from "@/core/tenancy/campus-context";
import { CampusProvider } from "@/core/tenancy/CampusProvider";
import { AdminShell } from "@/components/AdminShell";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireAdminSession();
  const campusContext = await getCampusContext(session);

  return (
    <CampusProvider value={campusContext}>
      <AdminShell title="Founder & Governance">{children}</AdminShell>
    </CampusProvider>
  );
}
