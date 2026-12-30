import { backendFetch } from "@/lib/backend-fetch";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const res = await backendFetch("/auth/me");
    const data = await res.json().catch(() => ({}));
    if (res.ok && data && typeof data === "object" && !("user" in data)) {
      return NextResponse.json({ user: data }, { status: res.status });
    }
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ error: "Cannot reach backend on port 3001" }, { status: 502 });
  }
}
