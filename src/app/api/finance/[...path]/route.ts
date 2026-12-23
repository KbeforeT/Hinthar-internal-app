import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = (
  process.env.BACKEND_V2_URL ||
  process.env.BACKEND_API_URL?.replace(/\/api\/v1\/?$/, "") ||
  "http://127.0.0.1:3001"
).replace(/\/$/, "");

async function proxyFinance(req: NextRequest, pathSegments: string[]) {
  const token = await getAccessToken();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const joined = pathSegments.join("/");
  const search = req.nextUrl.search || "";
  const isPayment = joined === "payments" || joined.startsWith("payments/");
  const targetPath = isPayment
    ? `/${pathSegments.map(encodeURIComponent).join("/")}`
    : `/payroll${pathSegments.length > 0 ? `/${pathSegments.map(encodeURIComponent).join("/")}` : ""}`;

  try {
    const hasBody = !["GET", "HEAD", "DELETE"].includes(req.method);
    const body = hasBody ? await req.text() : undefined;
    const res = await fetch(`${BACKEND_URL}${targetPath}${search}`, {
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
  return proxyFinance(req, path || []);
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  return proxyFinance(req, path || []);
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  return proxyFinance(req, path || []);
}

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  return proxyFinance(req, path || []);
}
