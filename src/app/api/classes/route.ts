import { NextRequest, NextResponse } from "next/server";
const BACKEND_URL = process.env.BACKEND_API_URL || "http://127.0.0.1:8000/api/v1";
export async function GET() {

try {
const [classesRes, metaRes] = await Promise.all([ fetch(`${BACKEND_URL}/classes`, { cache: "no-store" }), fetch(`${BACKEND_URL}/classes/meta`, { cache: "no-store" }), ]);
const classes = classesRes.ok ? await classesRes.json().catch(() => []) : [];
const meta = metaRes.ok ? await metaRes.json().catch(() => ({ courses: [] })) : { courses: [] }
return NextResponse.json({ classes, meta }, { status: 200 }) }
catch {

return NextResponse.json({ classes: [], meta: { courses: [] } }, { status: 200 }) }
}
export async function POST(req: NextRequest) {

try {
const body = await req.json();
const res = await fetch(`${BACKEND_URL}/classes`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), });
const data = await res.json().catch(() => ({ message: "Invalid backend response" }));
return NextResponse.json(data, { status: res.status }) }
catch {

return NextResponse.json({ message: "Cannot reach backend on port 8000" }, { status: 502 }) }
} 