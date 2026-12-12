import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = process.env.BACKEND_API_URL || "http://127.0.0.1:8000/api/v1";

function authHeaders(token: string | null): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const token = await getAccessToken();
  try {
    const body = await req.text();
    const res = await fetch(`${BACKEND_URL}/schedules/` + encodeURIComponent(id), {
      method: "PATCH",
      headers: authHeaders(token),
      body,
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "Cannot reach backend on port 8000" }, { status: 502 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const token = await getAccessToken();
  const qs = req.nextUrl.search || "";
  try {
    const res = await fetch(`${BACKEND_URL}/schedules/` + encodeURIComponent(id) + qs, {
      method: "DELETE",
      headers: authHeaders(token),
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "Cannot reach backend on port 8000" }, { status: 502 });
  }
}