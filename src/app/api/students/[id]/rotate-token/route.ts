import { proxyCheckinBackend } from "@/lib/checkin-proxy";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return proxyCheckinBackend(`/students/${encodeURIComponent(id)}/rotate-token`, {
    method: "POST",
  });
}
