import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySessionToken } from "@/lib/auth";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/health")
  ) {
    return NextResponse.next();
  }

  const token =
    req.cookies.get("hinthar_checkin_session")?.value ||
    req.cookies.get("hinthar_session")?.value ||
    req.cookies.get("session")?.value;

  if (!token && pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (token && typeof verifySessionToken === "function") {
    try {
      const valid = await verifySessionToken(token);
      if (!valid) {
        if (pathname.startsWith("/api/")) {
          return NextResponse.json({ error: "Invalid session" }, { status: 401 });
        }
        return NextResponse.redirect(new URL("/login", req.url));
      }
    } catch {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Invalid session" }, { status: 401 });
      }
      return NextResponse.redirect(new URL("/login", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
