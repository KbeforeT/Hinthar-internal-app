import { proxyCheckinBackend } from "@/lib/checkin-proxy";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return proxyCheckinBackend(`/attendance/records/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
