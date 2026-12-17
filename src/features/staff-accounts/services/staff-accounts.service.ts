import { apiFetch } from "@/core/transport/api-client";

export type AssignableStaffRole =
  | "ADMIN"
  | "STUDENT_SERVICE_ADMIN"
  | "ACADEMIC_ADMIN"
  | "FINANCE_ADMIN"
  | "RECEPTION"
  | "GATE_KIOSK"
  | "TEACHER"
  | "STAFF";

export interface StaffAccountRow {
  id: number;
  email: string;
  name: string | null;
  role: AssignableStaffRole;
  campusId: string | null;
  isActive: boolean;
  isInvited?: boolean;
  createdAt: string;
}

export const ASSIGNABLE_STAFF_ROLES: { value: AssignableStaffRole; label: string }[] = [
  { value: "STUDENT_SERVICE_ADMIN", label: "Student Service Admin" },
  { value: "ACADEMIC_ADMIN", label: "Academic Admin" },
  { value: "FINANCE_ADMIN", label: "Finance Admin" },
  { value: "RECEPTION", label: "Reception Desk" },
  { value: "GATE_KIOSK", label: "Gate QR Kiosk" },
];

export async function fetchStaffAccounts(): Promise<StaffAccountRow[]> {
  const res = await apiFetch("/api/staff", { cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || "Failed to load staff accounts.");
  }
  return Array.isArray(data.staff) ? data.staff : [];
}

export async function createStaffAccount(input: {
  name: string;
  email: string;
  password: string;
  role: AssignableStaffRole;
}): Promise<StaffAccountRow> {
  const res = await apiFetch("/api/staff", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data.message) ? data.message.join(", ") : data.message;
    throw new Error(msg || data.error || "Could not create staff account.");
  }
  return data.staff;
}

export async function inviteStaffAccount(input: {
  name: string;
  email: string;
  role: AssignableStaffRole;
}): Promise<{ staff: StaffAccountRow; invitePath: string; emailSent?: boolean }> {
  const res = await apiFetch("/api/staff/invite", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data.message) ? data.message.join(", ") : data.message;
    throw new Error(msg || data.error || "Could not send staff invitation.");
  }
  return { staff: data.staff, invitePath: data.invitePath, emailSent: data.emailSent };
}

export async function resendStaffInvite(
  id: number,
): Promise<{ invitePath: string; emailSent?: boolean }> {
  const res = await apiFetch(`/api/staff/${id}/resend-invite`, {
    method: "POST",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || "Could not resend invitation.");
  }
  return { invitePath: data.invitePath, emailSent: data.emailSent };
}

export async function toggleStaffAccountStatus(
  id: number,
  isActive: boolean
): Promise<void> {
  const res = await apiFetch(`/api/staff/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ isActive }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || "Could not update account status.");
  }
}

export async function resetStaffAccountPassword(
  id: number,
  newPassword: string
): Promise<void> {
  const res = await apiFetch(`/api/staff/${id}/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ newPassword }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data.message) ? data.message.join(", ") : data.message;
    throw new Error(msg || data.error || "Could not reset password.");
  }
}
