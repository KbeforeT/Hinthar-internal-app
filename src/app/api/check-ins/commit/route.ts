import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend-fetch";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const id = String(body.checkInId ?? body.id ?? "").trim();
  if (!id) {
    return NextResponse.json({ error: "checkInId is required" }, { status: 400 });
  }
  const res = await backendFetch(`/checkin/${encodeURIComponent(id)}/confirm`, {
    method: "PATCH",
  });
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
