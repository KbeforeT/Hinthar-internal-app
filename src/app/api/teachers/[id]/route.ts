import { NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/backend-fetch";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return proxyToBackend(req, `/resources/teachers/${encodeURIComponent(id)}`);
}

export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return proxyToBackend(req, `/resources/teachers/${encodeURIComponent(id)}`, { method: "PATCH" });
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return proxyToBackend(req, `/resources/teachers/${encodeURIComponent(id)}`);
}
