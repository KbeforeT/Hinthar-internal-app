import { BACKEND_API_URL } from "@/lib/backend-fetch";
import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = BACKEND_API_URL;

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
    if (!res.ok) {
      return NextResponse.json(data, { status: res.status });
    }

    const teachersRaw = Array.isArray(data?.teachers) ? data.teachers : [];
    const fmtHours = (h: number) => `${Number(h.toFixed(2))}h`;
    const levelTotals = new Map<string, { levelId: string; levelTitle: string; sessions: number; hours: number }>();
    let totalHours = 0;

    const teachers = teachersRaw.map((t: Record<string, unknown>) => {
      const byLevelObj = (t.byLevel || {}) as Record<string, { levelCode?: string; sessions?: number; hours?: number }>;
      const hoursByLevel = Object.entries(byLevelObj).map(([levelId, b]) => {
        const sessions = Number(b.sessions || 0);
        const hours = Number(b.hours || 0);
        const levelTitle = b.levelCode || levelId;
        const agg = levelTotals.get(levelId) ?? { levelId, levelTitle, sessions: 0, hours: 0 };
        agg.sessions += sessions;
        agg.hours += hours;
        levelTotals.set(levelId, agg);
        return {
          levelId,
          levelTitle,
          sessions,
          minutes: Math.round(hours * 60),
          hours,
          hoursLabel: fmtHours(hours),
        };
      });
      const tHours = Number(t.totalHours || 0);
      totalHours += tHours;
      return {
        teacherId: String(t.teacherId || ""),
        teacherCode: null,
        teacherName: String(t.teacherName || ""),
        sessions: Number(t.totalSessions || 0),
        records: Number(t.totalSessions || 0),
        classCount: 0,
        tableCount: 0,
        minutes: Math.round(tHours * 60),
        hours: tHours,
        hoursLabel: fmtHours(tHours),
        hoursByLevel,
        classes: [],
      };
    });

    const hoursByLevelSummary = [...levelTotals.values()].map((l) => ({
      levelId: l.levelId,
      levelTitle: l.levelTitle,
      sessions: l.sessions,
      minutes: Math.round(l.hours * 60),
      hours: l.hours,
      hoursLabel: fmtHours(l.hours),
    }));

    const win = (data?.window || {}) as { from?: string; to?: string; mode?: string };
    return NextResponse.json({
      window: {
        month: req.nextUrl.searchParams.get("month"),
        monthMode: win.mode === "CUTOFF_26_25" ? "CUTOFF_26_25" : "CALENDAR",
        from: String(win.from || ""),
        to: String(win.to || ""),
      },
      summary: {
        from: String(win.from || ""),
        to: String(win.to || ""),
        totalSessions: Number(data?.deduplicatedSessionCount || 0),
        totalRecords: Number(data?.rawCount || 0),
        totalMinutes: Math.round(totalHours * 60),
        totalHours,
        totalHoursLabel: fmtHours(totalHours),
        teacherCount: teachers.length,
        classCount: 0,
        subjectCount: 0,
        absentSessions: 0,
        leaveSessions: 0,
        uncountedSessions: 0,
        hoursByLevel: hoursByLevelSummary,
      },
      teachers,
      appendix: [],
    });
  } catch {
    return NextResponse.json({ message: "Cannot reach backend service" }, { status: 502 });
  }
}

type Ctx = { params: Promise<{ path: string[] }> };
export async function GET(req: NextRequest, { params }: Ctx) {
  return proxy(req, (await params).path || []);
}
