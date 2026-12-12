import { NextRequest, NextResponse } from "next/server";
import { createSessionCookie } from "@/lib/auth";

const BACKEND_URL = process.env.BACKEND_API_URL || "http://127.0.0.1:8000/api/v1";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const res = await fetch(`${BACKEND_URL}/auth/google`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(data, { status: res.status });
    }

    if (body?.appType !== "portal" && data?.accessToken) {
      const user = data.user || {};
      const userId = Number(user.id ?? 0);
      const userEmail = String(user.email ?? "");
      const userRole = String(user.role || "ADMIN");
      await createSessionCookie({ userId, email: userEmail, role: userRole }, data.accessToken);
      return NextResponse.json(
        { ok: true, user: { id: userId, email: userEmail, role: userRole } },
        { status: 200 },
      );
    }

    const response = NextResponse.json(
      { ok: true, portalUser: data.portalUser },
      { status: 200 },
    );
    if (body?.appType === "portal" && data?.accessToken) {
      response.cookies.set("hinthar_portal_token", data.accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24,
      });
    }
    return response;
  } catch {
    return NextResponse.json(
      { message: "Cannot reach backend on port 8000" },
      { status: 502 },
    );
  }
}
