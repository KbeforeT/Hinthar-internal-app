import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";
import { proxyToBackend } from "@/lib/backend-fetch";

export async function POST(req: NextRequest) {
  const res = await proxyToBackend(req, "/auth/sessions/revoke-all", {
    method: "POST",
  });
  if (res.ok) {
    await clearSessionCookie();
  }
  return res.ok ? NextResponse.json({ ok: true }) : res;
}
