import { NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/backend-fetch";

export async function GET(req: NextRequest) {
  return proxyToBackend(req, "/communications/student-notices", { fallbackBody: [] });
}

export async function POST(req: NextRequest) {
  return proxyToBackend(req, "/communications/student-notices");
}
