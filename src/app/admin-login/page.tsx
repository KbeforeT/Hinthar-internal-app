"use client";

import React, { Suspense, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { BrandTopBar } from "@/components/BrandTopBar";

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
    <div className="hinthar-card w-full max-w-sm p-6 space-y-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--hinthar-gold-hover)]">
          Hinthar International School
        </p>
        <h1 className="mt-1 text-xl font-bold tracking-tight text-[var(--hinthar-navy)]">
          Founder &amp; Admin Sign In
        </h1>
        <p className="mt-1 text-xs text-[var(--hinthar-muted)]">
          Sign in with your organization credentials.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <label className="block space-y-1">
          <span className="text-xs font-bold text-[var(--hinthar-navy)]">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="founder@hinthar.edu.mm"
            className="min-h-[44px] w-full border border-[var(--hinthar-border)] bg-white px-3 py-2 text-base text-[var(--hinthar-text)]"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-bold text-[var(--hinthar-navy)]">Password</span>
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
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
          {submitting ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen flex flex-col text-[var(--hinthar-text)]">
      <BrandTopBar href="/admin-login" />
      <div className="flex-1 flex items-center justify-center p-4">
        <Suspense fallback={<div className="text-xs text-[var(--hinthar-muted)]">Loading...</div>}>
          <AdminLoginForm />
        </Suspense>
      </div>
    </div>
  );
}
