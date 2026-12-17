import { cache } from "react";
import { getAccessToken } from "@/lib/auth";
import { BACKEND_API_URL } from "@/lib/backend-fetch";

export interface LiveDashboardReport {
  generatedAt: string;
  role: string;
  campusId: string | null;
  selectedAcademicYear: {
    id: string;
    label: string;
    isCurrent: boolean;
    isClosed: boolean;
  } | null;
  kpis: {
    totalStudents: number;
    frozenStudents: number;
    enrollmentsInYear: number;
    classesInYear: number;
    coursesCount: number;
    teachersCount: number;
    examsInYear: number;
    examMarksInYear: number;
    attendanceRecordsInYear: number;
    attendanceRatePct: number | null;
  };
  finance: {
    invoiceCount: number;
    totalInvoicedMmk: number;
    totalCollectedMmk: number;
    totalOutstandingMmk: number;
  } | null;
  staffAccounts: {
    totalActive: number;
    byRole: Record<string, number>;
  } | null;
}

export interface LiveStaffAccountItem {
  id: number;
  email: string;
  role: string;
  isActive: boolean;
  isInvited?: boolean;
}

export const getLiveDashboardReport = cache(async (): Promise<LiveDashboardReport | null> => {
  const token = await getAccessToken();
  if (!token) return null;
  try {
    const res = await fetch(`${BACKEND_API_URL}/reports/dashboard`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as LiveDashboardReport;
  } catch {
    return null;
  }
});

export const getLiveStaffList = cache(async (): Promise<LiveStaffAccountItem[]> => {
  const token = await getAccessToken();
  if (!token) return [];
  try {
    const res = await fetch(`${BACKEND_API_URL}/auth/staff`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return [];
    const data = (await res.json().catch(() => null)) as { staff?: LiveStaffAccountItem[] } | null;
    return Array.isArray(data?.staff) ? data.staff : [];
  } catch {
    return [];
  }
});
