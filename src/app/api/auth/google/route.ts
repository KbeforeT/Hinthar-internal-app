import { BACKEND_API_URL } from "@/lib/backend-fetch";
import { NextRequest, NextResponse } from "next/server";
import { createSessionCookie } from "@/lib/auth";

const BACKEND_URL = BACKEND_API_URL;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const res = await fetch(`${BACKEND_URL}/auth/google`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: body?.idToken }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(data, { status: res.status });
    }
    if (data.otpRequired) {
      return NextResponse.json({
        ok: true,
        otpRequired: true,
        challengeId: data.challengeId,
        maskedEmail: data.maskedEmail,
        expiresInSeconds: data.expiresInSeconds,
      });
    }

    const user = data.user || {};
    const userId = String(user.id ?? "");
    const userEmail = String(user.email ?? "");
    const userRole = String(user.role || "").trim().toUpperCase();
    const ALLOWED_INTERNAL_ROLES = new Set(["SUPER_ADMIN", "STUDENT_SERVICE", "ACADEMIC", "FINANCE", "TEACHER"]);
    if (!userRole || !data?.accessToken || !ALLOWED_INTERNAL_ROLES.has(userRole)) {
      return NextResponse.json({ message: "Only staff accounts (Super Admin, Student Service, Academic, Finance) can sign in to the internal app." }, { status: 403 });
    }
    await createSessionCookie(
      { userId, email: userEmail, role: userRole },
      data.accessToken,
      data.refreshToken
    );
    return NextResponse.json(
      { ok: true, user: { id: userId, email: userEmail, role: userRole } },
      { status: 200 },
    );
  } catch {
    return NextResponse.json(
      { message: "Cannot reach backend service" },
      { status: 502 },
    );
  }
}
