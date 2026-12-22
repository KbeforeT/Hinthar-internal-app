import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend-fetch";

export async function GET(req: NextRequest) {
  const qs = req.nextUrl.search || "";
  const res = await backendFetch(`/scheduling/schedules${qs}`);
  const data = await res.json().catch(() => []);
  if (!res.ok) return NextResponse.json([], { status: res.status });
  return NextResponse.json(data, { status: 200 });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const res = await backendFetch("/scheduling/schedules", {
    method: "POST",
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
