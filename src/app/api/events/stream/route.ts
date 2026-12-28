import { BACKEND_API_URL } from "@/lib/backend-fetch";
import { NextRequest, NextResponse } from "next/server";
import { getAccessToken } from "@/lib/auth";

const BACKEND_URL = BACKEND_API_URL;

export async function GET(req: NextRequest) {
  const token = await getAccessToken();

  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const meRes = await fetch(`${BACKEND_URL}/auth/me`, {
      cache: "no-store",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!meRes.ok) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const upstream = await fetch(`${BACKEND_URL}/events/stream`, {
      cache: "no-store",
      headers: {
        Accept: "text/event-stream",
        Authorization: `Bearer ${token}`,
      },
      signal: req.signal,
    });

    if (!upstream.ok || !upstream.body) {
      return NextResponse.json({ error: "Stream unavailable" }, { status: 502 });
    }

    const reader = upstream.body.getReader();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const onAbort = () => {
          void reader.cancel().catch(() => {});
          try {
            controller.close();
          } catch {
            // Stream already closed
          }
        };
        req.signal.addEventListener("abort", onAbort, { once: true });

        try {
          while (!req.signal.aborted) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) controller.enqueue(value);
          }
        } catch {
          // Ignore ECONNRESET / aborted upstream SSE reads on disconnect
        } finally {
          req.signal.removeEventListener("abort", onAbort);
          void reader.cancel().catch(() => {});
          try {
            controller.close();
          } catch {
            // Stream already closed
          }
        }
      },
      cancel() {
        void reader.cancel().catch(() => {});
      },
    });

    return new NextResponse(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch {
    return NextResponse.json({ error: "Cannot reach backend on port 3001" }, { status: 502 });
  }
}
