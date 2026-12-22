import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend-fetch";

export async function GET() {
  const res = await backendFetch("/users");
  const data = await res.json().catch(() => []);
  if (!res.ok) return NextResponse.json([], { status: res.status });
  return NextResponse.json(data, { status: 200 });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const res = await backendFetch("/users/staff", {
    method: "POST",
    body: JSON.stringify({
      role: body.role,
      name: body.name ?? body.fullName,
      username: body.username ?? String(body.email || "").split("@")[0],
      email: body.email,
      password: body.password,
      phoneNumber: body.phoneNumber ?? body.phone,
    }),
  });
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
