import { NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/backend-fetch";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return proxyToBackend(
    req,
    `/communications/student-notices/${encodeURIComponent(id)}/status`
  );
}
