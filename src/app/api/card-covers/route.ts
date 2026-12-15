import { NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/backend-fetch";

export async function GET(req: NextRequest) {
  return proxyToBackend(req, "/card-covers", { fallbackBody: { covers: {} } });
}

export async function PUT(req: NextRequest) {
  return proxyToBackend(req, "/card-covers");
}
