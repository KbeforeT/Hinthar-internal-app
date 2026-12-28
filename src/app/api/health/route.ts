import { BACKEND_API_URL } from "@/lib/backend-fetch";
import { NextResponse } from "next/server";

const BACKEND_URL = BACKEND_API_URL;

export async function GET() {
  const start = Date.now();
  try {
    const res = await fetch(`${BACKEND_URL}/health/ready`, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    const backend = await res.json().catch(() => ({}));
    const ok = res.ok;
    return NextResponse.json(
      {
        status: ok ? "ok" : "degraded",
        web: "up",
        backend: ok ? "up" : "down",
        backendLatencyMs: Date.now() - start,
        database: backend?.database ?? (ok ? "up" : "unknown"),
        timestamp: new Date().toISOString(),
      },
      { status: ok ? 200 : 503 },
    );
  } catch {
    return NextResponse.json(
      {
        status: "degraded",
        web: "up",
        backend: "unreachable",
        backendLatencyMs: Date.now() - start,
        timestamp: new Date().toISOString(),
      },
      { status: 503 },
    );
  }
}
