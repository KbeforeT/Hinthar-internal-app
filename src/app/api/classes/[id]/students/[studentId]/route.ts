import { NextRequest, NextResponse } from "next/server";
const BACKEND_URL = process.env.BACKEND_API_URL || "http://127.0.0.1:8000/api/v1";
export async function DELETE( _req: NextRequest, context: { params: Promise<{ id: string; studentId: string }> }
) {

const { id, studentId } = await context.params;
const res = await fetch(`${BACKEND_URL}/classes/${id}/students/${studentId}`, { method: "DELETE", });
const data = await res.json().catch(() => ({}));
return NextResponse.json(data, { status: res.status })
} 