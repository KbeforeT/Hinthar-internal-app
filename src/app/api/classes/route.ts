import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend-fetch";

export async function GET() {
  const res = await backendFetch("/resources/classrooms");
  const data = await res.json().catch(() => []);
  if (!res.ok) return NextResponse.json([], { status: res.status });
  const mapped = (Array.isArray(data) ? data : []).map((c: Record<string, unknown>) => ({
    ...c,
    title: c.classCode ?? c.title,
  }));
  return NextResponse.json(mapped, { status: 200 });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const res = await backendFetch("/resources/classrooms", {
    method: "POST",
    body: JSON.stringify({
      classCode: body.classCode ?? body.title,
      campusId: body.campusId,
      levelId: body.levelId,
    }),
  });
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
