import { NextRequest, NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend-fetch";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const res = await backendFetch("/users/students");
    if (!res.ok) {
      return NextResponse.json({ message: "Failed to load student QR." }, { status: res.status });
    }
    const students = (await res.json().catch(() => [])) as Array<Record<string, unknown>>;
    const student = Array.isArray(students)
      ? students.find((s) => String(s.id) === id || String(s.studentCode) === id)
      : undefined;

    if (!student) {
      return NextResponse.json({ message: "Student not found." }, { status: 404 });
    }

    const qrCode = String(student.qrCode ?? "");
    return NextResponse.json({
      id: student.id,
      studentCode: student.studentCode,
      qrCode,
      qrCodeData: qrCode,
      checkInToken: qrCode,
    });
  } catch {
    return NextResponse.json({ message: "Cannot reach backend on port 3001" }, { status: 502 });
  }
}
