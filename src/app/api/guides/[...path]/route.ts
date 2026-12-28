import { BACKEND_API_URL } from "@/lib/backend-fetch";
import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = BACKEND_API_URL;

async function proxyGuides(req: NextRequest, pathSegments: string[]) {
  const token = await getAccessToken();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const suffix = pathSegments.length > 0 ? `/${pathSegments.map(encodeURIComponent).join("/")}` : "";
  const search = req.nextUrl.search || "";
  const url = `${BACKEND_URL}/guides${suffix}${search}`;

  try {
    const hasBody = !["GET", "HEAD", "DELETE"].includes(req.method);
    const body = hasBody ? await req.text() : undefined;
    const res = await fetch(url, {
      method: req.method,
      headers,
      body,
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "Cannot reach backend on port 3001" }, { status: 502 });
  }
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  return proxyGuides(req, path || []);
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  return proxyGuides(req, path || []);
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  return proxyGuides(req, path || []);
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  return proxyGuides(req, path || []);
}
