import { BACKEND_API_URL } from "@/lib/backend-fetch";
import { NextRequest, NextResponse } from "next/server";
import { getAccessToken, getSession } from "@/lib/auth";

const BACKEND_URL = BACKEND_API_URL;

export async function POST(req: NextRequest) {
  const session = await getSession();
  const token = await getAccessToken();

  if (!session || !token) {
    return NextResponse.json(
      { error: "Session expired. Please log out and sign in again." },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const currentPassword = String(body.currentPassword || "");
  const newPassword = String(body.newPassword || "");

  if (!currentPassword || newPassword.length < 8) {
    return NextResponse.json(
      { error: "New password must be at least 8 characters." },
      { status: 400 }
    );
  }

  const res = await fetch(`${BACKEND_URL}/auth/change-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ currentPassword, newPassword }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data.message)
      ? data.message.join(", ")
      : data.message || data.error || "Failed to update password.";
    return NextResponse.json({ error: msg }, { status: res.status });
  }

  return NextResponse.json({
    ok: true,
    message: data.message || "Password updated. Use your new password on next login.",
  });
}
