"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BrandTopBar } from "@/components/BrandTopBar";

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
    <div className="hinthar-card w-full max-w-sm p-6 space-y-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--hinthar-gold-hover)]">
          Hinthar International School
        </p>
        <h1 className="mt-1 text-xl font-bold tracking-tight text-[var(--hinthar-navy)]">
          Activate Staff Account
        </h1>
        <p className="mt-1 text-xs text-[var(--hinthar-muted)]">
          Set your password to activate your organization membership.
        </p>
      </div>

      {done ? (
        <div className="border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] p-4 text-xs text-[var(--hinthar-green)] space-y-2">
          <p className="font-bold">Account activated!</p>
          <p>Redirecting to sign in...</p>
          <Link href="/login" className="inline-block font-bold underline">
            Go to Sign In &rarr;
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <label className="block space-y-1">
            <span className="text-xs font-bold text-[var(--hinthar-navy)]">New Password (min 10 chars)</span>
            <input
              type="password"
              required
              minLength={10}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-[44px] w-full border border-[var(--hinthar-border)] bg-white px-3 py-2 text-base text-[var(--hinthar-text)]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-bold text-[var(--hinthar-navy)]">Confirm Password</span>
            <input
              type="password"
              required
              minLength={8}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="min-h-[44px] w-full border border-[var(--hinthar-border)] bg-white px-3 py-2 text-base text-[var(--hinthar-text)]"
            />
          </label>

          {error && (
            <p className="border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-3 py-2 text-xs font-bold text-[var(--hinthar-red)]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="hinthar-btn-primary min-h-[44px] w-full px-4 py-2.5 text-sm disabled:opacity-60"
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
    <div className="min-h-screen flex flex-col text-[var(--hinthar-text)]">
      <BrandTopBar href="/login" />
      <div className="flex-1 flex items-center justify-center p-4">
        <Suspense fallback={<div className="text-xs text-[var(--hinthar-muted)]">Loading...</div>}>
          <AcceptInviteForm />
        </Suspense>
      </div>
    </div>
  );
}
