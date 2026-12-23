import { NextRequest, NextResponse } from "next/server";
import { createSessionCookie } from "@/lib/auth";

const BACKEND_URL = (
  process.env.BACKEND_V2_URL ||
  process.env.BACKEND_API_URL?.replace(/\/api\/v1\/?$/, "") ||
  "http://127.0.0.1:3001"
).replace(/\/$/, "");

export async function POST(req: NextRequest) {
  const { email, password } = await req.json();
  const res = await fetch(`${BACKEND_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: email, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return NextResponse.json(
      { error: data.message || "Invalid email or password" },
      { status: res.status }
    );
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
  const user = data.user || data.staff || data;
  const userId = String(user?.id ?? user?.userId ?? "");
  const userEmail = String(user?.email ?? email);
  const userRole = String(user?.role || "").trim().toUpperCase();
  const ALLOWED_INTERNAL_ROLES = new Set([
    "SUPER_ADMIN",
    "STUDENT_SERVICE",
    "ACADEMIC",
    "FINANCE",
  ]);
  if (!userRole || !ALLOWED_INTERNAL_ROLES.has(userRole)) {
    return NextResponse.json(
      { error: "Only staff accounts (Super Admin, Student Service, Academic, Finance) can sign in to the internal app." },
      { status: 403 }
    );
  }
  const accessToken = data.access_token || data.accessToken || undefined;
  const refreshToken = data.refreshToken || undefined;
  await createSessionCookie({ userId, email: userEmail, role: userRole }, accessToken, refreshToken);
  return NextResponse.json({
    ok: true,
    user: { id: userId, email: userEmail, role: userRole },
  });
}
