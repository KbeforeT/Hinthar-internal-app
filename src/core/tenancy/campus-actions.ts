"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ACTIVE_CAMPUS_COOKIE, requireAdminSession } from "@/core/auth/session";
import { AuthorizationError, getUserMemberships } from "@/core/auth/permissions";
import { db } from "@/core/db";

const switchCampusSchema = z.object({
  campusId: z.string().min(1).nullable(),
});

export async function setActiveCampusAction(rawCampusId: string | null): Promise<void> {
  const parsed = switchCampusSchema.parse({ campusId: rawCampusId });
  const session = await requireAdminSession();
  const memberships = await getUserMemberships(session.userId);
  const hasOrgWideAccess = memberships.some((m) => m.campusId === null);

  if (parsed.campusId === null) {
    if (!hasOrgWideAccess) {
      throw new AuthorizationError("Only organization-wide users can view all campuses", 403);
    }
  } else {
    const canAccessCampus =
      hasOrgWideAccess || memberships.some((m) => m.campusId === parsed.campusId);
    if (!canAccessCampus) {
      throw new AuthorizationError("You do not have access to this campus", 403);
    }

    const exists = await db.campus.findFirst({
      where: {
        id: parsed.campusId,
        organizationId: session.organizationId,
        isActive: true,
      },
      select: { id: true },
    });
    if (!exists) {
      throw new Error("Campus not found or inactive");
    }
  }

  const cookieStore = await cookies();
  if (parsed.campusId === null) {
    cookieStore.delete(ACTIVE_CAMPUS_COOKIE);
  } else {
    cookieStore.set(ACTIVE_CAMPUS_COOKIE, parsed.campusId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }

  revalidatePath("/");
  revalidatePath("/people");
}
