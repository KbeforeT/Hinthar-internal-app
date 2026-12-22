import { NextResponse } from "next/server";
import { backendFetch } from "@/lib/backend-fetch";

export async function GET() {
  const res = await backendFetch("/users/students");
  const data = await res.json().catch(() => []);
  if (!res.ok) return NextResponse.json([], { status: 200 });
  const mapped = (Array.isArray(data) ? data : []).map((s: Record<string, unknown>) => {
    const user = (s.user || {}) as Record<string, unknown>;
    const parent = (s.parent || {}) as Record<string, unknown>;
    const parentUser = (parent.user || {}) as Record<string, unknown>;
    const enrollments = Array.isArray(s.enrollments) ? (s.enrollments as Array<Record<string, unknown>>) : [];
    const latest = enrollments[0];
    const latestLevel = (latest?.level || {}) as Record<string, unknown>;
    const latestBatch = (latest?.batch || {}) as Record<string, unknown>;
    const latestMajor = (latest?.major || {}) as Record<string, unknown>;
    return {
      ...s,
      uniqueCode: s.studentCode,
      name: user.name ?? "",
      email: user.email ?? null,
      phone: user.phoneNumber ?? null,
      checkInToken: s.qrCode,
      academicYear: latestBatch.batchCode ?? null,
      className: latestLevel.levelName ?? null,
      majorName: latestMajor.majorName ?? null,
      parent: s.parent
        ? {
            id: parent.id,
            name: parentUser.name ?? "",
            phone: parentUser.phoneNumber ?? null,
          }
        : null,
    };
  });
  return NextResponse.json(mapped, { status: 200 });
}
