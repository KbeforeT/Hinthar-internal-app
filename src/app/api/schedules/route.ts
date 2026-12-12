import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = process.env.BACKEND_API_URL || "http://127.0.0.1:8000/api/v1";

function authHeaders(token: string | null): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export async function GET(req: NextRequest) {
  const token = await getAccessToken();
  const headers = authHeaders(token);
  const { searchParams } = new URL(req.url);
  const day = searchParams.get("dayOfWeek");
  const status = searchParams.get("status");
  const qs = new URLSearchParams();
  if (day) qs.set("dayOfWeek", day);
  if (status) qs.set("status", status);
  const query = qs.toString();
  const url = query ? `${BACKEND_URL}/schedules?${query}` : `${BACKEND_URL}/schedules`;
  try {
    const [schedulesRes, metaRes] = await Promise.all([
      fetch(url, { cache: "no-store", headers }),
      fetch(`${BACKEND_URL}/schedules/meta`, { cache: "no-store", headers }),
    ]);
    const schedules = schedulesRes.ok ? await schedulesRes.json().catch(() => []) : [];
    const meta = metaRes.ok
      ? await metaRes.json().catch(() => ({ classes: [], teachers: [], students: [] }))
      : { classes: [], teachers: [], students: [] };
    return NextResponse.json({ schedules, meta }, { status: schedulesRes.status || 200 });
  } catch {
    return NextResponse.json(
      { schedules: [], meta: { classes: [], teachers: [], students: [] } },
      { status: 200 }
    );
  }
}

export async function POST(req: NextRequest) {
  const token = await getAccessToken();
  const body = await req.json();
  const res = await fetch(`${BACKEND_URL}/schedules`, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ message: "Invalid backend response" }));
  return NextResponse.json(data, { status: res.status });
}
