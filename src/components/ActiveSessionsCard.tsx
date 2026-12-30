"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmModal } from "@/components/confirm-modal";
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
  const [confirmTarget, setConfirmTarget] = useState<{ kind: "one"; id: string } | { kind: "all" } | null>(null);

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
    <div className="hinthar-card overflow-hidden">
      <div className="flex items-center justify-between gap-4 border-b border-[var(--hinthar-border)] px-5 py-4">
        <div>
          <h3 className="text-sm font-bold text-[var(--hinthar-navy)]">Active Sessions</h3>
          <p className="text-xs text-[var(--hinthar-muted)] mt-0.5">
            Signed-in browser sessions backed by rotating 7-day refresh tokens.
          </p>
        </div>
        <button
          type="button"
          disabled={loading || busyId !== null || sessions.length === 0}
          onClick={() => setConfirmTarget({ kind: "all" })}
          className="hinthar-btn-danger shrink-0 px-3 py-1.5 text-xs disabled:opacity-50"
        >
          {busyId === "ALL" ? "Revoking..." : "Sign out all devices"}
        </button>
      </div>

      {error && (
        <div className="border-b border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-5 py-2.5 text-xs font-bold text-[var(--hinthar-red)]">
          {error}
        </div>
      )}

      <div className="divide-y divide-[var(--hinthar-border)]/70">
        {loading ? (
          <div className="px-5 py-4 text-xs text-[var(--hinthar-muted)]">Loading sessions...</div>
        ) : sessions.length === 0 ? (
          <div className="px-5 py-4 text-xs text-[var(--hinthar-muted)]">No active refresh sessions found.</div>
        ) : (
          sessions.map((s, idx) => (
            <div key={s.id} className="flex items-center justify-between gap-4 px-5 py-3.5 text-xs">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[var(--hinthar-navy)]">
                    Session #{sessions.length - idx}
                  </span>
                  {idx === 0 && (
                    <span className="border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--hinthar-green)]">
                      LATEST
                    </span>
                  )}
                </div>
                <p className="text-[var(--hinthar-muted)] mt-0.5">
                  Signed in: {formatDateTime(s.createdAt)} · Expires: {formatDateTime(s.expiresAt)}
                </p>
              </div>
              <button
                type="button"
                disabled={busyId !== null}
                onClick={() => setConfirmTarget({ kind: "one", id: s.id })}
                className="hinthar-btn-secondary shrink-0 px-2.5 py-1 text-[11px] disabled:opacity-50"
              >
                {busyId === s.id ? "..." : "Revoke"}
              </button>
            </div>
          ))
        )}
      </div>

      <ConfirmModal
        open={Boolean(confirmTarget)}
        title={confirmTarget?.kind === "all" ? "Sign out all devices?" : "Revoke session?"}
        description={
          confirmTarget?.kind === "all"
            ? "This immediately signs out every active session, including this device."
            : "This session will be signed out and cannot be restored."
        }
        confirmLabel={confirmTarget?.kind === "all" ? "Sign Out All" : "Revoke Session"}
        loading={busyId !== null}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={async () => {
          const target = confirmTarget;
          setConfirmTarget(null);
          if (!target) return;
          if (target.kind === "all") await handleRevokeAll();
          else await handleRevoke(target.id);
        }}
      />
    </div>
  );
}
