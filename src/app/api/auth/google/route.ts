import { NextRequest, NextResponse } from "next/server";
import { createSessionCookie } from "@/lib/auth";

const BACKEND_URL = process.env.BACKEND_API_URL || "http://127.0.0.1:8000/api/v1";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const res = await fetch(`${BACKEND_URL}/auth/google`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: body?.idToken, appType: "internal" }),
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
    if (!userRole || !data?.accessToken) {
      return NextResponse.json({ message: "Missing staff role on account." }, { status: 403 });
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
