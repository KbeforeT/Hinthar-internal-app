import { NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/backend-fetch";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return proxyToBackend(req, `/auth/sessions/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
