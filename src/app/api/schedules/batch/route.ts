import { BACKEND_API_URL } from "@/lib/backend-fetch";
import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = BACKEND_API_URL;

export async function POST(req: NextRequest) {
  const token = await getAccessToken();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const body = await req.text();
    const res = await fetch(`${BACKEND_URL}/schedules/batch`, {
      method: "POST",
      headers,
      body,
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({ message: "Invalid backend response" }));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "Cannot reach backend on port 3001" }, { status: 502 });
  }
}
