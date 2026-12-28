import { BACKEND_API_URL } from "@/lib/backend-fetch";
import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = BACKEND_API_URL;

function toText(v: unknown): string {
  if (typeof v === "string") return v.trim();
  if (typeof v === "number") return String(v);
  if (v && typeof v === "object") {
    const obj = v as Record<string, unknown>;
    for (const k of ["title", "name", "label", "code"]) {
      if (typeof obj[k] === "string" && obj[k].trim()) return obj[k].trim();
    }
  }
  return "";
}

function extractArray(payload: unknown, keys: string[]): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    return payload.filter(
      (item): item is Record<string, unknown> => Boolean(item && typeof item === "object")
    );
  }
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of keys) {
      if (Array.isArray(obj[key])) {
        return (obj[key] as unknown[]).filter(
          (item): item is Record<string, unknown> => Boolean(item && typeof item === "object")
        );
      }
    }
  }
  return [];
}

export async function GET(req: NextRequest) {
  try {
    const token = await getAccessToken();
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;

    const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();

    let studentsPayload: unknown = null;
    let lastStatus = 502;
    for (const path of ["/student-management", "/students"]) {
      const res = await fetch(`${BACKEND_URL}${path}`, {
        method: "GET",
        headers,
        cache: "no-store",
      });
      lastStatus = res.status;
      if (res.ok) {
        studentsPayload = await res.json().catch(() => ({}));
        break;
      }
      if (res.status !== 404) {
        const errData = await res.json().catch(() => ({}));
        return NextResponse.json(errData, { status: res.status });
      }
    }

    if (!studentsPayload) {
      return NextResponse.json(
        { message: "Could not load students from student service" },
        { status: lastStatus === 502 ? 502 : lastStatus }
      );
    }

    const classesRes = await fetch(`${BACKEND_URL}/classes`, {
      method: "GET",
      headers,
      cache: "no-store",
    }).catch(() => null);

    const classesJson = classesRes && classesRes.ok ? await classesRes.json().catch(() => ({})) : {};
    const classes = extractArray(classesJson, ["classes", "results", "data", "items"]);
    const rawStudents = extractArray(studentsPayload, ["students", "results", "data", "items"]);

    const enriched = rawStudents.map((s) => {
      const studentCode =
        toText(s.uniqueCode) || toText(s.student_id) || toText(s.studentCode) || toText(s.id);
      const name = toText(s.full_name) || toText(s.name) || toText(s.fullName) || studentCode;
      const rawClassText =
        toText(s.className) || toText(s.class_name) || toText(s.classTitle) || toText(s.class);
      const rawClassId =
        toText(s.classId) ||
        toText(s.class_id) ||
        toText(s.cohortId) ||
        toText(s.cohort_id) ||
        (typeof s.class === "object" && s.class !== null
          ? toText((s.class as Record<string, unknown>).id)
          : "");

      const matchedClass = classes.find((c) => {
        const cId = toText(c.id);
        const cCode = toText(c.classCode ?? c.class_code ?? c.code).toLowerCase();
        const cTitle = toText(c.title ?? c.name).toLowerCase();
        return (
          (rawClassId !== "" && cId === rawClassId) ||
          (rawClassText !== "" &&
            (cTitle === rawClassText.toLowerCase() ||
              (cCode !== "" && cCode === rawClassText.toLowerCase())))
        );
      });

      const cohortTitle =
        toText(matchedClass?.title ?? matchedClass?.name) || rawClassText || "-";
      const level =
        toText(matchedClass?.level) ||
        toText(matchedClass?.levelTitle) ||
        toText(matchedClass?.level_name) ||
        toText(s.levelTitle) ||
        toText(s.level_name) ||
        toText(s.level) ||
        "-";
      const qrToken =
        toText(s.qrToken) ||
        toText(s.checkInToken) ||
        toText(s.qrCodeData) ||
        toText(s.qrCode) ||
        studentCode;
      const status = toText(s.accountStatus) || toText(s.status) || "ACTIVE";

      return {
        id: s.id,
        studentCode,
        name,
        level,
        cohort: cohortTitle,
        qrToken,
        status,
        raw: s,
      };
    });

    const filtered = q
      ? enriched.filter(
          (item) =>
            item.studentCode.toLowerCase().includes(q) ||
            item.name.toLowerCase().includes(q) ||
            item.cohort.toLowerCase().includes(q) ||
            item.qrToken.toLowerCase().includes(q)
        )
      : enriched;

    return NextResponse.json({ students: filtered, count: filtered.length }, { status: 200 });
  } catch {
    return NextResponse.json(
      { message: "Cannot reach student service backend on port 3001" },
      { status: 502 }
    );
  }
}