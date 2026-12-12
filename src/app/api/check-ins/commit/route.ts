import { proxyCheckinBackend } from "@/lib/checkin-proxy";

export async function POST(req: Request) {
  const body = await req.text();
  return proxyCheckinBackend("/attendance/commit", { method: "POST", body });
}
