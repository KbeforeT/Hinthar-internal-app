import {
  ASSIGNABLE_STAFF_ROLES,
  type AssignableStaffRole,
  type StaffRole,
} from "../constants/roles";

export function isSuperAdmin(role?: string | null): boolean {
  return (role || "").trim().toUpperCase() === "SUPER_ADMIN";
}

/**
 * Mirrors RolesGuard: SUPER_ADMIN satisfies routes permitting ADMIN,
 * while routes restricted solely to SUPER_ADMIN reject ADMIN.
 */
export function satisfiesRequiredRoles(
  actorRole: string | null | undefined,
  requiredRoles: readonly StaffRole[]
): boolean {
  if (!actorRole || requiredRoles.length === 0) return false;
  const normalized = actorRole.trim().toUpperCase() as StaffRole;
  if (requiredRoles.includes(normalized)) return true;
  if (normalized === "SUPER_ADMIN" && requiredRoles.includes("ADMIN")) return true;
  return false;
}

/**
 * Place 1 (/auth/staff): Only SUPER_ADMIN can create operational/admin accounts,
 * and SUPER_ADMIN itself can NEVER be created via the staff endpoint.
 */
export function canCreateViaStaffEndpoint(
  actorRole: string | null | undefined,
  targetRole: string | null | undefined
): boolean {
  if (!isSuperAdmin(actorRole) || !targetRole) return false;
  const cleanTarget = targetRole.trim().toUpperCase();
  if (cleanTarget === "SUPER_ADMIN") return false;
  return (ASSIGNABLE_STAFF_ROLES as readonly string[]).includes(cleanTarget as AssignableStaffRole);
}
