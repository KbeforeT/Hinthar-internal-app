import crypto from "node:crypto";
import type { Prisma } from "@prisma/client";

export const INVITE_TTL_HOURS = 72;

export class LastFounderError extends Error {
  constructor(message = "The organization must always have at least one active Founder.") {
    super(message);
    this.name = "LastFounderError";
  }
}

export function hashInviteToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function generateInviteToken(): { rawToken: string; tokenHash: string; expiresAt: Date } {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashInviteToken(rawToken);
  const expiresAt = new Date(Date.now() + INVITE_TTL_HOURS * 60 * 60 * 1000);
  return { rawToken, tokenHash, expiresAt };
}

export function isInviteExpired(
  expiresAt: Date,
  acceptedAt: Date | null,
  now: Date = new Date(),
): boolean {
  if (acceptedAt !== null) return true;
  return expiresAt.getTime() <= now.getTime();
}

/**
 * Pure last-founder guard: returns true only if at least one OTHER active Founder
 * remains after modifying/removing `targetUserId`.
 */
export function hasRemainingActiveFounder(
  activeFounderUserIds: readonly string[],
  targetUserId: string,
): boolean {
  return activeFounderUserIds.some((id) => id !== targetUserId);
}

/**
 * Transactional guard: ensures at least one OTHER active Founder exists in the
 * organization before suspending, removing, or demoting `targetUserId`.
 */
export async function assertNotLastFounderInTx(
  tx: Prisma.TransactionClient,
  organizationId: string,
  targetUserId: string,
): Promise<void> {
  const activeFounders = await tx.membership.findMany({
    where: {
      role: {
        organizationId,
        isFounder: true,
      },
      user: {
        organizationId,
        status: "ACTIVE",
      },
    },
    select: { userId: true },
  });

  const founderIds = Array.from(new Set(activeFounders.map((m) => m.userId)));
  if (!hasRemainingActiveFounder(founderIds, targetUserId)) {
    throw new LastFounderError();
  }
}
