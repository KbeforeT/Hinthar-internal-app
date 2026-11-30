import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const COOKIE_NAME = "hinthar_checkin_session";
export const ACCESS_TOKEN_COOKIE = "hinthar_access_token";

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || "hinthar-core-super-secret-key-change-in-production"
);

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
    .setExpirationTime("7d")
    .sign(secret);

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  if (accessToken) {
    store.set(ACCESS_TOKEN_COOKIE, accessToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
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
    const { payload } = await jwtVerify(token, secret);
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