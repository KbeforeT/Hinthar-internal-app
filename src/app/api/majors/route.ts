import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend-fetch";

export async function GET() {
  const res = await backendFetch("/resources/majors");
  const data = await res.json().catch(() => []);
  if (!res.ok) return NextResponse.json([], { status: res.status });
  const mapped = (Array.isArray(data) ? data : []).map((m: Record<string, unknown>) => ({
    ...m,
    title: m.majorName ?? m.title,
  }));
  return NextResponse.json(mapped, { status: 200 });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const res = await backendFetch("/resources/majors", {
    method: "POST",
    body: JSON.stringify({
      majorCode: body.majorCode,
      majorName: body.majorName ?? body.title,
    }),
  });
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
