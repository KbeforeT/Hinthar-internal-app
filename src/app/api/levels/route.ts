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
  const headers = authHeaders(token);
  try {
    const res = await fetch(`${BACKEND_URL}/levels`, { cache: "no-store", headers });
    const data = await res.json().catch(() => []);
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json([], { status: 200 });
  }
}

export async function POST(req: NextRequest) {
  const token = await getAccessToken();
  const headers = authHeaders(token);
  try {
    const body = await req.json();
    const res = await fetch(`${BACKEND_URL}/levels`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({ message: "Invalid backend response" }));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "Cannot reach backend on port 8000" }, { status: 502 });
  }
}