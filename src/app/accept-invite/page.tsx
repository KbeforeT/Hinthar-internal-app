"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

function AcceptInviteForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!token) {
      setError("Missing invitation token.");
      return;
    }
    if (password.length < 10) {
      setError("Password must be at least 10 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/staff/accept-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = Array.isArray(data.message) ? data.message.join(", ") : data.message;
        setError(msg || data.error || "Failed to activate account.");
        return;
      }
      setDone(true);
      setTimeout(() => router.push("/login"), 1200);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-sm rounded-2xl border border-black/[0.08] bg-white p-6 shadow-sm space-y-5">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2E4777]">
          Hinthar Education
        </p>
        <h1 className="mt-1 text-xl font-bold tracking-tight">Activate Staff Account</h1>
        <p className="mt-1 text-xs text-[#6E6E73]">
          Set your password to activate your organization membership.
        </p>
      </div>

      {done ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800 space-y-2">
          <p className="font-semibold">Account activated!</p>
          <p>Redirecting to sign in...</p>
          <Link href="/login" className="inline-block font-semibold underline">
            Go to Sign In &rarr;
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#1D1D1F]">New Password (min 10 chars)</span>
            <input
              type="password"
              required
              minLength={10}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-black/[0.12] px-3 py-2 text-sm outline-none focus:border-[#2E4777]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#1D1D1F]">Confirm Password</span>
            <input
              type="password"
              required
              minLength={8}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full rounded-xl border border-black/[0.12] px-3 py-2 text-sm outline-none focus:border-[#2E4777]"
            />
          </label>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#2E4777] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#243960] disabled:opacity-60 transition"
          >
            {submitting ? "Activating..." : "Activate Account"}
          </button>
        </form>
      )}
    </div>
  );
}

export default function AcceptInvitePage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F5F7] p-4 text-[#1D1D1F]">
      <Suspense fallback={<div className="text-xs text-[#6E6E73]">Loading...</div>}>
        <AcceptInviteForm />
      </Suspense>
    </div>
  );
}
