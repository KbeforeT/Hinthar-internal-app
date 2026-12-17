import { revalidateTag, unstable_cache } from "next/cache";
import { db } from "@/core/db";
import { can, requirePermission } from "@/core/auth/permissions";

export const PEOPLE_SUMMARY_TAG = "people-summary";

export interface PeopleSummaryData {
  activeStaff: number;
  invitedStaff: number;
  rolesCount: number;
  recentLogs: Array<{
    id: string;
    action: string;
    actorEmail: string | null;
    createdAt: string;
  }>;
}

const fetchPeopleSummaryCached = unstable_cache(
  async (organizationId: string, campusId: string | null): Promise<PeopleSummaryData> => {
    const campusFilter = campusId
      ? {
          memberships: {
            some: { OR: [{ campusId: null }, { campusId }] },
          },
        }
      : {};

    const [activeStaff, invitedStaff, rolesCount, logs] = await Promise.all([
      db.user.count({
        where: { organizationId, status: "ACTIVE", ...campusFilter },
      }),
      db.user.count({
        where: { organizationId, status: "INVITED", ...campusFilter },
      }),
      db.role.count({
        where: { organizationId },
      }),
      db.auditLog.findMany({
        where: {
          organizationId,
          ...(campusId ? { campusId } : {}),
        },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          action: true,
          createdAt: true,
          actor: { select: { email: true } },
        },
      }),
    ]);

    return {
      activeStaff,
      invitedStaff,
      rolesCount,
      recentLogs: logs.map((l) => ({
        id: l.id,
        action: l.action,
        actorEmail: l.actor?.email ?? null,
        createdAt: l.createdAt.toISOString().slice(0, 16).replace("T", " "),
      })),
    };
  },
  ["people-summary"],
  { revalidate: 60, tags: [PEOPLE_SUMMARY_TAG] },
);

export async function getPeopleSummary(campusId: string | null): Promise<PeopleSummaryData> {
  const session = await requirePermission("staff.manage", campusId);
  try {
    return await fetchPeopleSummaryCached(session.organizationId, campusId);
  } catch {
    return { activeStaff: 0, invitedStaff: 0, rolesCount: 0, recentLogs: [] };
  }
}

export async function canInvitePeople(campusId: string | null): Promise<boolean> {
  return can("staff.invite", campusId);
}

export async function revalidatePeopleSummary(): Promise<void> {
  revalidateTag(PEOPLE_SUMMARY_TAG, "max");
}
