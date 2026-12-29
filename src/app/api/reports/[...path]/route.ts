import { BACKEND_API_URL } from "@/lib/backend-fetch";
import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = BACKEND_API_URL;

function yangonDay(offsetDays = 0): string {
  const now = new Date(Date.now() + 6.5 * 60 * 60 * 1000 + offsetDays * 86_400_000);
  return now.toISOString().slice(0, 10);
}

async function handleWeeklyAbsenceAlert(
  req: NextRequest,
  headers: Record<string, string>,
) {
  const daysRaw = Number(req.nextUrl.searchParams.get("days") || 7);
  const minRaw = Number(req.nextUrl.searchParams.get("minAbsentDays") || 3);
  const days = Number.isFinite(daysRaw) ? Math.max(1, Math.min(90, Math.floor(daysRaw))) : 7;
  const minAbsentDays = Number.isFinite(minRaw) ? Math.max(1, Math.min(30, Math.floor(minRaw))) : 3;

  const to = yangonDay(0);
  const from = yangonDay(-(days - 1));

  try {
    const [attRes, stuRes] = await Promise.all([
      fetch(`${BACKEND_URL}/scheduling/attendance/student?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, {
        method: "GET",
        headers,
        cache: "no-store",
      }),
      fetch(`${BACKEND_URL}/users/students`, {
        method: "GET",
        headers,
        cache: "no-store",
      }),
    ]);

    const attRows = attRes.ok ? await attRes.json().catch(() => []) : [];
    const students = stuRes.ok ? await stuRes.json().catch(() => []) : [];

    const studentMap = new Map<string, Record<string, unknown>>();
    if (Array.isArray(students)) {
      for (const s of students) {
        if (s && typeof s === "object" && "id" in s) {
          studentMap.set(String((s as { id: unknown }).id), s as Record<string, unknown>);
        }
      }
    }

    const grouped = new Map<
      string,
      {
        studentId: string;
        uniqueCode: string;
        name: string;
        classLabel: string;
        parentName: string | null;
        parentPhone: string | null;
        dates: Set<string>;
        absentSessionCount: number;
      }
    >();

    if (Array.isArray(attRows)) {
      for (const row of attRows as Array<Record<string, unknown>>) {
        if (String(row.status || "").toUpperCase() !== "ABSENT") continue;
        const sid = String(row.studentId || "");
        if (!sid) continue;

        const stu = studentMap.get(sid);
        const rowStu = (row.student || {}) as Record<string, unknown>;
        const stuUser = ((stu?.user || rowStu.user || {}) as Record<string, unknown>);
        const parent = (stu?.parent || {}) as Record<string, unknown>;
        const parentUser = (parent.user || {}) as Record<string, unknown>;
        const schedule = (row.schedule || {}) as Record<string, unknown>;
        const batch = (schedule.batch || {}) as Record<string, unknown>;
        const classRoom = (schedule.classRoom || {}) as Record<string, unknown>;

        let entry = grouped.get(sid);
        if (!entry) {
          entry = {
            studentId: sid,
            uniqueCode: String(stu?.studentCode ?? rowStu.studentCode ?? sid),
            name: String(stuUser.name ?? stu?.studentCode ?? sid),
            classLabel: String(classRoom.classCode ?? batch.batchCode ?? "-"),
            parentName: parentUser.name ? String(parentUser.name) : null,
            parentPhone: parentUser.phoneNumber ? String(parentUser.phoneNumber) : null,
            dates: new Set<string>(),
            absentSessionCount: 0,
          };
          grouped.set(sid, entry);
        }

        const dt = String(row.attendanceDate || "").slice(0, 10);
        if (dt) entry.dates.add(dt);
        entry.absentSessionCount += 1;
      }
    }

    const alerts = [...grouped.values()]
      .filter((g) => g.dates.size >= minAbsentDays)
      .sort((a, b) => b.dates.size - a.dates.size || b.absentSessionCount - a.absentSessionCount)
      .map((g) => {
        const absentDates = [...g.dates].sort();
        return {
          studentId: g.studentId,
          uniqueCode: g.uniqueCode,
          name: g.name,
          classLabel: g.classLabel,
          parentName: g.parentName,
          parentPhone: g.parentPhone,
          absentDayCount: absentDates.length,
          absentSessionCount: g.absentSessionCount,
          absentDates,
        };
      });

    return NextResponse.json({
      generatedAt: new Date().toISOString(),
      window: { from, to, days, minAbsentDays },
      count: alerts.length,
      alerts,
    });
  } catch {
    return NextResponse.json({
      generatedAt: new Date().toISOString(),
      window: { from, to, days, minAbsentDays },
      count: 0,
      alerts: [],
    });
  }
}

async function proxy(req: NextRequest, segments: string[]) {
  const token = await getAccessToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (req.method !== "GET") {
    headers["Content-Type"] = "application/json";
  }

  const joined = segments.join("/");
  const qs = req.nextUrl.search || "";

  if (joined === "absences/weekly-alert") {
    return handleWeeklyAbsenceAlert(req, headers);
  }

  const body = req.method === "GET" ? undefined : await req.text();

  try {
    const res = await fetch(`${BACKEND_URL}/attendance/${joined}${qs}`, {
      method: req.method,
      headers,
      body: body || undefined,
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
export async function POST(req: NextRequest, { params }: Ctx) {
  return proxy(req, (await params).path || []);
}
