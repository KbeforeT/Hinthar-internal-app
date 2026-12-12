import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";

export const COOKIE_NAME = "hinthar_checkin_session";
export const ACCESS_TOKEN_COOKIE = "hinthar_access_token";

function getSecret() {
  const s = process.env.JWT_SECRET?.trim();
  if (!s || s.length < 32) throw new Error("JWT_SECRET missing or too short (<32 chars)");
  return new TextEncoder().encode(s);
}

export interface SessionPayload {
  userId: number;
  email: string;
  role?: string;
  exp?: number;
}

export async function createSessionCookie(
  payload: { userId: number; email: string; role?: string },
  accessToken?: string
) {
  const token = await new SignJWT({
    userId: payload.userId,
    email: payload.email,
    role: payload.role || "admin",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getSecret());

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24,
  });

  if (accessToken) {
    store.set(ACCESS_TOKEN_COOKIE, accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    });
  } else {
    store.delete(ACCESS_TOKEN_COOKIE);
  }
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
  store.delete(ACCESS_TOKEN_COOKIE);
}

export async function getAccessToken(): Promise<string | null> {
  try {
    const hdrs = await headers();
    const authHeader = hdrs.get("authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const bearer = authHeader.slice(7).trim();
      if (bearer) return bearer;
    }
    const store = await cookies();
    return store.get(ACCESS_TOKEN_COOKIE)?.value || null;
  } catch {
    return null;
  }
}

export async function verifySessionToken(
  token?: string | null
): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  try {
    const store = await cookies();
    const token = store.get(COOKIE_NAME)?.value;
    return await verifySessionToken(token);
  } catch {
    return null;
  }
}