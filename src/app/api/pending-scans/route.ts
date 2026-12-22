import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend-fetch";

export async function GET() {
  const res = await backendFetch("/checkin?status=PENDING");
  const data = await res.json().catch(() => []);
  if (!res.ok) return NextResponse.json({ pending: [] }, { status: 200 });
  const pending = (Array.isArray(data) ? data : []).map((row: Record<string, unknown>) => {
    const student = (row.student || {}) as Record<string, unknown>;
    const user = (student.user || {}) as Record<string, unknown>;
    return {
      id: row.id,
      studentId: student.id,
      studentName: user.name ?? "",
      studentCode: student.studentCode ?? "",
      checkInType: "qr",
      scannedAt: row.scanTime,
    };
  });
  return NextResponse.json({ pending }, { status: 200 });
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
