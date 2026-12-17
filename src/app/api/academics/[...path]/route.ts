import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = process.env.BACKEND_API_URL || "http://127.0.0.1:8000/api/v1";

async function proxy(req: NextRequest, segments: string[]) {
  const token = await getAccessToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (req.method !== "GET" && req.method !== "DELETE") {
    headers["Content-Type"] = "application/json";
  }

  const path = segments.map(encodeURIComponent).join("/");
  const qs = req.nextUrl.search || "";
  const body =
    req.method === "GET" || req.method === "DELETE" ? undefined : await req.text();

  try {
    const res = await fetch(`${BACKEND_URL}/academics/${path}${qs}`, {
      method: req.method,
      headers,
      body: body || undefined,
      cache: "no-store",
    });

    if (res.status === 204) return new NextResponse(null, { status: 204 });

    const contentType = res.headers.get("content-type") || "";
    const isBinary =
      contentType.includes("spreadsheetml") ||
      contentType.includes("application/vnd.ms-excel") ||
      contentType.includes("text/csv") ||
      contentType.includes("application/pdf");

    if (isBinary && res.ok) {
      const bytes = await res.arrayBuffer();
      const disposition =
        res.headers.get("content-disposition") ||
        (contentType.includes("text/csv")
          ? 'attachment; filename="class-export.csv"'
          : 'attachment; filename="student-database.xlsx"');
      return new NextResponse(bytes, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Content-Disposition": disposition,
          "Cache-Control": "no-store",
        },
      });
    }

    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { message: "Cannot reach backend on port 8000" },
      { status: 502 },
    );
  }
}

type Ctx = { params: Promise<{ path: string[] }> };
export async function GET(req: NextRequest, { params }: Ctx) {
  return proxy(req, (await params).path);
}
export async function POST(req: NextRequest, { params }: Ctx) {
  return proxy(req, (await params).path);
}
export async function PUT(req: NextRequest, { params }: Ctx) {
  return proxy(req, (await params).path);
}
export async function PATCH(req: NextRequest, { params }: Ctx) {
  return proxy(req, (await params).path);
}
export async function DELETE(req: NextRequest, { params }: Ctx) {
  return proxy(req, (await params).path);
}
