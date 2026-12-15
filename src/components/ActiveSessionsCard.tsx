"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatDateTime } from "@/lib/date-utils";

type SessionRow = {
  id: string;
  createdAt: string;
  expiresAt: string;
};

export function ActiveSessionsCard() {
  const router = useRouter();
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/sessions", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load active sessions.");
        const data = await res.json().catch(() => ({}));
        return Array.isArray(data?.sessions) ? (data.sessions as SessionRow[]) : [];
      })
      .then((rows) => {
        if (!active) return;
        setError(null);
        setSessions(rows);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Network error while loading sessions.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleRevoke(id: string) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/auth/sessions/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setError("Failed to revoke session.");
        return;
      }
      setSessions((prev) => prev.filter((s) => s.id !== id));
    } catch {
      setError("Network error while revoking session.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRevokeAll() {
    setBusyId("ALL");
    setError(null);
    try {
      const res = await fetch("/api/auth/sessions/revoke-all", {
        method: "POST",
      });
      if (!res.ok) {
        setError("Failed to revoke all sessions.");
        return;
      }
      router.push("/login");
    } catch {
      setError("Network error while revoking sessions.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
      <div className="flex items-center justify-between gap-4 border-b border-zinc-200 px-5 py-4">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">Active Sessions</h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Signed-in browser sessions backed by rotating 7-day refresh tokens.
          </p>
        </div>
        <button
          type="button"
          disabled={loading || busyId !== null || sessions.length === 0}
          onClick={() => void handleRevokeAll()}
          className="shrink-0 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 transition"
        >
          {busyId === "ALL" ? "Revoking..." : "Sign out all devices"}
        </button>
      </div>

      {error && (
        <div className="border-b border-red-100 bg-red-50 px-5 py-2.5 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="divide-y divide-zinc-100">
        {loading ? (
          <div className="px-5 py-4 text-xs text-zinc-500">Loading sessions...</div>
        ) : sessions.length === 0 ? (
          <div className="px-5 py-4 text-xs text-zinc-500">No active refresh sessions found.</div>
        ) : (
          sessions.map((s, idx) => (
            <div key={s.id} className="flex items-center justify-between gap-4 px-5 py-3.5 text-xs">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-zinc-800">
                    Session #{sessions.length - idx}
                  </span>
                  {idx === 0 && (
                    <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-mono text-emerald-700">
                      LATEST
                    </span>
                  )}
                </div>
                <p className="text-zinc-500 mt-0.5">
                  Signed in: {formatDateTime(s.createdAt)} · Expires: {formatDateTime(s.expiresAt)}
                </p>
              </div>
              <button
                type="button"
                disabled={busyId !== null}
                onClick={() => void handleRevoke(s.id)}
                className="shrink-0 rounded border border-zinc-300 px-2.5 py-1 text-[11px] font-mono font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
              >
                {busyId === s.id ? "..." : "Revoke"}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
