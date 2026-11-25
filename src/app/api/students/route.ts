import { NextRequest, NextResponse } from "next/server";
const BACKEND_URL = process.env.BACKEND_API_URL || "http://127.0.0.1:8000/api/v1";
export async function GET() {

try {
const [studentsRes, metaRes] = await Promise.all([ fetch(`${BACKEND_URL}/student-management`, { cache: "no-store" }), fetch(`${BACKEND_URL}/student-management/meta`, { cache: "no-store" }), ]);
const students = studentsRes.ok ? await studentsRes.json().catch(() => []) : [];
const meta = metaRes.ok ? await metaRes.json().catch(() => ({ levels: [], majors: [], courses: [], classes: [], parents: [] })) : { levels: [], majors: [], courses: [], classes: [], parents: [] }
return NextResponse.json({ students, meta }, { status: 200 }) }
catch {

return NextResponse.json( { students: [], meta: { levels: [], majors: [], courses: [], classes: [], parents: [] } }, { status: 200 } ) }
}
export async function POST(req: NextRequest) {

try {
const body = await req.json();
const res = await fetch(`${BACKEND_URL}/student-management`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), });
const data = await res.json().catch(() => ({ message: "Invalid backend response" }));
return NextResponse.json(data, { status: res.status }) }
catch {

return NextResponse.json({ message: "Cannot reach backend on port 8000" }, { status: 502 }) }
}