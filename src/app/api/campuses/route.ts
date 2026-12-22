import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend-fetch";

export async function GET() {
  const res = await backendFetch("/users/campuses");
  const data = await res.json().catch(() => []);
  if (!res.ok) return NextResponse.json([], { status: res.status });
  const mapped = (Array.isArray(data) ? data : []).map((c: Record<string, unknown>) => ({
    ...c,
    name: c.campusName ?? c.name,
  }));
  return NextResponse.json(mapped, { status: 200 });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const res = await backendFetch("/users/campuses", {
    method: "POST",
    body: JSON.stringify({
      campusName: body.campusName ?? body.name,
      address: body.address,
    }),
  });
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
