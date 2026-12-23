import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = (
  process.env.BACKEND_V2_URL ||
  process.env.BACKEND_API_URL?.replace(/\/api\/v1\/?$/, "") ||
  "http://127.0.0.1:3001"
).replace(/\/$/, "");

async function proxy(req: NextRequest, segments: string[]) {
  const token = await getAccessToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (req.method !== "GET") {
    headers["Content-Type"] = "application/json";
  }

  const joined = segments.join("/");
  const qs = req.nextUrl.search || "";

  // Weekly absence alert is not a separate table/endpoint in v2 yet
  if (joined === "absences/weekly-alert") {
    return NextResponse.json({ alerts: [], items: [], total: 0 });
  }

  const body = req.method === "GET" ? undefined : await req.text();

  try {
    const res = await fetch(`${BACKEND_URL}/attendance/${joined}${qs}`, {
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
  return proxy(req, (await params).path || []);
}
export async function POST(req: NextRequest, { params }: Ctx) {
  return proxy(req, (await params).path || []);
}
