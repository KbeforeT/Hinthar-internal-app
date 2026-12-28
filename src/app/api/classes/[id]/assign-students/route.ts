import { BACKEND_API_URL } from "@/lib/backend-fetch";
import { NextRequest, NextResponse } from "next/server";
const BACKEND_URL = BACKEND_API_URL;
export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {

const { id } = await context.params;
const body = await req.json();
const res = await fetch(`${BACKEND_URL}/classes/${id}/assign-students`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), });
const data = await res.json().catch(() => ({}));
return NextResponse.json(data, { status: res.status })
} 