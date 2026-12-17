"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/core/db";
import { requirePermission, type Permission } from "@/core/auth/permissions";
import { writeAuditLog } from "@/core/audit";
import { revalidatePeopleSummary } from "@/modules/people/summary";
import {
  assertNotLastFounderInTx,
  generateInviteToken,
  hashInviteToken,
  isInviteExpired,
} from "@/core/people/staff-guards";

const ALL_PERMISSIONS_LIST: readonly Permission[] = [
  "dashboard.view",
  "students.read",
  "students.write",
  "academic.read",
  "academic.write",
  "attendance.read",
  "attendance.write",
  "finance.read",
  "finance.write",
  "staff.invite",
  "staff.manage",
  "roles.manage",
  "audit.read",
];

const inviteStaffSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().toLowerCase(),
  roleId: z.string().min(1),
  campusId: z.string().min(1).nullable(),
});

const acceptInviteSchema = z.object({
  token: z.string().trim().min(16),
  password: z.string().min(8).max(128),
});

const userIdSchema = z.object({
  userId: z.string().min(1),
});

const changeRoleSchema = z.object({
  userId: z.string().min(1),
  roleId: z.string().min(1),
  campusId: z.string().min(1).nullable(),
});

const createRoleSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(240).optional(),
  permissions: z.array(z.string()).min(1),
});

const updateRolePermsSchema = z.object({
  roleId: z.string().min(1),
  permissions: z.array(z.string()).min(1),
});

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

export async function inviteStaffAction(
  rawInput: z.infer<typeof inviteStaffSchema>,
): Promise<ActionResult<{ userId: string; invitePath: string }>> {
  try {
    const input = inviteStaffSchema.parse(rawInput);
    const session = await requirePermission("staff.invite", input.campusId);

    const role = await db.role.findFirst({
      where: { id: input.roleId, organizationId: session.organizationId },
      select: { id: true, name: true },
    });
    if (!role) return { ok: false, error: "Selected role not found." };

    if (input.campusId) {
      const campus = await db.campus.findFirst({
        where: { id: input.campusId, organizationId: session.organizationId, isActive: true },
        select: { id: true },
      });
      if (!campus) return { ok: false, error: "Selected campus not found." };
    }

    const existing = await db.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });
    if (existing) {
      return { ok: false, error: "A user with this email already exists." };
    }

    const { rawToken, tokenHash, expiresAt } = generateInviteToken();

    const createdUser = await db.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          organizationId: session.organizationId,
          name: input.name,
          email: input.email,
          status: "INVITED",
        },
        select: { id: true },
      });

      await tx.membership.create({
        data: {
          userId: user.id,
          roleId: role.id,
          campusId: input.campusId,
        },
      });

      await tx.invitation.create({
        data: {
          organizationId: session.organizationId,
          userId: user.id,
          roleId: role.id,
          campusId: input.campusId,
          email: input.email,
          tokenHash,
          expiresAt,
          invitedById: session.userId,
        },
      });

      await writeAuditLog(
        {
          organizationId: session.organizationId,
          actorId: session.userId,
          action: "STAFF_INVITED",
          targetType: "User",
          targetId: user.id,
          campusId: input.campusId,
          metadata: { email: input.email, roleName: role.name },
        },
        tx,
      );

      return user;
    });

    await revalidatePeopleSummary();
    revalidatePath("/people/staff");
    revalidatePath("/people/audit-log");
    return {
      ok: true,
      data: {
        userId: createdUser.id,
        invitePath: `/accept-invite?token=${rawToken}`,
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to invite staff." };
  }
}

