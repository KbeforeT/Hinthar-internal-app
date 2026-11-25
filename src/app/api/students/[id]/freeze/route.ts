import { NextRequest, NextResponse } from "next/server";
const BACKEND_URL = process.env.BACKEND_API_URL || "http://127.0.0.1:8000/api/v1";
export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {

const { id } = await context.params;
const body = await req.json();
const res = await fetch(`${BACKEND_URL}/student-management/${id}/freeze`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), });
const data = await res.json().catch(() => ({}));
return NextResponse.json(data, { status: res.status })
} 