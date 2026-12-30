"use client";

import Image from "next/image";
import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";
import { BrandTopBar } from "@/components/BrandTopBar";
import { useAuth, type OtpChallenge } from "@/components/AuthProvider";

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

export default function AdminLoginPage() {
  const { login, verifyOtp, resendOtp } = useAuth();
  const [challenge, setChallenge] = useState<OtpChallenge | null>(null);
  const [code, setCode] = useState("");
  const [notice, setNotice] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  const handleGoogleCredential = useCallback(async (credential: string) => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: credential }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setError(data?.message || "Google sign-in failed.");
        setLoading(false);
        return;
      }
      if (data.otpRequired) {
        setChallenge({
          challengeId: data.challengeId,
          maskedEmail: data.maskedEmail,
          expiresInSeconds: data.expiresInSeconds,
        });
        setPassword("");
        setLoading(false);
        return;
      }
      window.location.href = "/";
    } catch {
      setError("Network error during Google sign-in.");
      setLoading(false);
    }
  }, []);

  const initGoogleButton = useCallback(() => {
    if (!GOOGLE_CLIENT_ID || !googleBtnRef.current) return;
    const g = (window as unknown as {
      google?: {
        accounts?: {
          id?: {
            initialize: (cfg: unknown) => void;
            renderButton: (el: HTMLElement, opts: unknown) => void;
          };
        };
      };
    }).google;
    if (!g?.accounts?.id) return;
    g.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (resp: { credential?: string }) => {
        if (resp?.credential) void handleGoogleCredential(resp.credential);
      },
    });
    g.accounts.id.renderButton(googleBtnRef.current, {
      theme: "outline",
      size: "large",
      width: 286,
    });
  }, [handleGoogleCredential]);

  useEffect(() => {
    initGoogleButton();
  }, [initGoogleButton]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (challenge) {
        await verifyOtp(challenge.challengeId, code.trim());
      } else {
        const ch = await login(email, password);
        if (ch) {
          setChallenge(ch);
          setPassword("");
          setLoading(false);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error signing in");
      setLoading(false);
    }
  }

  async function handleResend() {
    if (!challenge) return;
    setError("");
    setNotice("");
    try {
      setChallenge(await resendOtp(challenge.challengeId));
      setCode("");
      setNotice("A new code was sent.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resend code.");
    }
  }

  return (
    <div className="min-h-[100dvh] flex flex-col">
      <BrandTopBar href="/login" />
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <form
          onSubmit={handleSubmit}
          className="hinthar-card w-full max-w-[380px] px-7 py-8 sm:px-8 sm:py-9"
        >
          <div className="flex flex-col items-center pb-6">
            <Image
              src="/hinthar-logo.webp"
              alt="Hinthar Education Logo"
              width={88}
              height={88}
              unoptimized
              priority
              className="h-20 w-20 object-contain select-none border border-[var(--hinthar-gold)] p-1 bg-white"
            />
            <h1 className="mt-3 text-center text-lg font-bold tracking-wide text-[var(--hinthar-navy)] select-none">
              Hinthar Education
            </h1>
            <div className="my-2 h-[2px] w-16 bg-[var(--hinthar-gold)]" />
            <p className="text-center text-xs font-bold uppercase tracking-widest text-[var(--hinthar-muted)] select-none">
              Staff Sign In
            </p>
          </div>

          {error && (
            <div className="mb-4 border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-3.5 py-2 text-center text-xs font-bold text-[var(--hinthar-red)]">
              {error}
            </div>
          )}

          {challenge ? (
            <div className="space-y-3">
              <p className="text-center text-xs text-[var(--hinthar-muted)]">
                Enter the 6-digit code sent to <strong className="text-[var(--hinthar-navy)]">{challenge.maskedEmail}</strong>
              </p>
              <label className="block space-y-1">
                <span className="block text-xs font-bold text-[var(--hinthar-navy)]">Verification Code</span>
                <input
                  type="text"
                  required
                  aria-label="Verification code"
                  placeholder="000000"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  autoFocus
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  className="h-[44px] w-full border border-[var(--hinthar-border)] bg-white px-3.5 text-center text-xl tracking-[0.45em] text-[var(--hinthar-text)]"
                />
              </label>
              {notice && (
                <p className="text-center text-xs font-bold text-[var(--hinthar-green)]">{notice}</p>
              )}
              <div className="flex justify-between text-xs">
                <button type="button" onClick={handleResend} className="font-bold text-[var(--hinthar-navy)] hover:underline">
                  Resend code
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChallenge(null);
                    setCode("");
                    setError("");
                    setNotice("");
                  }}
                  className="text-[var(--hinthar-muted)] hover:underline"
                >
                  Back
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <label className="block space-y-1">
                <span className="block text-xs font-bold text-[var(--hinthar-navy)]">Email</span>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  aria-label="Email"
                  placeholder="name@hinthar.edu.mm"
                  autoComplete="username"
                  inputMode="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="next"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-[40px] w-full border border-[var(--hinthar-border)] bg-white px-3.5 text-sm text-[var(--hinthar-text)] placeholder:text-[var(--hinthar-muted)]/60"
                />
              </label>
              <label className="block space-y-1">
                <span className="block text-xs font-bold text-[var(--hinthar-navy)]">Password</span>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  aria-label="Password"
                  placeholder="Enter password"
                  autoComplete="current-password"
                  enterKeyHint="go"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-[40px] w-full border border-[var(--hinthar-border)] bg-white px-3.5 text-sm text-[var(--hinthar-text)] placeholder:text-[var(--hinthar-muted)]/60"
                />
              </label>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="hinthar-btn-primary mt-5 h-[42px] w-full text-sm disabled:opacity-50"
          >
            {loading ? "Please wait..." : challenge ? "Verify" : "Log In"}
          </button>

          {GOOGLE_CLIENT_ID && !challenge && (
            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-2 text-xs text-[var(--hinthar-muted)]">
                <div className="h-px flex-1 bg-[var(--hinthar-border)]" />
                <span>or</span>
                <div className="h-px flex-1 bg-[var(--hinthar-border)]" />
              </div>
              <div ref={googleBtnRef} className="flex justify-center" />
              <Script
                src="https://accounts.google.com/gsi/client"
                strategy="afterInteractive"
                onLoad={initGoogleButton}
              />
            </div>
          )}
        </form>
      </main>
    </div>
  );
}
