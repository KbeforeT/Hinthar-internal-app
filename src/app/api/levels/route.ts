import { NextRequest, NextResponse } from "next/server";
const BACKEND_URL = process.env.BACKEND_API_URL || "http://127.0.0.1:8000/api/v1";
export async function GET() {

try {
const res = await fetch(`${BACKEND_URL}/levels`, { cache: "no-store" });
const data = res.ok ? await res.json().catch(() => []) : [];
return NextResponse.json(data, { status: 200 }) }
catch {

return NextResponse.json([], { status: 200 }) }
}
export async function POST(req: NextRequest) {

try {
const body = await req.json();
const res = await fetch(`${BACKEND_URL}/levels`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), });
const data = await res.json().catch(() => ({}));
return NextResponse.json(data, { status: res.status }) }
catch {

return NextResponse.json({ message: "Cannot reach backend on port 8000" }, { status: 502 }) }
} 