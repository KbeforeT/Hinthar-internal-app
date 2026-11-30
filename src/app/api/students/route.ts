import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = process.env.BACKEND_API_URL || "http://127.0.0.1:8000/api/v1";

function buildHeaders(accessToken: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  return headers;
}

export async function GET() {
  const accessToken = await getAccessToken();
  const headers = buildHeaders(accessToken);

  try {
    const [mgmtRes, metaRes] = await Promise.all([
      fetch(`${BACKEND_URL}/student-management`, { cache: "no-store", headers }),
      fetch(`${BACKEND_URL}/student-management/meta`, { cache: "no-store", headers }),
    ]);

    let studentsData: unknown = [];
    if (mgmtRes.ok) {
      studentsData = await mgmtRes.json().catch(() => []);
    } else if (mgmtRes.status === 404) {
      const fallbackRes = await fetch(`${BACKEND_URL}/students`, { cache: "no-store", headers });
      if (fallbackRes.ok) {
        studentsData = await fallbackRes.json().catch(() => []);
      }
    }

    const students = Array.isArray(studentsData)
      ? studentsData
      : Array.isArray((studentsData as { students?: unknown[] })?.students)
        ? (studentsData as { students: unknown[] }).students
        : Array.isArray((studentsData as { results?: unknown[] })?.results)
          ? (studentsData as { results: unknown[] }).results
          : [];

    const meta = metaRes.ok
      ? await metaRes.json().catch(() => ({
          levels: [],
          majors: [],
          courses: [],
          classes: [],
          parents: [],
        }))
      : {
          levels: [],
          majors: [],
          courses: [],
          classes: [],
          parents: [],
        };

    return NextResponse.json({ students, meta }, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        students: [],
        meta: { levels: [], majors: [], courses: [], classes: [], parents: [] },
      },
      { status: 200 }
    );
  }
}

export async function POST(req: NextRequest) {
  const accessToken = await getAccessToken();
  const headers = buildHeaders(accessToken);

  try {
    const body = await req.json();
    let res = await fetch(`${BACKEND_URL}/student-management`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });

    if (res.status === 404) {
      res = await fetch(`${BACKEND_URL}/students`, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      });
    }

    const data = await res.json().catch(() => ({ message: "Invalid backend response" }));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { message: "Cannot reach backend on port 8000" },
      { status: 502 }
    );
  }
}