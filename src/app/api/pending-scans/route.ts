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
  const body = await req.json().catch(() => ({}));
  const qrCode = String(body.qrCode ?? body.check_in_token ?? body.checkInToken ?? "").trim();
  const campusId = String(body.campusId ?? "").trim();
  const checkinDate = String(
    body.checkinDate ?? body.date ?? new Date().toISOString().slice(0, 10)
  ).trim();

  if (!qrCode || !campusId || !checkinDate) {
    return NextResponse.json(
      { error: "qrCode, campusId, and checkinDate are required." },
      { status: 400 }
    );
  }

  const res = await backendFetch("/checkin/scan", {
    method: "POST",
    body: JSON.stringify({ qrCode, campusId, checkinDate }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data?.message)
      ? data.message.join(", ")
      : data?.message || data?.error || "Scan failed.";
    return NextResponse.json({ error: msg }, { status: res.status });
  }
  return NextResponse.json(data, { status: res.status });
}
