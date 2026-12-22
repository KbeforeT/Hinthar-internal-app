import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend-fetch";

export async function GET() {
  const res = await backendFetch("/resources/teachers");
  if (!res.ok) return NextResponse.json({ teachers: [] }, { status: 200 });
  const data = await res.json().catch(() => []);
  const teachers = (Array.isArray(data) ? data : []).map((t: Record<string, unknown>) => {
    const user = (t.user || {}) as Record<string, unknown>;
    return {
      ...t,
      fullName: user.name ?? t.teacherCode,
      name: user.name ?? t.teacherCode,
      email: user.email ?? null,
      phone: user.phoneNumber ?? null,
    };
  });
  return NextResponse.json({ teachers }, { status: 200 });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const res = await backendFetch("/resources/teachers", {
    method: "POST",
    body: JSON.stringify({
      teacherCode: body.teacherCode,
      name: body.name ?? body.fullName,
      username: body.username ?? String(body.teacherCode || "").toLowerCase(),
      email: body.email,
      password: body.password || "Hinthar@123",
      phoneNumber: body.phoneNumber ?? body.phone,
    }),
  });
  const data = await res.json().catch(() => ({ message: "Invalid backend response" }));
  return NextResponse.json(data, { status: res.status });
}
