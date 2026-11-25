import { NextRequest, NextResponse } from "next/server";
const BACKEND_URL = process.env.BACKEND_API_URL || "http://127.0.0.1:8000/api/v1";
export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {

try {
const { id } = await context.params;
const rawBody = await req.text().catch(() => "");
const res = await fetch(`${BACKEND_URL}/student-management/${id}/regenerate-qr`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: rawBody || JSON.stringify({ regenerateQr: true }), });
const data = await res.json().catch(() => ({}));
return NextResponse.json(data, { status: res.status }) }
catch {

return NextResponse.json({ message: "Cannot reach backend on port 8000" }, { status: 502 }) }
} 