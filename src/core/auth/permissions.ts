import { cache } from "react";
import { db } from "@/core/db";
import { getAdminSession, type AdminSession } from "@/core/auth/session";

export type Permission =
  | "dashboard.view"
  | "students.read"
  | "students.write"
  | "academic.read"
  | "academic.write"
  | "attendance.read"
  | "attendance.write"
  | "finance.read"
  | "finance.write"
  | "staff.invite"
  | "staff.manage"
  | "roles.manage"
  | "audit.read";

export interface ScopedMembership {
  campusId: string | null;
  permissions: readonly string[];
}

export class AuthorizationError extends Error {
  readonly statusCode: number;

  constructor(message = "Forbidden", statusCode = 403) {
    super(message);
    this.name = "AuthorizationError";
    this.statusCode = statusCode;
  }
}

/**
 * Pure permission evaluator:
 * - `campusId === null` on a membership grants org-wide access across all campuses.
 * - When checking for a specific campus (`targetCampusId !== null`), either an org-wide
 *   membership or a matching campus-scoped membership satisfies the check.
 * - When checking org-wide (`targetCampusId === null`), only an org-wide membership satisfies it.
 */
export function evaluatePermissions(
  memberships: readonly ScopedMembership[],
  permission: Permission,
  targetCampusId: string | null,
): boolean {
  return memberships.some((m) => {
    const campusMatches =
      m.campusId === null || (targetCampusId !== null && m.campusId === targetCampusId);
    return campusMatches && m.permissions.includes(permission);
  });
}

export const getUserMemberships = cache(async (userId: string): Promise<ScopedMembership[]> => {
  const rows = await db.membership.findMany({
    where: { userId },
    select: {
      campusId: true,
      role: {
        select: {
          permissions: {
            select: { permission: true },
          },
        },
      },
    },
  });

  return rows.map((row) => ({
    campusId: row.campusId,
    permissions: row.role.permissions.map((p) => p.permission),
  }));
});

export async function can(
  permission: Permission,
  campusId?: string | null,
): Promise<boolean> {
  const session = await getAdminSession();
  if (!session) return false;

  const targetCampusId = campusId === undefined ? session.activeCampusId : campusId;
  const memberships = await getUserMemberships(session.userId);
  return evaluatePermissions(memberships, permission, targetCampusId);
}

export async function requirePermission(
  permission: Permission,
  campusId?: string | null,
): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    throw new AuthorizationError("Authentication required", 401);
  }

  const targetCampusId = campusId === undefined ? session.activeCampusId : campusId;
  const memberships = await getUserMemberships(session.userId);
  if (!evaluatePermissions(memberships, permission, targetCampusId)) {
    throw new AuthorizationError(`Missing permission: ${permission}`, 403);
  }

  return session;
}
