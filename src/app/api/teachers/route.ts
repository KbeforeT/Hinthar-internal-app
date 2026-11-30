import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = process.env.BACKEND_API_URL || "http://127.0.0.1:8000/api/v1";

function authHeaders(token: string | null): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export async function GET() {
  const token = await getAccessToken();
  try {
    const res = await fetch(`${BACKEND_URL}/teachers`, {
      cache: "no-store",
      headers: authHeaders(token),
    });
    if (!res.ok) {
      return NextResponse.json({ teachers: [] }, { status: 200 });
    }
    const data = await res.json().catch(() => []);
    const teachers = Array.isArray(data)
      ? data
      : Array.isArray(data?.teachers)
        ? data.teachers
        : [];
    return NextResponse.json({ teachers }, { status: 200 });
  } catch {
    return NextResponse.json({ teachers: [] }, { status: 200 });
  }
}

export async function POST(req: NextRequest) {
  const token = await getAccessToken();
  try {
    const body = await req.json();
    const res = await fetch(`${BACKEND_URL}/teachers`, {
      method: "POST",
      headers: authHeaders(token),
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({ message: "Invalid backend response" }));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "Cannot reach backend on port 8000" }, { status: 502 });
  }
}