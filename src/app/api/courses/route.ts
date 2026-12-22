import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend-fetch";

export async function GET() {
  const res = await backendFetch("/resources/subjects");
  const data = await res.json().catch(() => []);
  if (!res.ok) return NextResponse.json([], { status: res.status });
  const mapped = (Array.isArray(data) ? data : []).map((s: Record<string, unknown>) => ({
    ...s,
    courseCode: s.subjectCode ?? s.courseCode,
    title: s.subjectName ?? s.title,
  }));
  return NextResponse.json(mapped, { status: 200 });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const res = await backendFetch("/resources/subjects", {
    method: "POST",
    body: JSON.stringify({
      subjectCode: body.subjectCode ?? body.courseCode,
      subjectName: body.subjectName ?? body.title,
      levelId: body.levelId,
      majorId: body.majorId,
    }),
  });
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
