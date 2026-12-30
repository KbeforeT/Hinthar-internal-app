"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { apiFetch, resetUnauthorizedFlag } from "@/core/transport/api-client";

type AuthUser = {
  id: string | number;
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

const KNOWN_INTERNAL_ROLES = new Set([
  "SUPER_ADMIN",
  "ADMIN",
  "STUDENT_SERVICE",
  "STUDENT_SERVICE_ADMIN",
  "ACADEMIC",
  "ACADEMIC_ADMIN",
  "FINANCE",
  "FINANCE_ADMIN",
  "RECEPTION",
  "GATE_KIOSK",
  "TEACHER",
  "STAFF",
]);

function getRoleHomePath(role?: string): string {
  const normalized = (role || "").toUpperCase();
  if (!KNOWN_INTERNAL_ROLES.has(normalized)) return "/login";
  if (normalized === "GATE_KIOSK") return "/terminal";
  if (normalized === "RECEPTION") return "/pending";
  return "/";
}

const GATE_STATION_PATHS = new Set([
  "/check-in",
  "/student-service/check-in",
  "/terminal",
  "/pending",
]);

function getStationRedirect(role?: string, pathname?: string): string | null {
  const normalized = (role || "").toUpperCase();
  if (!KNOWN_INTERNAL_ROLES.has(normalized)) return "/login";
  if (normalized === "GATE_KIOSK" && !GATE_STATION_PATHS.has(pathname || "")) return "/terminal";
  if (normalized === "RECEPTION" && !GATE_STATION_PATHS.has(pathname || "")) return "/pending";
  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const router = useRouter();
  const pathname = usePathname();
  const isBypassedRoute =
    pathname === "/login" ||
    pathname === "/admin-login" ||
    pathname === "/accept-invite";

  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null);
      const p = window.location.pathname;
      const bypass =
        p === "/login" ||
        p === "/admin-login" ||
        p === "/accept-invite";
      if (!bypass) {
        router.replace("/login");
      }
    };
    window.addEventListener("hinthar:unauthorized", onUnauthorized);
    return () => window.removeEventListener("hinthar:unauthorized", onUnauthorized);
  }, [router]);

  useEffect(() => {
    if (isBypassedRoute) {
      return;
    }
    let active = true;

    async function verifySession() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!res.ok) throw new Error("Session invalid");
        const data = await res.json();
        const role = String(data?.user?.role || "").toUpperCase();
        if (!data?.user || !KNOWN_INTERNAL_ROLES.has(role)) {
          throw new Error("Unknown or missing staff role");
        }
        if (!active) return;
        resetUnauthorizedFlag();
        setUser(data.user);
      } catch {
        if (!active) return;
        setUser(null);
        if (!isBypassedRoute) {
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
  }, [isBypassedRoute, router]);

  useEffect(() => {
    if (!user || isBypassedRoute) return;
    const target = getStationRedirect(user.role, pathname);
    if (target) {
      router.replace(target);
    }
  }, [user, isBypassedRoute, pathname, router]);

  const userId = user?.id;
  useEffect(() => {
    if (!userId || isBypassedRoute) return;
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
  }, [userId, isBypassedRoute]);

  const completeSession = useCallback(
    (data: { user?: AuthUser }) => {
      resetUnauthorizedFlag();
      setUser(data.user || null);
      router.replace(getRoleHomePath(data.user?.role));
    },
    [router]
  );

  const login = useCallback(
    async (email: string, password: string): Promise<OtpChallenge | null> => {
      const res = await apiFetch("/api/auth/login", {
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
      const res = await apiFetch("/api/auth/verify-otp", {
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
    const res = await apiFetch("/api/auth/resend-otp", {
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
    if (typeof window !== "undefined") {
      // Clear cached school/student PII on logout (safe for shared kiosk/office browsers).
      try {
        window.localStorage.removeItem("hinthar_attendance_store_v1");
        window.localStorage.removeItem("hinthar_schedule_store_v1");
        window.localStorage.removeItem("hinthar_browser_sync_queue_v1");
      } catch {
        // Ignore storage access errors
      }
    }
    void fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/login");
  }, [router]);

  const stationRedirect = user && !isBypassedRoute ? getStationRedirect(user.role, pathname) : null;
  const isBlocked = !isBypassedRoute && (loading || !user || Boolean(stationRedirect));

  const effectiveLoading = isBypassedRoute ? false : loading;

  return (
    <AuthContext.Provider value={{ user, loading: effectiveLoading, login, verifyOtp, resendOtp, logout }}>
      {isBlocked ? (
        <div className="min-h-screen flex items-center justify-center p-6 text-xs font-bold text-[var(--hinthar-navy)]">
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
