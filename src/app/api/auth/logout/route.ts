import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";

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

export async function POST(req: NextRequest) {
  await clearSessionCookie();
  return NextResponse.redirect(getLoginRedirectUrl(req), 303);
}

export async function GET(req: NextRequest) {
  await clearSessionCookie();
  return NextResponse.redirect(getLoginRedirectUrl(req), 303);
}
