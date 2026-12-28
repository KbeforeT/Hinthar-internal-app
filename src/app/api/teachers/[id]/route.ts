import { BACKEND_API_URL } from "@/lib/backend-fetch";
import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = BACKEND_API_URL;

function authHeaders(token: string | null): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function forwardUpdate(req: NextRequest, id: string, method: "PATCH" | "PUT") {
  const token = await getAccessToken();
  try {
    const body = await req.json();
    const res = await fetch(`${BACKEND_URL}/resources/teachers/${encodeURIComponent(id)}`, {
      method,
      headers: authHeaders(token),
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({ message: "Invalid backend response" }));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "Cannot reach backend on port 3001" }, { status: 502 });
  }
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return forwardUpdate(req, id, "PATCH");
}

export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return forwardUpdate(req, id, "PUT");
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const token = await getAccessToken();
  try {
    const res = await fetch(`${BACKEND_URL}/resources/teachers/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: authHeaders(token),
    });
    const data = await res.json().catch(() => ({ ok: res.ok }));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "Cannot reach backend on port 3001" }, { status: 502 });
  }
}