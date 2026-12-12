import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL = process.env.BACKEND_API_URL || "http://127.0.0.1:8000/api/v1";

export async function GET(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const suffix = path?.length ? `/${path.map(encodeURIComponent).join("/")}` : "";
  const portalToken =
    req.cookies.get("hinthar_portal_token")?.value ||
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    "";

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (portalToken) headers.Authorization = `Bearer ${portalToken}`;

  try {
    const res = await fetch(`${BACKEND_URL}/portal${suffix}${req.nextUrl.search || ""}`, {
      cache: "no-store",
      headers,
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "Cannot reach backend on port 8000" }, { status: 502 });
  }
}
