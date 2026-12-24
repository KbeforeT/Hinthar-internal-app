import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = (
  process.env.BACKEND_V2_URL ||
  process.env.BACKEND_API_URL?.replace(/\/api\/v1\/?$/, "") ||
  "http://127.0.0.1:3001"
).replace(/\/$/, "");

async function forward(req: NextRequest, segments: string[]) {
  const token = await getAccessToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const contentType = req.headers.get("content-type");
  if (contentType && req.method !== "GET" && req.method !== "HEAD" && req.method !== "DELETE") {
    headers["Content-Type"] = contentType;
  }

  const targetPath = `/${segments.map(encodeURIComponent).join("/")}`;
  const search = req.nextUrl.search || "";
  const body =
    req.method === "GET" || req.method === "HEAD" || req.method === "DELETE"
      ? undefined
      : await req.text();

  try {
    const res = await fetch(`${BACKEND_URL}${targetPath}${search}`, {
      method: req.method,
      headers,
      body: body || undefined,
      cache: "no-store",
    });

    if (res.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    const resType = res.headers.get("content-type") || "";
    if (resType.includes("application/json")) {
      const data = await res.json().catch(() => ({}));
      return NextResponse.json(data, { status: res.status });
    }

    const text = await res.text();
    return new NextResponse(text, {
      status: res.status,
      headers: { "Content-Type": resType || "text/plain" },
    });
  } catch {
    return NextResponse.json(
      { message: "Cannot reach backend service" },
      { status: 502 },
    );
  }
}

type Ctx = { params: Promise<{ path: string[] }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  return forward(req, (await params).path || []);
}
export async function POST(req: NextRequest, { params }: Ctx) {
  return forward(req, (await params).path || []);
}
export async function PATCH(req: NextRequest, { params }: Ctx) {
  return forward(req, (await params).path || []);
}
export async function PUT(req: NextRequest, { params }: Ctx) {
  return forward(req, (await params).path || []);
}
export async function DELETE(req: NextRequest, { params }: Ctx) {
  return forward(req, (await params).path || []);
}
