import { BACKEND_API_URL } from "@/lib/backend-fetch";
import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie, getRefreshToken } from "@/lib/auth";

const BACKEND_URL = BACKEND_API_URL;

function getLoginRedirectUrl(req: NextRequest): URL {
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  const proto = req.headers.get("x-forwarded-proto") || "http";
  if (host && !host.startsWith("0.0.0.0")) {
    return new URL("/login", `${proto}://${host}`);
  }
  const url = req.nextUrl.clone();
  url.hostname = "localhost";
  url.pathname = "/login";
  url.search = "";
  return url;
}

async function revokeAndClear() {
  const refreshToken = await getRefreshToken();
  if (refreshToken) {
    await fetch(`${BACKEND_URL}/auth/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
    }).catch(() => {});
  }
  await clearSessionCookie();
}

export async function POST(req: NextRequest) {
  await revokeAndClear();
  return NextResponse.redirect(getLoginRedirectUrl(req), 303);
}

export async function GET(req: NextRequest) {
  await revokeAndClear();
  return NextResponse.redirect(getLoginRedirectUrl(req), 303);
}
