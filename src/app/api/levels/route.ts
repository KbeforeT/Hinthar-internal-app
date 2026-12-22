import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend-fetch";

export async function GET() {
  const res = await backendFetch("/resources/levels");
  const data = await res.json().catch(() => []);
  if (!res.ok) return NextResponse.json([], { status: res.status });
  const mapped = (Array.isArray(data) ? data : []).map((l: Record<string, unknown>) => ({
    ...l,
    title: l.levelName ?? l.title,
  }));
  return NextResponse.json(mapped, { status: 200 });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const res = await backendFetch("/resources/levels", {
    method: "POST",
    body: JSON.stringify({
      levelCode: body.levelCode,
      levelName: body.levelName ?? body.title,
    }),
  });
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
