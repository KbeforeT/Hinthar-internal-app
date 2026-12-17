import { db } from "@/core/db";
import { requirePermission } from "@/core/auth/permissions";

export interface StaffListItem {
  id: string;
  name: string;
  email: string;
  status: string;
  createdAt: Date;
  memberships: Array<{
    id: string;
    roleId: string;
    roleName: string;
    isFounder: boolean;
    campusId: string | null;
    campusName: string | null;
  }>;
  pendingInviteExpiresAt: Date | null;
}

export async function listStaff(searchQuery?: string): Promise<StaffListItem[]> {
  const session = await requirePermission("staff.manage");

  const q = searchQuery?.trim();
  const users = await db.user.findMany({
    where: {
      organizationId: session.organizationId,
      status: { not: "REMOVED" },
      ...(session.activeCampusId
        ? {
            memberships: {
              some: {
                OR: [{ campusId: null }, { campusId: session.activeCampusId }],
              },
            },
          }
        : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      status: true,
      createdAt: true,
      memberships: {
        select: {
          id: true,
          roleId: true,
          campusId: true,
          role: { select: { name: true, isFounder: true } },
          campus: { select: { name: true } },
        },
      },
      invitations: {
        where: { acceptedAt: null },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { expiresAt: true },
      },
    },
  });

  return users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    status: u.status,
    createdAt: u.createdAt,
    memberships: u.memberships.map((m) => ({
      id: m.id,
      roleId: m.roleId,
      roleName: m.role.name,
      isFounder: m.role.isFounder,
      campusId: m.campusId,
      campusName: m.campus?.name ?? null,
    })),
    pendingInviteExpiresAt: u.invitations[0]?.expiresAt ?? null,
  }));
}

export interface RoleListItem {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  isFounder: boolean;
  permissions: string[];
  memberCount: number;
}

export async function listRoles(): Promise<RoleListItem[]> {
  const session = await requirePermission("roles.manage");

  const roles = await db.role.findMany({
    where: { organizationId: session.organizationId },
    orderBy: [{ isFounder: "desc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      description: true,
      isSystem: true,
      isFounder: true,
      permissions: { select: { permission: true }, orderBy: { permission: "asc" } },
      _count: { select: { memberships: true } },
    },
  });

  return roles.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    isSystem: r.isSystem,
    isFounder: r.isFounder,
    permissions: r.permissions.map((p) => p.permission),
    memberCount: r._count.memberships,
  }));
}

export interface AuditLogItem {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  campusName: string | null;
  actorName: string | null;
  actorEmail: string | null;
  ip: string | null;
  metadata: unknown;
  createdAt: Date;
}

export async function listAuditLogs(searchQuery?: string): Promise<AuditLogItem[]> {
  const session = await requirePermission("audit.read");
  const q = searchQuery?.trim();

  const logs = await db.auditLog.findMany({
    where: {
      organizationId: session.organizationId,
      ...(session.activeCampusId ? { campusId: session.activeCampusId } : {}),
      ...(q
        ? {
            OR: [
              { action: { contains: q, mode: "insensitive" } },
              { targetType: { contains: q, mode: "insensitive" } },
              { actor: { email: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      action: true,
      targetType: true,
      targetId: true,
      ip: true,
      metadata: true,
      createdAt: true,
      campus: { select: { name: true } },
      actor: { select: { name: true, email: true } },
    },
  });

  return logs.map((l) => ({
    id: l.id,
    action: l.action,
    targetType: l.targetType,
    targetId: l.targetId,
    campusName: l.campus?.name ?? null,
    actorName: l.actor?.name ?? null,
    actorEmail: l.actor?.email ?? null,
    ip: l.ip,
    metadata: l.metadata,
    createdAt: l.createdAt,
  }));
}
