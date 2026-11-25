import { NextRequest, NextResponse } from "next/server";
const BACKEND_URL = process.env.BACKEND_API_URL || "http://127.0.0.1:8000/api/v1";
export async function GET(req: NextRequest) {

const { searchParams } = new URL(req.url);
const day = searchParams.get("dayOfWeek");
const url = day ? `${BACKEND_URL}/schedules?dayOfWeek=${day}` : `${BACKEND_URL}/schedules`;
const [schedulesRes, metaRes] = await Promise.all([ fetch(url, { cache: "no-store" }), fetch(`${BACKEND_URL}/schedules/meta`, { cache: "no-store" }), ]);
const schedules = await schedulesRes.json();
const meta = metaRes.ok ? await metaRes.json() : { classes: [], teachers: [], students: [] }
return NextResponse.json({ schedules, meta }, { status: schedulesRes.status })
}
export async function POST(req: NextRequest) {

const body = await req.json();
const res = await fetch(`${BACKEND_URL}/schedules`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), });
const data = await res.json();
return NextResponse.json(data, { status: res.status })
} 