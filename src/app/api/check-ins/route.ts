import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend-fetch";

export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("date");
  const qs = date ? `?date=${encodeURIComponent(date)}` : "";
  const res = await backendFetch(`/checkin${qs}`);
  const data = await res.json().catch(() => []);
  if (!res.ok) return NextResponse.json([], { status: res.status });
  return NextResponse.json(data, { status: 200 });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const res = await backendFetch("/checkin/scan", {
    method: "POST",
    body: JSON.stringify({
      qrCode: body.qrCode ?? body.check_in_token ?? body.checkInToken,
      campusId: body.campusId,
      checkinDate: body.checkinDate ?? body.date ?? new Date().toISOString().slice(0, 10),
    }),
  });
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
