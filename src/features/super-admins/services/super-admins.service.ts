import { apiFetch } from "@/core/transport/api-client";

export interface SuperAdminRow {
  id: number;
  email: string;
  name: string | null;
  role: "SUPER_ADMIN";
  isActive: boolean;
  createdAt: string;
}

export async function fetchSuperAdmins(): Promise<SuperAdminRow[]> {
  const res = await apiFetch("/api/super-admins", { cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || "Failed to load Super Admin accounts.");
  }
  return Array.isArray(data.superAdmins) ? data.superAdmins : [];
}

export async function createSuperAdminAccount(input: {
  name: string;
  email: string;
  password: string;
  currentPassword: string;
}): Promise<SuperAdminRow> {
  const res = await apiFetch("/api/super-admins", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data.message) ? data.message.join(", ") : data.message;
    throw new Error(msg || data.error || "Could not create Super Admin account.");
  }
  return data.superAdmin;
}

export async function toggleSuperAdminStatus(
  id: number,
  isActive: boolean
): Promise<void> {
  const res = await apiFetch(`/api/super-admins/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ isActive }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || "Could not update Super Admin status.");
  }
}
