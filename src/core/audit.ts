import { headers } from "next/headers";
import type { Prisma, PrismaClient } from "@prisma/client";
import { db } from "@/core/db";

type DbClient = PrismaClient | Prisma.TransactionClient;

export interface AuditLogInput {
  organizationId: string;
  actorId?: string | null;
  action: string;
  targetType: string;
  targetId: string;
  campusId?: string | null;
  metadata?: Prisma.InputJsonValue;
  ip?: string | null;
}

export async function resolveRequestIp(): Promise<string | null> {
  try {
    const hdrs = await headers();
    const forwarded = hdrs.get("x-forwarded-for");
    if (forwarded) {
      return forwarded.split(",")[0]?.trim() || null;
    }
    return hdrs.get("x-real-ip")?.trim() || null;
  } catch {
    return null;
  }
}

export async function writeAuditLog(
  input: AuditLogInput,
  client: DbClient = db,
): Promise<void> {
  const ip = input.ip !== undefined ? input.ip : await resolveRequestIp();
  await client.auditLog.create({
    data: {
      organizationId: input.organizationId,
      actorId: input.actorId ?? null,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      campusId: input.campusId ?? null,
      metadata: input.metadata,
      ip,
    },
  });
}
