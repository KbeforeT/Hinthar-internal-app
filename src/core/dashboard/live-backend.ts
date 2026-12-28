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

export interface LiveActivityItem {
  id: string;
  action: string;
  entity: string;
  actorEmail: string | null;
  createdAt: string;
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

export const getLiveArrivedTodayCount = cache(async (): Promise<number> => {
  const token = await getAccessToken();
  if (!token) return 0;
  try {
    const res = await fetch(`${BACKEND_API_URL}/attendance/roll`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return 0;
    const data = (await res.json().catch(() => null)) as
      | { checkIns?: unknown[]; rows?: unknown[]; students?: unknown[] }
      | unknown[]
      | null;
    if (Array.isArray(data)) return data.length;
    if (Array.isArray(data?.checkIns)) return data.checkIns.length;
    if (Array.isArray(data?.rows)) {
      return data.rows.filter((r) => Boolean((r as Record<string, unknown>)?.checkedIn)).length;
    }
    return 0;
  } catch {
    return 0;
  }
});

export const getLiveRecentActivity = cache(async (): Promise<LiveActivityItem[]> => {
  const token = await getAccessToken();
  if (!token) return [];
  try {
    const res = await fetch(`${BACKEND_API_URL}/users/action-logs`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (!res.ok) return [];
    const data = await res.json().catch(() => []);
    if (!Array.isArray(data)) return [];
    return data.slice(0, 8).map((row: Record<string, unknown>) => {
      const user = (row.user || {}) as Record<string, unknown>;
      return {
        id: String(row.id ?? ""),
        action: String(row.action ?? ""),
        entity: String(row.targetEntity ?? row.entity ?? ""),
        actorEmail: typeof user.email === "string" ? user.email : null,
        createdAt: String(row.createdAt ?? ""),
      };
    });
  } catch {
    return [];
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
