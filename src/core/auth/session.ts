import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/core/auth/auth";
import { db } from "@/core/db";
import { getSession } from "@/lib/auth";

export const ACTIVE_CAMPUS_COOKIE = "hinthar_admin_campus";

export interface AdminSession {
  userId: string;
  organizationId: string;
  activeCampusId: string | null;
  email: string;
  name: string;
}

export const getAdminSession = cache(async (): Promise<AdminSession | null> => {
  // 1. Primary unified login (/login + Google Sign-In via hinthar_checkin_session)
  const unifiedSession = await getSession();
  // 2. Fallback Auth.js database session
  const authJsSession = unifiedSession ? null : await auth();

  const lookupEmail = unifiedSession?.email?.trim().toLowerCase() ?? null;
  const lookupUserId = authJsSession?.user?.id ?? null;
  if (!lookupEmail && !lookupUserId) return null;

  let user: {
    id: string;
    organizationId: string;
    email: string;
    name: string;
    status: string;
    memberships: Array<{ campusId: string | null }>;
  } | null = null;

  try {
    user = await db.user.findUnique({
      where: lookupEmail ? { email: lookupEmail } : { id: lookupUserId! },
      select: {
        id: true,
        organizationId: true,
        email: true,
        name: true,
        status: true,
        memberships: {
          select: { campusId: true },
        },
      },
    });
  } catch {
    // Prisma TCP engine is unavailable in Cloudflare Workers; fall back to JWT session below.
    user = null;
  }

  if (!user || user.status !== "ACTIVE" || user.memberships.length === 0) {
    if (unifiedSession?.email) {
      return {
        userId: String(unifiedSession.userId || unifiedSession.email),
        organizationId: "hinthar-education",
        activeCampusId: null,
        email: unifiedSession.email,
        name: unifiedSession.email.split("@")[0] || "Staff",
      };
    }
    return null;
  }

  const cookieStore = await cookies();
  const requestedCampusId = cookieStore.get(ACTIVE_CAMPUS_COOKIE)?.value ?? null;
  const hasOrgWideMembership = user.memberships.some((m) => m.campusId === null);

  let activeCampusId: string | null = null;

  if (requestedCampusId) {
    if (hasOrgWideMembership) {
      const validCampus = await db.campus.findFirst({
        where: { id: requestedCampusId, organizationId: user.organizationId, isActive: true },
        select: { id: true },
      });
      activeCampusId = validCampus?.id ?? null;
    } else if (user.memberships.some((m) => m.campusId === requestedCampusId)) {
      activeCampusId = requestedCampusId;
    }
  }

  if (activeCampusId === null && !hasOrgWideMembership) {
    activeCampusId = user.memberships.find((m) => m.campusId !== null)?.campusId ?? null;
  }

  return {
    userId: user.id,
    organizationId: user.organizationId,
    activeCampusId,
    email: user.email,
    name: user.name,
  };
});

export async function requireAdminSession(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}
