"use client";

import React, { Suspense, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });
      if (result?.error) {
        setError("Invalid email, password, or inactive account.");
        return;
      }
      router.push(callbackUrl);
      router.refresh();
    } catch {
      setError("Unable to sign in. Please try again.");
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
        <h1 className="mt-1 text-xl font-bold tracking-tight">Founder &amp; Admin Sign In</h1>
        <p className="mt-1 text-xs text-[#6E6E73]">
          Sign in with your organization credentials.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <label className="block space-y-1">
          <span className="text-xs font-medium text-[#1D1D1F]">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="founder@hinthar.edu.mm"
            className="w-full rounded-xl border border-black/[0.12] px-3 py-2 text-sm outline-none focus:border-[#2E4777]"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-[#1D1D1F]">Password</span>
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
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
          {submitting ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F5F7] p-4 text-[#1D1D1F]">
      <Suspense fallback={<div className="text-xs text-[#6E6E73]">Loading...</div>}>
        <AdminLoginForm />
      </Suspense>
    </div>
  );
}
