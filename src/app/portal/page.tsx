"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

type PortalUser = {
  portalRole: "STUDENT" | "GUARDIAN" | "TEACHER";
  email: string;
  name: string;
};

export default function ExternalPortalPage() {
  const [user, setUser] = useState<PortalUser | null>(null);
  const [payload, setPayload] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const meRes = await fetch("/api/portal/me", { cache: "no-store" });
        const meData = await meRes.json().catch(() => null);
        if (!active) return;
        if (!meRes.ok || !meData?.portalUser) {
          setUser(null);
          setLoading(false);
          return;
        }
        const pu = meData.portalUser as PortalUser;
        setUser(pu);

        const endpoint =
          pu.portalRole === "STUDENT"
            ? "/api/portal/student/overview"
            : pu.portalRole === "GUARDIAN"
              ? "/api/portal/guardian/wards"
              : "/api/portal/teacher/overview";
        const dataRes = await fetch(endpoint, { cache: "no-store" });
        const data = await dataRes.json().catch(() => null);
        if (!active) return;
        if (dataRes.ok && data) {
          setPayload(data);
        } else {
          setError(data?.message || "Failed to load portal data.");
        }
      } catch {
        if (active) setError("Could not connect to portal API.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen bg-zinc-50 px-4 py-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between rounded-2xl border border-zinc-200 bg-white px-6 py-4 shadow-xs">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Hinthar Education SMS
            </p>
            <h1 className="text-lg font-bold text-zinc-900">
              External Portal (Student · Guardian · Teacher)
            </h1>
          </div>
          <Link
            href="/login"
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
          >
            Staff Login
          </Link>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
            Loading portal...
          </div>
        ) : !user ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 space-y-3 text-center">
            <h2 className="text-base font-bold text-zinc-900">Sign in with Google to View Your Portal</h2>
            <p className="text-xs text-zinc-500 max-w-md mx-auto">
              External portal access uses verified Google OAuth (`POST /api/auth/google` with{" "}
              <code>appType: &quot;portal&quot;</code>) and issues an isolated <code>aud: &quot;portal&quot;</code>{" "}
              session for Students, Guardians, and Teachers.
            </p>
            {!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && (
              <p className="text-[11px] font-mono text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 inline-block">
                Set NEXT_PUBLIC_GOOGLE_CLIENT_ID &amp; GOOGLE_CLIENT_ID to enable Google Sign-In button.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5">
              <p className="text-xs text-zinc-500">Signed in as</p>
              <p className="text-base font-bold text-zinc-900">
                {user.name}{" "}
                <span className="ml-2 rounded-full bg-zinc-900 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                  {user.portalRole}
                </span>
              </p>
              <p className="text-xs text-zinc-500">{user.email}</p>
            </div>
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}
            {payload && (
              <pre className="max-h-[480px] overflow-auto rounded-2xl border border-zinc-200 bg-white p-4 text-xs text-zinc-800">
                {JSON.stringify(payload, null, 2)}
              </pre>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
