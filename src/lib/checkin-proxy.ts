import { NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";
import { BACKEND_API_URL } from "@/lib/backend-fetch";

export const BACKEND_URL = BACKEND_API_URL;

export async function getBackendHeaders(hasBody = false): Promise<Record<string, string>> {
  const token = await getAccessToken();
  const headers: Record<string, string> = {};
  if (hasBody) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export async function proxyCheckinBackend(path: string, init: RequestInit = {}) {
  const headers = await getBackendHeaders(Boolean(init.body));
  try {
    const res = await fetch(`${BACKEND_URL}${path}`, {
      ...init,
      headers,
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = Array.isArray(data?.message)
        ? data.message.join(", ")
        : data?.message || data?.error || "Backend request failed";
      return NextResponse.json({ error: msg }, { status: res.status });
    }
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { error: "Cannot reach Hinthar Core Backend on port 3001." },
      { status: 502 }
    );
  }
}
