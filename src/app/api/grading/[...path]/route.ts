import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = (
  process.env.BACKEND_V2_URL ||
  process.env.BACKEND_API_URL?.replace(/\/api\/v1\/?$/, "") ||
  "http://127.0.0.1:3001"
).replace(/\/$/, "");

async function proxyGrading(req: NextRequest, pathSegments: string[]) {
  const token = await getAccessToken();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const suffix = pathSegments.length > 0 ? `/${pathSegments.map(encodeURIComponent).join("/")}` : "";
  const search = req.nextUrl.search || "";
  const url = `${BACKEND_URL}/exams${suffix}${search}`;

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
    return NextResponse.json({ message: "Cannot reach backend service" }, { status: 502 });
  }
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  return proxyGrading(req, path || []);
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  return proxyGrading(req, path || []);
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  return proxyGrading(req, path || []);
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  return proxyGrading(req, path || []);
}
