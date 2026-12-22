import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend-fetch";

export async function GET() {
  const res = await backendFetch("/users/parents");
  const data = await res.json().catch(() => []);
  if (!res.ok) return NextResponse.json([], { status: 200 });
  const mapped = (Array.isArray(data) ? data : []).map((p: Record<string, unknown>) => {
    const user = (p.user || {}) as Record<string, unknown>;
    return {
      ...p,
      name: user.name ?? "",
      email: user.email ?? null,
      phone: user.phoneNumber ?? null,
    };
  });
  return NextResponse.json(mapped, { status: 200 });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const res = await backendFetch("/users/parents", {
    method: "POST",
    body: JSON.stringify({
      name: body.name,
      username: body.username ?? String(body.email || "").split("@")[0],
      email: body.email,
      password: body.password || "Hinthar@123",
      phoneNumber: body.phoneNumber ?? body.phone,
    }),
  });
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
