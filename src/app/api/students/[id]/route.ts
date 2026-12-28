import { BACKEND_API_URL } from "@/lib/backend-fetch";
import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = BACKEND_API_URL;

function buildHeaders(accessToken: string | null): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return headers;
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const accessToken = await getAccessToken();
  try {
    const { id } = await context.params;
    const body = await req.json();
    const res = await fetch(`${BACKEND_URL}/student-management/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: buildHeaders(accessToken),
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "Cannot reach backend on port 3001" }, { status: 502 });
  }
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const accessToken = await getAccessToken();
  try {
    const { id } = await context.params;
    const res = await fetch(`${BACKEND_URL}/student-management/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: buildHeaders(accessToken),
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "Cannot reach backend on port 3001" }, { status: 502 });
  }
} 