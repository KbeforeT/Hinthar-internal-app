"use client";

import Image from "next/image";
import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";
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
        body: JSON.stringify({ idToken: credential, appType: "internal" }),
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
    <main className="min-h-[100dvh] bg-[radial-gradient(circle_at_top,#F4F7FB_0%,#E3E9F3_100%)] flex items-center justify-center px-4 py-8">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-[350px] rounded-2xl border border-[#2E4777]/12 bg-white px-7 py-8 sm:px-8 sm:py-9 shadow-[0_24px_60px_rgba(46,71,119,0.14)]"
      >
        <div className="flex flex-col items-center pb-6">
          <div className="relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-2 rounded-full bg-[radial-gradient(circle,rgba(230,239,187,0.65)_0%,rgba(46,71,119,0.14)_58%,transparent_76%)] blur-md"
            />
            <Image
              src="/hinthar-logo.webp"
              alt="Hinthar Logo"
              width={256}
              height={245}
              unoptimized
              priority
              className="relative h-24 w-24 rounded-full object-contain select-none"
            />
          </div>
          <h1
            style={{ fontFamily: "var(--font-cinzel), Georgia, serif" }}
            className="mt-3 text-center text-[22px] font-bold tracking-[0.18em] bg-gradient-to-r from-[#1B2B4B] via-[#2E4777] to-[#4A689E] bg-clip-text text-transparent drop-shadow-[0_2px_10px_rgba(46,71,119,0.18)] select-none"
          >
            HINTHAR
          </h1>
          <div className="my-1.5 h-[1.5px] w-16 bg-gradient-to-r from-transparent via-[#2E4777]/50 to-transparent" />
          <p className="text-center text-[10.5px] font-semibold tracking-[0.38em] text-[#2E4777]/80 uppercase select-none">
            Education
          </p>
        </div>

        {error && (
          <div className="mb-3.5 rounded-lg bg-[#FF3B30]/10 border border-[#FF3B30]/25 px-3.5 py-2 text-center text-[13px] font-medium text-[#D70015]">
            {error}
          </div>
        )}

        {challenge ? (
          <div className="space-y-2.5">
            <p className="text-center text-[13px] text-[#4B5563]">
              Enter the 6-digit code sent to <b>{challenge.maskedEmail}</b>
            </p>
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
              className="h-[44px] w-full rounded-lg border border-[#C5CCD6] bg-[#FAFBFD] px-3.5 text-center text-[20px] tracking-[0.5em] text-[#1D1D1F] focus:bg-white focus:border-[#3B6CB7] focus:outline-none focus:ring-3 focus:ring-[#3B6CB7]/15"
            />
            {notice && <p className="text-center text-[12px] text-green-700">{notice}</p>}
            <div className="flex justify-between text-[12px]">
              <button type="button" onClick={handleResend} className="text-[#3465B8] hover:underline">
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
                className="text-zinc-500 hover:underline"
              >
                Back
              </button>
            </div>
          </div>
        ) : (        <div className="space-y-2.5">
          <input
            id="email"
            name="email"
            type="email"
            required
            aria-label="Email"
            placeholder="Email"
            autoComplete="username"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="next"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-[40px] w-full rounded-lg border border-[#C5CCD6] bg-[#FAFBFD] px-3.5 text-[14px] text-[#1D1D1F] placeholder:text-[#7A818B] transition focus:bg-white focus:border-[#3B6CB7] focus:outline-none focus:ring-3 focus:ring-[#3B6CB7]/15"
          />
          <input
            id="password"
            name="password"
            type="password"
            required
            aria-label="Password"
            placeholder="Password"
            autoComplete="current-password"
            enterKeyHint="go"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-[40px] w-full rounded-lg border border-[#C5CCD6] bg-[#FAFBFD] px-3.5 text-[14px] text-[#1D1D1F] placeholder:text-[#7A818B] transition focus:bg-white focus:border-[#3B6CB7] focus:outline-none focus:ring-3 focus:ring-[#3B6CB7]/15"
          />
        </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-5 h-[42px] w-full rounded-lg bg-gradient-to-b from-[#3A5991] to-[#2E4777] text-[15px] font-semibold text-white shadow-[0_6px_16px_rgba(46,71,119,0.32)] transition hover:from-[#334F82] hover:to-[#243960] active:scale-[0.99] disabled:opacity-50"
        >
          {loading ? "Please wait..." : challenge ? "Verify" : "Log In"}
        </button>

        {GOOGLE_CLIENT_ID && !challenge && (
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-2 text-[11px] text-zinc-400">
              <div className="h-px flex-1 bg-zinc-200" />
              <span>or</span>
              <div className="h-px flex-1 bg-zinc-200" />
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
  );
}
