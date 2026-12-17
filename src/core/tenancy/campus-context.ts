import { cache } from "react";
import { db } from "@/core/db";
import type { AdminSession } from "@/core/auth/session";
import { getUserMemberships } from "@/core/auth/permissions";

export interface CampusOption {
  id: string;
  code: string;
  name: string;
  timezone: string;
}

export interface CampusContextData {
  campuses: CampusOption[];
  activeCampusId: string | null;
  hasOrgWideAccess: boolean;
  showSwitcher: boolean;
}

export const getCampusContext = cache(
  async (session: AdminSession): Promise<CampusContextData> => {
    const [allCampuses, memberships] = await Promise.all([
      db.campus.findMany({
        where: { organizationId: session.organizationId, isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, code: true, name: true, timezone: true },
      }),
      getUserMemberships(session.userId),
    ]);

    const hasOrgWideAccess = memberships.some((m) => m.campusId === null);
    const allowedCampusIds = new Set(
      memberships.map((m) => m.campusId).filter((id): id is string => id !== null),
    );

    const campuses = hasOrgWideAccess
      ? allCampuses
      : allCampuses.filter((c) => allowedCampusIds.has(c.id));

    return {
      campuses,
      activeCampusId: session.activeCampusId,
      hasOrgWideAccess,
      showSwitcher: campuses.length > 1,
    };
  },
);