export async function acceptInviteAction(
  rawInput: z.infer<typeof acceptInviteSchema>,
): Promise<ActionResult> {
  try {
    const input = acceptInviteSchema.parse(rawInput);
    const tokenHash = hashInviteToken(input.token);

    const invitation = await db.invitation.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        organizationId: true,
        userId: true,
        campusId: true,
        expiresAt: true,
        acceptedAt: true,
        user: { select: { status: true } },
      },
    });

    if (!invitation || isInviteExpired(invitation.expiresAt, invitation.acceptedAt)) {
      return { ok: false, error: "This invitation link is invalid or has expired." };
    }

    if (invitation.user.status === "REMOVED" || invitation.user.status === "SUSPENDED") {
      return { ok: false, error: "This account is no longer eligible for activation." };
    }

    const passwordHash = await bcrypt.hash(input.password, 12);

    await db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: invitation.userId },
        data: {
          passwordHash,
          status: "ACTIVE",
          emailVerified: new Date(),
        },
      });

      await tx.invitation.update({
        where: { id: invitation.id },
        data: { acceptedAt: new Date() },
      });

      await writeAuditLog(
        {
          organizationId: invitation.organizationId,
          actorId: invitation.userId,
          action: "STAFF_INVITE_ACCEPTED",
          targetType: "User",
          targetId: invitation.userId,
          campusId: invitation.campusId,
        },
        tx,
      );
    });

    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Could not accept invite." };
  }
}

export async function suspendStaffAction(rawUserId: string): Promise<ActionResult> {
  try {
    const { userId } = userIdSchema.parse({ userId: rawUserId });
    const session = await requirePermission("staff.manage");

    await db.$transaction(async (tx) => {
      const target = await tx.user.findFirst({
        where: { id: userId, organizationId: session.organizationId },
        select: { id: true, email: true, status: true },
      });
      if (!target) throw new Error("Staff user not found.");

      await assertNotLastFounderInTx(tx, session.organizationId, userId);

      await tx.user.update({
        where: { id: userId },
        data: { status: "SUSPENDED" },
      });

      // Immediately revoke active Auth.js database sessions
      await tx.session.deleteMany({ where: { userId } });

      await writeAuditLog(
        {
          organizationId: session.organizationId,
          actorId: session.userId,
          action: "STAFF_SUSPENDED",
          targetType: "User",
          targetId: userId,
          campusId: session.activeCampusId,
          metadata: { email: target.email, previousStatus: target.status },
        },
        tx,
      );
    });

    await revalidatePeopleSummary();
    revalidatePath("/people/staff");
    revalidatePath("/people/audit-log");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to suspend staff." };
  }
}

export async function reactivateStaffAction(rawUserId: string): Promise<ActionResult> {
  try {
    const { userId } = userIdSchema.parse({ userId: rawUserId });
    const session = await requirePermission("staff.manage");

    await db.$transaction(async (tx) => {
      const target = await tx.user.findFirst({
        where: { id: userId, organizationId: session.organizationId },
        select: { id: true, email: true, status: true },
      });
      if (!target) throw new Error("Staff user not found.");
      if (target.status === "REMOVED") {
        throw new Error("Removed users cannot be reactivated.");
      }

      await tx.user.update({
        where: { id: userId },
        data: { status: "ACTIVE" },
      });

      await writeAuditLog(
        {
          organizationId: session.organizationId,
          actorId: session.userId,
          action: "STAFF_REACTIVATED",
          targetType: "User",
          targetId: userId,
          campusId: session.activeCampusId,
          metadata: { email: target.email, previousStatus: target.status },
        },
        tx,
      );
    });

    await revalidatePeopleSummary();
    revalidatePath("/people/staff");
    revalidatePath("/people/audit-log");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to reactivate staff." };
  }
}

export async function removeStaffAction(rawUserId: string): Promise<ActionResult> {
  try {
    const { userId } = userIdSchema.parse({ userId: rawUserId });
    const session = await requirePermission("staff.manage");

    await db.$transaction(async (tx) => {
      const target = await tx.user.findFirst({
        where: { id: userId, organizationId: session.organizationId },
        select: { id: true, email: true },
      });
      if (!target) throw new Error("Staff user not found.");

      await assertNotLastFounderInTx(tx, session.organizationId, userId);

      await tx.user.update({
        where: { id: userId },
        data: { status: "REMOVED" },
      });
      await tx.session.deleteMany({ where: { userId } });

      await writeAuditLog(
        {
          organizationId: session.organizationId,
          actorId: session.userId,
          action: "STAFF_REMOVED",
          targetType: "User",
          targetId: userId,
          campusId: session.activeCampusId,
          metadata: { email: target.email },
        },
        tx,
      );
    });

    await revalidatePeopleSummary();
    revalidatePath("/people/staff");
    revalidatePath("/people/audit-log");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to remove staff." };
  }
}

