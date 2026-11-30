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
    const [parentsRes, metaRes] = await Promise.all([
      fetch(`${BACKEND_URL}/parents`, { cache: "no-store", headers }),
      fetch(`${BACKEND_URL}/parents/meta`, { cache: "no-store", headers }),
    ]);
    const parents = parentsRes.ok ? await parentsRes.json().catch(() => []) : [];
    const meta = metaRes.ok ? await metaRes.json().catch(() => ({ students: [] })) : { students: [] };
    return NextResponse.json({ parents, meta }, { status: parentsRes.status || 200 });
  } catch {
    return NextResponse.json({ parents: [], meta: { students: [] } }, { status: 200 });
  }
}

export async function POST(req: NextRequest) {
  const token = await getAccessToken();
  const body = await req.json();
  const res = await fetch(`${BACKEND_URL}/parents`, {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ message: "Invalid backend response" }));
  return NextResponse.json(data, { status: res.status });
}
