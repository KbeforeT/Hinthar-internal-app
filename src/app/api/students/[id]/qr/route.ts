import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = process.env.BACKEND_API_URL || "http://127.0.0.1:8000/api/v1";

function authHeaders(token: string | null): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const token = await getAccessToken();
    const headers = authHeaders(token);
    const encodedId = encodeURIComponent(id);

    for (const url of [
      `${BACKEND_URL}/student-management/${encodedId}/qr`,
      `${BACKEND_URL}/student-management/${encodedId}`,
      `${BACKEND_URL}/students/${encodedId}`,
    ]) {
      const res = await fetch(url, {
        method: "GET",
        headers,
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data && typeof data === "object" && (data.qrCodeData || data.checkInToken)) {
          return NextResponse.json(data, { status: 200 });
        }
        break;
      }
      if (res.status !== 404) {
        const data = await res.json().catch(() => ({}));
        return NextResponse.json(data, { status: res.status });
      }
    }

    const genRes = await fetch(
      `${BACKEND_URL}/student-management/${encodedId}/regenerate-qr`,
      {
        method: "PATCH",
        headers,
        body: JSON.stringify({ regenerateQr: true }),
      }
    );
    const genData = await genRes.json().catch(() => ({}));
    return NextResponse.json(genData, { status: genRes.status });
  } catch {
    return NextResponse.json({ message: "Cannot reach backend on port 8000" }, { status: 502 });
  }
}

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const token = await getAccessToken();
  const headers = authHeaders(token);
  const encodedId = encodeURIComponent(id);

  const attempts: { url: string; method: "PATCH" | "POST" }[] = [
    { url: `${BACKEND_URL}/student-management/${encodedId}/regenerate-qr`, method: "PATCH" },
    { url: `${BACKEND_URL}/students/${encodedId}/rotate-token`, method: "POST" },
  ];

  let lastStatus = 404;
  let lastData: Record<string, unknown> = { message: "QR update endpoint not found on backend" };

  for (const attempt of attempts) {
    try {
      const res = await fetch(attempt.url, {
        method: attempt.method,
        headers,
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        return NextResponse.json(data, { status: res.status });
      }
      lastStatus = res.status;
      if (data && typeof data === "object" && Object.keys(data).length > 0) {
        lastData = data as Record<string, unknown>;
      }
    } catch {
      lastStatus = 502;
      lastData = { message: "Cannot reach backend on port 8000" };
    }
  }

  return NextResponse.json(lastData, { status: lastStatus });
}