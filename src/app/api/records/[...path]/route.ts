import { BACKEND_API_URL } from "@/lib/backend-fetch";
import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = BACKEND_API_URL;

async function proxy(req: NextRequest, segments: string[]) {
  const token = await getAccessToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (req.method !== "GET") {
    headers["Content-Type"] = "application/json";
  }

  const path = segments.map(encodeURIComponent).join("/");
  const qs = req.nextUrl.search || "";
  const body = req.method === "GET" ? undefined : await req.text();
  const target = path ? `${BACKEND_URL}/records/${path}${qs}` : `${BACKEND_URL}/records${qs}`;

  try {
    const res = await fetch(target, {
      method: req.method,
      headers,
      body: body || undefined,
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "Cannot reach backend service" }, { status: 502 });
  }
}

type Ctx = { params: Promise<{ path: string[] }> };
export async function GET(req: NextRequest, { params }: Ctx) {
  return proxy(req, (await params).path);
}
export async function POST(req: NextRequest, { params }: Ctx) {
  return proxy(req, (await params).path);
}