export async function changeStaffRoleAction(
  rawInput: z.infer<typeof changeRoleSchema>,
): Promise<ActionResult> {
  try {
    const input = changeRoleSchema.parse(rawInput);
    const session = await requirePermission("staff.manage", input.campusId);

    await db.$transaction(async (tx) => {
      const [targetUser, newRole] = await Promise.all([
        tx.user.findFirst({
          where: { id: input.userId, organizationId: session.organizationId },
          select: { id: true, email: true },
        }),
        tx.role.findFirst({
          where: { id: input.roleId, organizationId: session.organizationId },
          select: { id: true, name: true, isFounder: true },
        }),
      ]);

      if (!targetUser) throw new Error("Staff user not found.");
      if (!newRole) throw new Error("Target role not found.");

      if (!newRole.isFounder) {
        await assertNotLastFounderInTx(tx, session.organizationId, input.userId);
      }

      await tx.membership.deleteMany({ where: { userId: input.userId } });
      await tx.membership.create({
        data: {
          userId: input.userId,
          roleId: newRole.id,
          campusId: input.campusId,
        },
      });

      await writeAuditLog(
        {
          organizationId: session.organizationId,
          actorId: session.userId,
          action: "STAFF_ROLE_CHANGED",
          targetType: "User",
          targetId: input.userId,
          campusId: input.campusId,
          metadata: { email: targetUser.email, roleName: newRole.name },
        },
        tx,
      );
    });

    await revalidatePeopleSummary();
    revalidatePath("/people/staff");
    revalidatePath("/people/audit-log");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to change role." };
  }
}

export async function createRoleAction(
  rawInput: z.infer<typeof createRoleSchema>,
): Promise<ActionResult> {
  try {
    const input = createRoleSchema.parse(rawInput);
    const session = await requirePermission("roles.manage");

    const validPerms = input.permissions.filter((p): p is Permission =>
      (ALL_PERMISSIONS_LIST as readonly string[]).includes(p),
    );
    if (validPerms.length === 0) {
      return { ok: false, error: "Select at least one valid permission." };
    }

    await db.$transaction(async (tx) => {
      const role = await tx.role.create({
        data: {
          organizationId: session.organizationId,
          name: input.name,
          description: input.description ?? null,
          isSystem: false,
          isFounder: false,
        },
        select: { id: true, name: true },
      });

      await tx.rolePermission.createMany({
        data: validPerms.map((permission) => ({
          roleId: role.id,
          permission,
        })),
      });

      await writeAuditLog(
        {
          organizationId: session.organizationId,
          actorId: session.userId,
          action: "ROLE_CREATED",
          targetType: "Role",
          targetId: role.id,
          metadata: { name: role.name, permissions: validPerms },
        },
        tx,
      );
    });

    revalidatePath("/people/roles");
    revalidatePath("/people/audit-log");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to create role." };
  }
}

export async function updateRolePermissionsAction(
  rawInput: z.infer<typeof updateRolePermsSchema>,
): Promise<ActionResult> {
  try {
    const input = updateRolePermsSchema.parse(rawInput);
    const session = await requirePermission("roles.manage");

    const validPerms = input.permissions.filter((p): p is Permission =>
      (ALL_PERMISSIONS_LIST as readonly string[]).includes(p),
    );
    if (validPerms.length === 0) {
      return { ok: false, error: "Select at least one valid permission." };
    }

    await db.$transaction(async (tx) => {
      const role = await tx.role.findFirst({
        where: { id: input.roleId, organizationId: session.organizationId },
        select: { id: true, name: true, isFounder: true },
      });
      if (!role) throw new Error("Role not found.");
      if (role.isFounder) throw new Error("Founder role permissions cannot be restricted.");

      await tx.rolePermission.deleteMany({ where: { roleId: role.id } });
      await tx.rolePermission.createMany({
        data: validPerms.map((permission) => ({ roleId: role.id, permission })),
      });

      await writeAuditLog(
        {
          organizationId: session.organizationId,
          actorId: session.userId,
          action: "ROLE_PERMISSIONS_UPDATED",
          targetType: "Role",
          targetId: role.id,
          metadata: { name: role.name, permissions: validPerms },
        },
        tx,
      );
    });

    revalidatePath("/people/roles");
    revalidatePath("/people/audit-log");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to update role." };
  }
}
