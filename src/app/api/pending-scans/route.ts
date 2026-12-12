import { proxyCheckinBackend } from "@/lib/checkin-proxy";

export async function GET() {
  return proxyCheckinBackend("/attendance/pending", { method: "GET" });
}

export async function POST(req: Request) {
  const body = await req.text();
  return proxyCheckinBackend("/attendance/pending", { method: "POST", body });
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  return proxyCheckinBackend(`/attendance/pending/${encodeURIComponent(id || "")}`, {
    method: "DELETE",
  });
}
