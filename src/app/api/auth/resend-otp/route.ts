import { BACKEND_API_URL } from "@/lib/backend-fetch";
import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = BACKEND_API_URL;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const res = await fetch(`${BACKEND_URL}/auth/resend-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ challengeId: String(body.challengeId || "") }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data.message) ? data.message.join(", ") : data.message;
    return NextResponse.json({ error: msg || "Verification failed" }, { status: res.status });
  }
  return NextResponse.json({
    ok: true,
    challengeId: data.challengeId,
    maskedEmail: data.maskedEmail,
    expiresInSeconds: data.expiresInSeconds,
  });
}
