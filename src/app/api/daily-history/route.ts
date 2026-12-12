import { proxyCheckinBackend } from "@/lib/checkin-proxy";

export async function GET() {
  return proxyCheckinBackend("/attendance/history", { method: "GET" });
}

export async function POST(req: Request) {
  const body = await req.text();
  return proxyCheckinBackend("/attendance/history/archive", {
    method: "POST",
    body,
  });
}
