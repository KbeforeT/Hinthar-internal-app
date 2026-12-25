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
  if (req.method !== "GET" && req.method !== "DELETE") {
    headers["Content-Type"] = "application/json";
  }

  const joined = segments.join("/");
  const qs = req.nextUrl.search || "";
  const body =
    req.method === "GET" || req.method === "DELETE" ? undefined : await req.text();

  // Data Imports removed from v2 SSOT schema
  if (joined.startsWith("import-batches")) {
    return NextResponse.json({ items: [], total: 0, page: 1, limit: 20 });
  }

  let targetPath = `/resources/${segments.map(encodeURIComponent).join("/")}`;
  if (joined === "teachers/overview") {
    targetPath = "/resources/teachers";
  } else if (joined === "years" || joined.startsWith("years/") || joined.startsWith("academic-years")) {
    targetPath = "/resources/batches";
  } else if (joined.startsWith("calendar")) {
    targetPath = "/resources/calendars";
  }

  try {
    const res = await fetch(`${BACKEND_URL}${targetPath}${qs}`, {
      method: req.method,
      headers,
      body: body || undefined,
      cache: "no-store",
    });

    if (res.status === 204) return new NextResponse(null, { status: 204 });
    const data = await res.json().catch(() => ({}));

    if (joined === "teachers/overview" && res.ok && Array.isArray(data)) {
      return NextResponse.json({
        teachers: data.map((t: Record<string, unknown>) => {
          const user = (t.user as Record<string, unknown>) || {};
          return {
            id: t.id,
            teacherCode: t.teacherCode,
            fullName: user.name || t.teacherCode,
            name: user.name || t.teacherCode,
            email: user.email || "",
            phone: user.phoneNumber || "",
            classes: [],
            sessions: [],
          };
        }),
        items: data,
        total: data.length,
      });
    }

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
export async function PUT(req: NextRequest, { params }: Ctx) {
  return proxy(req, (await params).path || []);
}
export async function PATCH(req: NextRequest, { params }: Ctx) {
  return proxy(req, (await params).path || []);
}
export async function DELETE(req: NextRequest, { params }: Ctx) {
  return proxy(req, (await params).path || []);
}
