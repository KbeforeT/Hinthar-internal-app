import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = process.env.BACKEND_API_URL || "http://127.0.0.1:8000/api/v1";

async function proxy(req: NextRequest, segments: string[]) {
  const token = await getAccessToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const path = segments.map(encodeURIComponent).join("/");
  const qs = req.nextUrl.search || "";

  try {
    const res = await fetch(`${BACKEND_URL}/teaching-hours/${path}${qs}`, {
      method: "GET",
      headers,
      cache: "no-store",
    });

    const contentType = res.headers.get("content-type") || "";
    const isBinary =
      contentType.includes("application/pdf") ||
      contentType.includes("spreadsheetml") ||
      contentType.includes("text/csv");

    if (isBinary && res.ok) {
      const bytes = await res.arrayBuffer();
      const disposition =
        res.headers.get("content-disposition") ||
        'attachment; filename="teaching-hours.pdf"';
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
    return NextResponse.json({ message: "Cannot reach backend service" }, { status: 502 });
  }
}

type Ctx = { params: Promise<{ path: string[] }> };
export async function GET(req: NextRequest, { params }: Ctx) {
  return proxy(req, (await params).path);
}
