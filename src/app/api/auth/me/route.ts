import { NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = (
  process.env.BACKEND_V2_URL ||
  process.env.BACKEND_API_URL?.replace(/\/api\/v1\/?$/, "") ||
  "http://127.0.0.1:3001"
).replace(/\/$/, "");

export async function GET() {
  const token = await getAccessToken();
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const res = await fetch(`${BACKEND_URL}/auth/me`, {
      cache: "no-store",
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data && typeof data === "object" && !("user" in data)) {
      return NextResponse.json({ user: data }, { status: res.status });
    }
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ error: "Cannot reach backend on port 8000" }, { status: 502 });
  }
}
