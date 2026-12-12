"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

type AuthUser = {
  id: number;
  email: string;
  role?: string;
};

export type OtpChallenge = { challengeId: string; maskedEmail: string; expiresInSeconds: number };

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<OtpChallenge | null>;
  verifyOtp: (challengeId: string, code: string) => Promise<void>;
  resendOtp: (challengeId: string) => Promise<OtpChallenge>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

let fetchPatched = false;
function ensureApiAuthRedirectPatched() {
  if (typeof window === "undefined" || fetchPatched) return;
  fetchPatched = true;
  const originalFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.pathname + input.search
          : input.url;

    const isSameOriginApi = url.startsWith("/api/") && !url.startsWith("/api/auth/login");
    if (!isSameOriginApi) {
      return originalFetch(input, init);
    }

    const res = await originalFetch(input, init);
    if (res.status === 401 && !url.startsWith("/api/auth/me")) {
      if (window.location.pathname !== "/login") {
        window.location.replace("/login");
      }
    }
    return res;
  };
}

function getRoleHomePath(role?: string): string {
  const normalized = (role || "").toUpperCase();
  if (normalized === "GATE_KIOSK") return "/terminal";
  if (normalized === "RECEPTION") return "/pending";
  return "/";
}

function getStationRedirect(role?: string, pathname?: string): string | null {
  const normalized = (role || "").toUpperCase();
  if (normalized === "GATE_KIOSK" && pathname !== "/terminal") return "/terminal";
  if (normalized === "RECEPTION" && pathname !== "/pending") return "/pending";
  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    ensureApiAuthRedirectPatched();
    let active = true;

    async function verifySession() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!res.ok) throw new Error("Session invalid");
        const data = await res.json();
        if (!active) return;
        setUser(data.user || null);
      } catch {
        if (!active) return;
        setUser(null);
        if (pathname !== "/login") {
          router.replace("/login");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void verifySession();
    return () => {
      active = false;
    };
  }, [pathname, router]);

  useEffect(() => {
    if (!user || pathname === "/login") return;
    const target = getStationRedirect(user.role, pathname);
    if (target) {
      router.replace(target);
    }
  }, [user, pathname, router]);

  useEffect(() => {
    if (!user || pathname === "/login") return;
    const source = new EventSource("/api/events/stream");
    const pendingTimers = new Map<string, ReturnType<typeof setTimeout>>();

    source.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data) as { entity?: string; action?: string; ts?: number };
        const entity = parsed?.entity;
        if (!entity || entity === "ping") return;

        const existing = pendingTimers.get(entity);
        if (existing) clearTimeout(existing);
        pendingTimers.set(
          entity,
          setTimeout(() => {
            pendingTimers.delete(entity);
            window.dispatchEvent(new CustomEvent("hinthar:sync", { detail: parsed }));
          }, 250)
        );
      } catch {
        // Ignore malformed SSE frame
      }
    };
    return () => {
      for (const timer of pendingTimers.values()) clearTimeout(timer);
      pendingTimers.clear();
      source.close();
    };
  }, [user, pathname]);

  const completeSession = useCallback(
    (data: { user?: AuthUser }) => {
      setUser(data.user || null);
      router.replace(getRoleHomePath(data.user?.role));
    },
    [router]
  );

  const login = useCallback(
    async (email: string, password: string): Promise<OtpChallenge | null> => {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          Array.isArray(data.error) ? data.error.join(", ") : data.error || "Login failed"
        );
      }
      if (data.otpRequired) {
        return {
          challengeId: data.challengeId,
          maskedEmail: data.maskedEmail,
          expiresInSeconds: data.expiresInSeconds,
        };
      }
      if (!data.user) throw new Error("Login failed");
      completeSession(data);
      return null;
    },
    [completeSession]
  );

  const verifyOtp = useCallback(
    async (challengeId: string, code: string) => {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId, code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.user) {
        throw new Error(data.error || "Invalid or expired verification code.");
      }
      completeSession(data);
    },
    [completeSession]
  );

  const resendOtp = useCallback(async (challengeId: string): Promise<OtpChallenge> => {
    const res = await fetch("/api/auth/resend-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ challengeId }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Could not resend code.");
    return {
      challengeId: data.challengeId,
      maskedEmail: data.maskedEmail,
      expiresInSeconds: data.expiresInSeconds,
    };
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    void fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/login");
  }, [router]);

  const stationRedirect = user && pathname !== "/login" ? getStationRedirect(user.role, pathname) : null;
  const isBlocked = pathname !== "/login" && (loading || !user || Boolean(stationRedirect));

  return (
    <AuthContext.Provider value={{ user, loading, login, verifyOtp, resendOtp, logout }}>
      {isBlocked ? (
        <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-6 font-mono text-xs text-zinc-500">
          Checking authentication...
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
