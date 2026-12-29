import { BACKEND_API_URL } from "@/lib/backend-fetch";
import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = BACKEND_API_URL;

const WEEKDAYS = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
const STATUS_TO_UI: Record<string, "PRESENT" | "LEAVE" | "ABSENT"> = {
  PRESENT: "PRESENT",
  LATE: "PRESENT",
  EXCUSED: "LEAVE",
  ABSENT: "ABSENT",
};
const STATUS_TO_V2: Record<string, "PRESENT" | "EXCUSED" | "ABSENT"> = {
  PRESENT: "PRESENT",
  LEAVE: "EXCUSED",
  ABSENT: "ABSENT",
};

async function fetchV2Array(path: string, headers: Record<string, string>): Promise<Array<Record<string, unknown>>> {
  const res = await fetch(`${BACKEND_URL}${path}`, { method: "GET", headers, cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json().catch(() => []);
  return Array.isArray(data) ? (data as Array<Record<string, unknown>>) : [];
}

function buildMonthDates(month: string): Array<{ date: string; weekday: string }> {
  const m = /^(\d{4})-(\d{2})$/.exec(month);
  if (!m) return [];
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const daysInMonth = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const out: Array<{ date: string; weekday: string }> = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(Date.UTC(y, mo - 1, d));
    out.push({
      date: `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
      weekday: WEEKDAYS[dt.getUTCDay()],
    });
  }
  return out;
}

async function handleStudentAttendanceWorkflow(
  req: NextRequest,
  joined: string,
  headers: Record<string, string>,
  rawBody?: string,
) {
  if (joined === "cohorts" && req.method === "GET") {
    const academicYearId = req.nextUrl.searchParams.get("academicYearId") || "";
    const [batches, schedules, students] = await Promise.all([
      fetchV2Array("/resources/batches", headers),
      fetchV2Array("/scheduling/schedules", headers),
      fetchV2Array("/users/students", headers),
    ]);
    const years = batches.map((b) => ({
      id: String(b.id),
      label: String(b.batchCode ?? b.id),
      batchSeries: null,
      isCurrent: true,
      startDate: b.startDate ? String(b.startDate).slice(0, 10) : undefined,
      endDate: b.endDate ? String(b.endDate).slice(0, 10) : undefined,
    }));
    const activeBatches = academicYearId
      ? batches.filter((b) => String(b.id) === academicYearId)
      : batches;
    const cohorts = activeBatches.map((b) => {
      const bId = String(b.id);
      const level = (b.level || {}) as Record<string, unknown>;
      const batchSchedules = schedules.filter((s) => String(s.batchId) === bId);
      const subjectIds = new Set(batchSchedules.map((s) => String(s.subjectId)));
      const enrolledStudents = students.filter((st) => {
        const enrs = Array.isArray(st.enrollments) ? (st.enrollments as Array<Record<string, unknown>>) : [];
        return enrs.some((e) => String(e.batchId) === bId && String(e.status || "ACTIVE") === "ACTIVE");
      });
      return {
        id: bId,
        classCode: String(b.batchCode ?? bId),
        title: String(b.batchCode ?? bId),
        room: null,
        studentCount: enrolledStudents.length,
        subjectCount: subjectIds.size,
        level: level.id ? { id: String(level.id), title: String(level.levelName ?? level.levelCode ?? "") } : null,
        academicYear: {
          id: bId,
          label: String(b.batchCode ?? bId),
          batchSeries: null,
          isCurrent: true,
        },
      };
    });
    return NextResponse.json({ years, cohorts });
  }

  if (joined === "attendance-workflow/month" && req.method === "GET") {
    const batchId = req.nextUrl.searchParams.get("classId") || "";
    const month = req.nextUrl.searchParams.get("month") || "";
    const [schedules, students, attRows] = await Promise.all([
      fetchV2Array(`/scheduling/schedules?batchId=${encodeURIComponent(batchId)}`, headers),
      fetchV2Array("/users/students", headers),
      fetchV2Array(`/scheduling/attendance/student?from=${encodeURIComponent(`${month}-01`)}&to=${encodeURIComponent(`${month}-31`)}`, headers),
    ]);
    const activeStudents = students.filter((st) => {
      const enrs = Array.isArray(st.enrollments) ? (st.enrollments as Array<Record<string, unknown>>) : [];
      return enrs.some((e) => String(e.batchId) === batchId && String(e.status || "ACTIVE") === "ACTIVE");
    });
    const attMap = new Map<string, "PRESENT" | "LEAVE" | "ABSENT">();
    const enteredSet = new Set<string>();
    for (const row of attRows) {
      const key = `${String(row.attendanceDate)}|${String(row.scheduleId)}|${String(row.studentId)}`;
      attMap.set(key, STATUS_TO_UI[String(row.status)] || "PRESENT");
      enteredSet.add(`${String(row.attendanceDate)}|${String(row.scheduleId)}`);
    }
    const dates = buildMonthDates(month);
    const days = dates
      .map(({ date, weekday }) => {
        const daySchedules = schedules.filter((s) => String(s.dayOfWeek || "").toUpperCase() === weekday);
        if (daySchedules.length === 0) return null;
        return {
          date,
          weekday,
          sessions: daySchedules.map((s) => {
            const sId = String(s.id);
            const subj = (s.subject || {}) as Record<string, unknown>;
            return {
              scheduleId: sId,
              courseId: s.subjectId ? String(s.subjectId) : null,
              date,
              startTime: String(s.startTime || ""),
              endTime: String(s.endTime || ""),
              subject: String(subj.subjectName ?? subj.subjectCode ?? "Subject"),
              majorsKey: "",
              combined: false,
              entered: enteredSet.has(`${date}|${sId}`),
              cancelled: false,
              roster: activeStudents.map((st) => {
                const u = (st.user || {}) as Record<string, unknown>;
                const stId = String(st.id);
                return {
                  studentId: stId,
                  name: String(u.name ?? st.studentCode ?? stId),
                  className: String(st.studentCode ?? ""),
                  status: attMap.get(`${date}|${sId}|${stId}`) || "PRESENT",
                };
              }),
            };
          }),
        };
      })
      .filter(Boolean);
    return NextResponse.json({ days });
  }

  if (joined === "attendance-workflow/live" && req.method === "GET") {
    const batchId = req.nextUrl.searchParams.get("classId") || "";
    const month = req.nextUrl.searchParams.get("month") || "ALL";
    const qs = month && month !== "ALL"
      ? `?from=${encodeURIComponent(`${month}-01`)}&to=${encodeURIComponent(`${month}-31`)}`
      : "";
    const [students, attRows] = await Promise.all([
      fetchV2Array("/users/students", headers),
      fetchV2Array(`/scheduling/attendance/student${qs}`, headers),
    ]);
    const activeStudents = students.filter((st) => {
      const enrs = Array.isArray(st.enrollments) ? (st.enrollments as Array<Record<string, unknown>>) : [];
      return enrs.some((e) => String(e.batchId) === batchId && String(e.status || "ACTIVE") === "ACTIVE");
    });
    const rows = activeStudents.map((st) => {
      const stId = String(st.id);
      const u = (st.user || {}) as Record<string, unknown>;
      const mine = attRows.filter((r) => {
        const sch = (r.schedule || {}) as Record<string, unknown>;
        return String(r.studentId) === stId && String(sch.batchId) === batchId;
      });
      const present = mine.filter((r) => r.status === "PRESENT" || r.status === "LATE").length;
      const leave = mine.filter((r) => r.status === "EXCUSED").length;
      const absent = mine.filter((r) => r.status === "ABSENT").length;
      const total = present + leave + absent;
      return {
        studentId: stId,
        name: String(u.name ?? st.studentCode ?? stId),
        total,
        present,
        leave,
        absent,
        presentPct: total > 0 ? present / total : null,
      };
    });
    const withData = rows.filter((r) => r.presentPct !== null);
    const avgPresentPct =
      withData.length > 0
        ? withData.reduce((sum, r) => sum + (r.presentPct ?? 0), 0) / withData.length
        : null;
    return NextResponse.json({ rows, totalStudents: rows.length, avgPresentPct });
  }

  if (joined === "attendance-workflow/month/save" && req.method === "POST") {
    const parsed = rawBody ? (JSON.parse(rawBody) as { sessions?: Array<{ scheduleId: string; date: string; action: string; entries: Array<{ studentId: string | number; status: string }> }> }) : {};
    const sessions = Array.isArray(parsed.sessions) ? parsed.sessions : [];
    let saved = 0;
    let absences = 0;
    let cancelled = 0;
    for (const s of sessions) {
      if (s.action === "cancel") {
        cancelled++;
        continue;
      }
      for (const entry of s.entries || []) {
        const status = STATUS_TO_V2[entry.status] || "PRESENT";
        if (status === "ABSENT") absences++;
        const res = await fetch(`${BACKEND_URL}/scheduling/attendance/student`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            studentId: String(entry.studentId),
            scheduleId: s.scheduleId,
            attendanceDate: s.date,
            status,
          }),
          cache: "no-store",
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({ message: "Failed to save attendance" }));
          return NextResponse.json(errData, { status: res.status });
        }
      }
      saved++;
    }
    return NextResponse.json({ saved, absences, cancelled });
  }

  return null;
}

async function handleYearSheet(batchId: string, headers: Record<string, string>) {
  const [batches, classRooms, subjects, schedules, students] = await Promise.all([
    fetchV2Array("/resources/batches", headers),
    fetchV2Array("/resources/classrooms", headers),
    fetchV2Array("/resources/subjects", headers),
    fetchV2Array(`/scheduling/schedules?batchId=${encodeURIComponent(batchId)}`, headers),
    fetchV2Array("/users/students", headers),
  ]);

  const batch = batches.find((b) => String(b.id) === batchId);
  if (!batch) {
    return NextResponse.json({ message: "Academic year / batch not found" }, { status: 404 });
  }

  const batchLevelId = String(batch.levelId || "");
  const batchCode = String(batch.batchCode ?? batch.id);
  const batchLevel = (batch.level || {}) as Record<string, unknown>;
  const levelTitle = batchLevel.levelName
    ? String(batchLevel.levelName)
    : batchLevel.levelCode
      ? String(batchLevel.levelCode)
      : null;

  const relevantSubjects = subjects.filter((s) => !batchLevelId || String(s.levelId) === batchLevelId);
  const subjectsCatalog = relevantSubjects.map((s) => ({
    id: String(s.id),
    courseCode: String(s.subjectCode ?? ""),
    title: String(s.subjectName ?? s.subjectCode ?? ""),
    levelTitle,
  }));

  const scheduleSubjectsMap = new Map<string, { courseId: string; courseCode: string; title: string }>();
  const scheduleClassIds = new Set<string>();
  for (const sch of schedules) {
    if (sch.classId) scheduleClassIds.add(String(sch.classId));
    const subj = (sch.subject || {}) as Record<string, unknown>;
    const subjId = String(sch.subjectId || subj.id || "");
    if (subjId && !scheduleSubjectsMap.has(subjId)) {
      scheduleSubjectsMap.set(subjId, {
        courseId: subjId,
        courseCode: String(subj.subjectCode ?? ""),
        title: String(subj.subjectName ?? subj.subjectCode ?? ""),
      });
    }
  }
  const batchSubjects = [...scheduleSubjectsMap.values()];

  const relevantRooms = classRooms.filter(
    (c) => String(c.levelId) === batchLevelId || scheduleClassIds.has(String(c.id)),
  );
  const primaryRoom = relevantRooms[0] ?? null;

  const rows: Array<Record<string, unknown>> = [];
  let rowIndex = 0;
  for (const st of students) {
    const enrs = Array.isArray(st.enrollments) ? (st.enrollments as Array<Record<string, unknown>>) : [];
    const enr = enrs.find((e) => String(e.batchId) === batchId);
    if (!enr) continue;

    rowIndex += 1;
    const u = (st.user || {}) as Record<string, unknown>;
    const parent = (st.parent || {}) as Record<string, unknown>;
    const parentUser = (parent.user || {}) as Record<string, unknown>;
    const rawStatus = String(enr.status || "ACTIVE").toUpperCase();
    const status = rawStatus === "ACTIVE" ? "ACTIVE" : "INACTIVE";

    rows.push({
      no: rowIndex,
      classNo: rowIndex,
      enrollmentId: String(enr.id ?? `${st.id}:${batchId}`),
      studentId: String(st.id),
      studentCode: String(st.studentCode ?? ""),
      studentName: String(u.name ?? st.studentCode ?? ""),
      classId: primaryRoom ? String(primaryRoom.id) : null,
      classCode: primaryRoom ? String(primaryRoom.classCode ?? "") : batchCode,
      classTitle: primaryRoom ? String(primaryRoom.classCode ?? batchCode) : batchCode,
      classSortOrder: 0,
      seatNo: null,
      subjects: batchSubjects,
      subjectHistory: [],
      address: String(st.address ?? ""),
      remark: "",
      guardianName: String(parentUser.name ?? ""),
      guardianPhone: String(parentUser.phoneNumber ?? ""),
      status,
      statusChangedAt: null,
      statusReason: null,
      statusChangedBy: null,
      inactiveAt: null,
      leftAt: null,
    });
  }

  const activeCount = rows.filter((r) => r.status === "ACTIVE").length;
  const frozenCount = rows.filter((r) => r.status === "FROZEN").length;
  const inactiveCount = rows.filter((r) => r.status === "INACTIVE").length;

  const classes = (relevantRooms.length > 0 ? relevantRooms : [{ id: `unassigned:${batchCode}`, classCode: batchCode }]).map(
    (c, idx) => {
      const cId = String(c.id);
      const classRows = rows.filter((r) => (r.classId || `unassigned:${r.classTitle}`) === cId);
      return {
        id: cId,
        classCode: String(c.classCode ?? batchCode),
        title: String(c.classCode ?? batchCode),
        deliveryMode: "ONSITE",
        sortOrder: idx,
        total: classRows.length,
        active: classRows.filter((r) => r.status === "ACTIVE").length,
        frozen: classRows.filter((r) => r.status === "FROZEN").length,
        inactive: classRows.filter((r) => r.status === "INACTIVE").length,
      };
    },
  );

  const bySubject = batchSubjects.map((s) => ({
    courseId: s.courseId,
    courseCode: s.courseCode,
    title: s.title,
    activeCount,
    totalCount: rows.length,
  }));

  return NextResponse.json({
    academicYear: {
      id: String(batch.id),
      label: batchCode,
      batchSeries: null,
      startDate: batch.startDate ? String(batch.startDate) : "",
      endDate: batch.endDate ? String(batch.endDate) : "",
      isCurrent: true,
      isClosed: false,
      closedAt: null,
      closedBy: null,
      closeReason: null,
      dateWarnings: [],
    },
    classes,
    subjectsCatalog,
    dashboard: {
      totalStudents: rows.length,
      activeStudents: activeCount,
      frozenStudents: frozenCount,
      inactiveStudents: inactiveCount,
      byClass: classes,
      bySubject,
    },
    rows,
  });
}

async function proxy(req: NextRequest, segments: string[]) {
  const token = await getAccessToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (req.method !== "GET" && req.method !== "DELETE") {
    headers["Content-Type"] = "application/json";
  }

  const joined = segments.join("/");
  const qs = req.nextUrl.search || "";
  let body =
    req.method === "GET" || req.method === "DELETE" ? undefined : await req.text();

  // Data Imports removed from v2 SSOT schema
  if (joined.startsWith("import-batches")) {
    return NextResponse.json({ items: [], total: 0, page: 1, limit: 20 });
  }

  if (segments[0] === "years" && segments.length === 3 && segments[2] === "sheet" && req.method === "GET") {
    return handleYearSheet(segments[1], headers);
  }

  const workflowResp = await handleStudentAttendanceWorkflow(req, joined, headers, body);
  if (workflowResp) return workflowResp;

  let targetPath = `/resources/${segments.map(encodeURIComponent).join("/")}`;
  const isYearsRoute =
    joined === "years" || joined.startsWith("years/") || joined.startsWith("academic-years");

  if (joined === "teachers/overview") {
    targetPath = "/resources/teachers";
  } else if (isYearsRoute) {
    targetPath =
      segments.length === 2 && (req.method === "PATCH" || req.method === "DELETE")
        ? `/resources/batches/${encodeURIComponent(segments[1])}`
        : "/resources/batches";
  } else if (joined.startsWith("calendar")) {
    targetPath = "/resources/calendars";
  }

  try {
    // Translate v1 POST/PATCH /academics/years payload -> v2 /resources/batches payload
    if (isYearsRoute && (req.method === "POST" || req.method === "PATCH") && body) {
      const parsed = JSON.parse(body) as Record<string, unknown>;
      if (!parsed.batchCode) {
        const label = String(parsed.label || "").trim();
        const series = String(parsed.batchSeries || "").trim();
        const batchCode = label ? (series && !label.includes(series) ? `${label}-${series}` : label) : undefined;

        if (req.method === "POST") {
          let levelId = typeof parsed.levelId === "string" ? parsed.levelId : "";
          if (!levelId) {
            const lvRes = await fetch(`${BACKEND_URL}/resources/levels`, {
              method: "GET",
              headers,
              cache: "no-store",
            });
            const levels = (await lvRes.json().catch(() => [])) as Array<{ id?: string }>;
            levelId = Array.isArray(levels) && levels[0]?.id ? String(levels[0].id) : "";
          }
          if (!levelId) {
            return NextResponse.json(
              { message: "Create at least one Level first before saving a Batch/Year." },
              { status: 400 },
            );
          }
          body = JSON.stringify({
            batchCode: batchCode || "",
            levelId,
            startDate: parsed.startDate,
            endDate: parsed.endDate,
          });
        } else {
          body = JSON.stringify({
            ...(batchCode ? { batchCode } : {}),
            ...(typeof parsed.levelId === "string" && parsed.levelId ? { levelId: parsed.levelId } : {}),
            ...(parsed.startDate ? { startDate: parsed.startDate } : {}),
            ...(parsed.endDate ? { endDate: parsed.endDate } : {}),
          });
        }
      }
    }

    const res = await fetch(`${BACKEND_URL}${targetPath}${qs}`, {
      method: req.method,
      headers,
      body: body || undefined,
      cache: "no-store",
    });

    if (res.status === 204) return new NextResponse(null, { status: 204 });
    const data = await res.json().catch(() => ({}));

    // Shape v2 Batch[] into v1 Year[] so the original UI renders without changes
    if (isYearsRoute && req.method === "GET" && res.ok && Array.isArray(data)) {
      return NextResponse.json(
        data.map((b: Record<string, unknown>) => ({
          id: b.id,
          label: b.batchCode,
          batchCode: b.batchCode,
          batchSeries: null,
          levelId: b.levelId,
          level: b.level ?? null,
          startDate: b.startDate,
          endDate: b.endDate,
          isCurrent: true,
          isClosed: false,
          terms: [],
          classes: [],
        })),
      );
    }

    if (joined === "teachers/overview" && res.ok && Array.isArray(data)) {
      const schedules = await fetchV2Array("/scheduling/schedules", headers);
      return NextResponse.json({
        teachers: data.map((t: Record<string, unknown>) => {
          const user = (t.user as Record<string, unknown>) || {};
          const tId = String(t.id);
          const mySchedules = schedules.filter((s) => String(s.teacherId) === tId);
          const cohorts = [
            ...new Set(
              mySchedules
                .map((s) => {
                  const batch = (s.batch || {}) as Record<string, unknown>;
                  return String(batch.batchCode ?? "");
                })
                .filter(Boolean),
            ),
          ];
          const subjects = [
            ...new Set(
              mySchedules
                .map((s) => {
                  const subj = (s.subject || {}) as Record<string, unknown>;
                  return String(subj.subjectName ?? subj.subjectCode ?? "");
                })
                .filter(Boolean),
            ),
          ];
          return {
            id: t.id,
            teacherCode: t.teacherCode,
            fullName: user.name || t.teacherCode,
            name: user.name || t.teacherCode,
            email: user.email || "",
            phone: user.phoneNumber || "",
            cohorts,
            subjects,
            weeklySlotCount: mySchedules.length,
            classes: [],
            sessions: [],
          };
        }),
        items: data,
        total: data.length,
      });
    }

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
export async function PUT(req: NextRequest, { params }: Ctx) {
  return proxy(req, (await params).path || []);
}
export async function PATCH(req: NextRequest, { params }: Ctx) {
  return proxy(req, (await params).path || []);
}
export async function DELETE(req: NextRequest, { params }: Ctx) {
  return proxy(req, (await params).path || []);
}
