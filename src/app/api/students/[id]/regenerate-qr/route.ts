import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = process.env.BACKEND_API_URL || "http://127.0.0.1:8000/api/v1";

function authHeaders(token: string | null): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function handleRegenerate(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const token = await getAccessToken();
  const headers = authHeaders(token);
  const encodedId = encodeURIComponent(id);
  const rawBody = await req.text().catch(() => "");
  const payload = rawBody || JSON.stringify({ regenerateQr: true, regenerate_qr: true });

  const attempts: { url: string; method: "PATCH" | "POST" }[] = [
    { url: `${BACKEND_URL}/student-management/${encodedId}/regenerate-qr`, method: "PATCH" },
    { url: `${BACKEND_URL}/student-management/${encodedId}/regenerate-qr`, method: "POST" },
    { url: `${BACKEND_URL}/students/${encodedId}/regenerate-qr`, method: "PATCH" },
    { url: `${BACKEND_URL}/students/${encodedId}/regenerate-qr`, method: "POST" },
    { url: `${BACKEND_URL}/students/${encodedId}/rotate-token`, method: "POST" },
  ];

  let lastStatus = 404;
  let lastData: Record<string, unknown> = {
    message: "QR regeneration endpoint not found on student service",
  };

  for (const attempt of attempts) {
    try {
      const res = await fetch(attempt.url, {
        method: attempt.method,
        headers,
        body: payload,
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        return NextResponse.json(data, { status: res.status });
      }
      lastStatus = res.status;
      if (data && typeof data === "object" && Object.keys(data).length > 0) {
        lastData = data as Record<string, unknown>;
      }
      if (res.status !== 404 && res.status !== 405) {
        return NextResponse.json(lastData, { status: res.status });
      }
    } catch {
      lastStatus = 502;
      lastData = { message: "Cannot reach student service backend on port 8000" };
    }
  }

  return NextResponse.json(lastData, { status: lastStatus });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleRegenerate(req, context);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleRegenerate(req, context);
}