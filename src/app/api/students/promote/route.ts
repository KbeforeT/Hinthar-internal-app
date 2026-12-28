import { BACKEND_API_URL } from "@/lib/backend-fetch";
import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = BACKEND_API_URL;

export async function POST(req: NextRequest) {
  const token = await getAccessToken();
  try {
    const body = await req.json();
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${BACKEND_URL}/student-management/promote`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { message: "Cannot reach backend on port 3001" },
      { status: 502 },
    );
  }
}
