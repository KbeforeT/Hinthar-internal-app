import { NextRequest, NextResponse } from "next/server";
import {
  clearSessionCookie,
  createSessionCookie,
  getAccessToken,
  getRefreshToken,
} from "@/lib/auth";

export const BACKEND_API_URL = (
  process.env.BACKEND_V2_URL ||
  process.env.BACKEND_API_URL?.replace(/\/api\/v1\/?$/, "") ||
  "http://127.0.0.1:3001"
).replace(/\/$/, "");

export interface ProxyOptions {
  /** Require a valid session cookie before hitting the backend (default: true). */
  requireAuth?: boolean;
  /** Forward the incoming request's query string (default: true). */
  forwardQuery?: boolean;
  /** Explicit HTTP method override (defaults to req.method). */
  method?: string;
  /** Fallback JSON body returned when backend response is non-JSON. */
  fallbackBody?: unknown;
}

async function tryRefreshTokens(): Promise<string | null> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return null;

  try {
    const res = await fetch(`${BACKEND_API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
    });
    if (!res.ok) {
      await clearSessionCookie();
      return null;
    }
    const data = await res.json().catch(() => null);
    const user = data?.user;
    if (!data?.accessToken || !data?.refreshToken || !user?.role) {
      await clearSessionCookie();
      return null;
    }
    await createSessionCookie(
      {
        userId: String(user.id ?? ""),
        email: String(user.email ?? ""),
        role: String(user.role).trim().toUpperCase(),
      },
      data.accessToken,
      data.refreshToken
    );
    return data.accessToken as string;
  } catch {
    return null;
  }
}

/**
 * Shared server-side BFF helper to build authenticated headers for Core Backend requests.
 */
export async function getBackendHeaders(
  extra?: Record<string, string>
): Promise<{ token: string | null; headers: Record<string, string> }> {
  const token = await getAccessToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...extra,
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return { token, headers };
}

/**
 * Raw authenticated fetch against the Core Backend (`BACKEND_API_URL`),
 * with one silent token refresh attempt on 401.
 */
export async function backendFetch(
  path: string,
  init?: RequestInit
): Promise<Response> {
  const { headers } = await getBackendHeaders(
    init?.headers as Record<string, string> | undefined
  );
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  let res = await fetch(`${BACKEND_API_URL}${cleanPath}`, {
    cache: "no-store",
    ...init,
    headers,
  });

  if (res.status === 401) {
    const freshToken = await tryRefreshTokens();
    if (freshToken) {
      res = await fetch(`${BACKEND_API_URL}${cleanPath}`, {
        cache: "no-store",
        ...init,
        headers: { ...headers, Authorization: `Bearer ${freshToken}` },
      });
    }
  }

  return res;
}

/**
 * Standard BFF proxy handler for Next.js Route Handlers.
 * Centralizes BACKEND_API_URL, Bearer token injection, silent 401 refresh,
 * 204 passthrough, and 502 unreachable handling.
 */
export async function proxyToBackend(
  req: NextRequest,
  backendPath: string,
  options: ProxyOptions = {}
): Promise<NextResponse> {
  const {
    requireAuth = true,
    forwardQuery = true,
    method = req.method,
    fallbackBody = {},
  } = options;

  let { token, headers } = await getBackendHeaders();
  if (requireAuth && !token) {
    const freshToken = await tryRefreshTokens();
    if (!freshToken) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    token = freshToken;
    headers = { ...headers, Authorization: `Bearer ${freshToken}` };
  }

  const cleanPath = backendPath.startsWith("/") ? backendPath : `/${backendPath}`;
  const qs = forwardQuery && !cleanPath.includes("?") ? req.nextUrl.search || "" : "";
  const hasBody = method !== "GET" && method !== "HEAD" && method !== "DELETE";
  const body = hasBody ? await req.text() : undefined;

  try {
    let res = await fetch(`${BACKEND_API_URL}${cleanPath}${qs}`, {
      method,
      headers,
      body,
      cache: "no-store",
    });

    if (res.status === 401 && requireAuth) {
      const freshToken = await tryRefreshTokens();
      if (freshToken) {
        res = await fetch(`${BACKEND_API_URL}${cleanPath}${qs}`, {
          method,
          headers: { ...headers, Authorization: `Bearer ${freshToken}` },
          body,
          cache: "no-store",
        });
      }
    }

    if (res.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    const data = await res.json().catch(() => fallbackBody);
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      { message: "Cannot reach backend service" },
      { status: 502 }
    );
  }
}
