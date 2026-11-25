import { NextRequest, NextResponse } from "next/server";
const BACKEND_URL = process.env.BACKEND_API_URL || "http://127.0.0.1:8000/api/v1";
export async function GET() {

const [parentsRes, metaRes] = await Promise.all([ fetch(`${BACKEND_URL}/parents`, { cache: "no-store" }), fetch(`${BACKEND_URL}/parents/meta`, { cache: "no-store" }), ]);
const parents = await parentsRes.json();
const meta = metaRes.ok ? await metaRes.json() : { students: [] }
return NextResponse.json({ parents, meta }, { status: parentsRes.status })
}
export async function POST(req: NextRequest) {

const body = await req.json();
const res = await fetch(`${BACKEND_URL}/parents`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), });
const data = await res.json();
return NextResponse.json(data, { status: res.status })
} 