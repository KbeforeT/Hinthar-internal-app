import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = (
  process.env.BACKEND_V2_URL ||
  process.env.BACKEND_API_URL?.replace(/\/api\/v1\/?$/, "") ||
  "http://127.0.0.1:3001"
).replace(/\/$/, "");

async function v2Get(path: string, headers: Record<string, string>) {
  const res = await fetch(`${BACKEND_URL}${path}`, {
    method: "GET",
    headers,
    cache: "no-store",
  });
  if (!res.ok) return [];
  const data = await res.json().catch(() => []);
  return Array.isArray(data) ? data : data?.items ?? data?.data ?? [];
}

async function proxy(req: NextRequest, segments: string[]) {
  const token = await getAccessToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const joined = segments.join("/");
  const qs = req.nextUrl.search || "";

  try {
    if (joined === "meta") {
      const [teachers, levels, batches, classRooms] = await Promise.all([
        v2Get("/resources/teachers", headers),
        v2Get("/resources/levels", headers),
        v2Get("/resources/batches", headers),
        v2Get("/resources/classrooms", headers),
      ]);
      return NextResponse.json({
        teachers: teachers.map((t: Record<string, unknown>) => {
          const user = (t.user as Record<string, unknown>) || {};
          return {
            id: t.id,
            teacherCode: t.teacherCode,
            fullName: user.name || t.teacherCode,
            name: user.name || t.teacherCode,
          };
        }),
        levels: levels.map((l: Record<string, unknown>) => ({
          id: l.id,
          levelCode: l.levelCode,
          title: l.levelName || l.levelCode,
        })),
        academicYears: batches.map((b: Record<string, unknown>) => ({
          id: b.id,
          label: b.batchCode,
          startDate: b.startDate,
          endDate: b.endDate,
        })),
        classes: classRooms.map((c: Record<string, unknown>) => ({
          id: c.id,
          classCode: c.classCode,
          title: c.classCode,
          levelId: c.levelId,
        })),
      });
    }

    const res = await fetch(`${BACKEND_URL}/payroll/teaching-hours${qs}`, {
      method: "GET",
      headers,
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "Cannot reach backend service" }, { status: 502 });
  }
}

type Ctx = { params: Promise<{ path: string[] }> };
export async function GET(req: NextRequest, { params }: Ctx) {
  return proxy(req, (await params).path || []);
}
