import { BACKEND_API_URL } from "@/lib/backend-fetch";
import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = BACKEND_API_URL;

async function proxy(req: NextRequest, segments: string[]) {
  const token = await getAccessToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (req.method !== "GET" && req.method !== "DELETE") {
    headers["Content-Type"] = "application/json";
  }

  const joined = segments.join("/");
  const qs = req.nextUrl.search || "";
  let body =
    req.method === "GET" || req.method === "DELETE" ? undefined : await req.text();

  // Data Imports removed from v2 SSOT schema
  if (joined.startsWith("import-batches")) {
    return NextResponse.json({ items: [], total: 0, page: 1, limit: 20 });
  }

  let targetPath = `/resources/${segments.map(encodeURIComponent).join("/")}`;
  const isYearsRoute =
    joined === "years" || joined.startsWith("years/") || joined.startsWith("academic-years");

  if (joined === "teachers/overview") {
    targetPath = "/resources/teachers";
  } else if (isYearsRoute) {
    targetPath = "/resources/batches";
  } else if (joined.startsWith("calendar")) {
    targetPath = "/resources/calendars";
  }

  try {
    // Translate v1 POST /academics/years payload -> v2 POST /resources/batches payload
    if (isYearsRoute && req.method === "POST" && body) {
      const parsed = JSON.parse(body) as Record<string, unknown>;
      if (!parsed.batchCode) {
        let levelId = typeof parsed.levelId === "string" ? parsed.levelId : "";
        if (!levelId) {
          const lvRes = await fetch(`${BACKEND_URL}/resources/levels`, {
            method: "GET",
            headers,
            cache: "no-store",
          });
          const levels = (await lvRes.json().catch(() => [])) as Array<{ id?: string }>;
          levelId = Array.isArray(levels) && levels[0]?.id ? String(levels[0].id) : "";
        }
        if (!levelId) {
          return NextResponse.json(
            { message: "Create at least one Level first before saving a Batch/Year." },
            { status: 400 },
          );
        }
        const label = String(parsed.label || "").trim();
        const series = String(parsed.batchSeries || "").trim();
        const batchCode = series && !label.includes(series) ? `${label}-${series}` : label;
        body = JSON.stringify({
          batchCode,
          levelId,
          startDate: parsed.startDate,
          endDate: parsed.endDate,
        });
      }
    }

    const res = await fetch(`${BACKEND_URL}${targetPath}${qs}`, {
      method: req.method,
      headers,
      body: body || undefined,
      cache: "no-store",
    });

    if (res.status === 204) return new NextResponse(null, { status: 204 });
    const data = await res.json().catch(() => ({}));

    // Shape v2 Batch[] into v1 Year[] so the original UI renders without changes
    if (isYearsRoute && req.method === "GET" && res.ok && Array.isArray(data)) {
      return NextResponse.json(
        data.map((b: Record<string, unknown>) => ({
          id: b.id,
          label: b.batchCode,
          batchCode: b.batchCode,
          batchSeries: null,
          levelId: b.levelId,
          level: b.level ?? null,
          startDate: b.startDate,
          endDate: b.endDate,
          isCurrent: true,
          isClosed: false,
          terms: [],
          classes: [],
        })),
      );
    }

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
