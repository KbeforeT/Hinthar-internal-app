import { BACKEND_API_URL } from "@/lib/backend-fetch";
import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = BACKEND_API_URL;

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const token = await getAccessToken();
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const res = await fetch(`${BACKEND_URL}/auth/super-admins/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}
