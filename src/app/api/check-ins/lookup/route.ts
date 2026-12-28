import { NextResponse } from "next/server";
import { BACKEND_URL, getBackendHeaders } from "@/lib/checkin-proxy";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const checkInToken = body.check_in_token?.trim();
    const uniqueCode = body.unique_code?.trim();
    const headers = await getBackendHeaders(true);

    const res = await fetch(`${BACKEND_URL}/attendance/pending`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        check_in_token: checkInToken || undefined,
        unique_code: uniqueCode || undefined,
      }),
      cache: "no-store",
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = Array.isArray(data?.message)
        ? data.message.join(", ")
        : data?.message || data?.error || "Student not found.";
      return NextResponse.json({ error: msg }, { status: res.status });
    }

    const student = data.student || data;
    return NextResponse.json({
      id: student.id,
      name: student.name,
      unique_code: student.uniqueCode || student.unique_code,
      class_name: student.className || student.class_name || null,
      checked_in_today: Boolean(data.alreadyCheckedIn || data.checked_in_today),
    });
  } catch {
    return NextResponse.json(
      { error: "Cannot reach Hinthar Core Backend on port 3001." },
      { status: 502 }
    );
  }
}
