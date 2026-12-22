import { NextRequest, NextResponse } from "next/server";
import { createSessionCookie } from "@/lib/auth";

const BACKEND_URL = process.env.BACKEND_API_URL || "http://127.0.0.1:8000/api/v1";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const res = await fetch(`${BACKEND_URL}/auth/verify-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      challengeId: String(body.challengeId || ""),
      code: String(body.code || ""),
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data.message) ? data.message.join(", ") : data.message;
    return NextResponse.json({ error: msg || "Verification failed" }, { status: res.status });
  }
  const user = data.user || {};
  const userId = String(user.id ?? "");
  const userEmail = String(user.email ?? "");
  const userRole = String(user.role || "").trim().toUpperCase();
  if (!userRole) {
    return NextResponse.json({ error: "Missing staff role on account." }, { status: 403 });
  }
  await createSessionCookie(
    { userId, email: userEmail, role: userRole },
    data.accessToken,
    data.refreshToken
  );
  return NextResponse.json({
    ok: true,
    user: { id: userId, email: userEmail, role: userRole },
  });
}
