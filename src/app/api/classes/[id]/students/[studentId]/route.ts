import { BACKEND_API_URL } from "@/lib/backend-fetch";
import { NextRequest, NextResponse } from "next/server";
const BACKEND_URL = BACKEND_API_URL;
export async function DELETE( _req: NextRequest, context: { params: Promise<{ id: string; studentId: string }> }
) {

const { id, studentId } = await context.params;
const res = await fetch(`${BACKEND_URL}/classes/${id}/students/${studentId}`, { method: "DELETE", });
const data = await res.json().catch(() => ({}));
return NextResponse.json(data, { status: res.status })
} 