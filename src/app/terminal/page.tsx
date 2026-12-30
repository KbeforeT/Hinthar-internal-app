"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, CheckCircle2, Loader2, Lock, QrCode } from "lucide-react";
import { BrandTopBar } from "@/components/BrandTopBar";
import { QrScanner, type QrScannerHandle } from "@/components/qr-scanner";
import { useAuth } from "@/components/AuthProvider";
import { toLocalDateString } from "@/lib/date-utils";

interface CampusOption {
  id: string;
  name?: string;
  campusName?: string;
}

interface QueueNotification {
  status: "success" | "error";
  title: string;
  studentName?: string;
  studentCode?: string;
  message: string;
  time: string;
}

export default function TerminalPage() {
  const router = useRouter();
  const { user } = useAuth();
  const scannerRef = React.useRef<QrScannerHandle>(null);
  const [manualCode, setManualCode] = React.useState("");
  const [looking, setLooking] = React.useState(false);
  const [campuses, setCampuses] = React.useState<CampusOption[]>([]);
  const [campusId, setCampusId] = React.useState("");
  const [queueNoti, setQueueNoti] = React.useState<QueueNotification | null>(null);
  const resetTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    let active = true;
    fetch("/api/campuses", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => {
        if (!active || !Array.isArray(rows)) return;
        setCampuses(rows);
        if (rows.length > 0 && rows[0]?.id) {
          setCampusId((prev) => prev || String(rows[0].id));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const [unlockAction, setUnlockAction] = React.useState<null | { type: "route"; href: string }>(null);
  const [unlockPassword, setUnlockPassword] = React.useState("");
  const [unlockError, setUnlockError] = React.useState("");
  const [unlocking, setUnlocking] = React.useState(false);

  async function handleConfirmUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (!unlockAction) return;
    setUnlockError("");
    setUnlocking(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user?.email || "", password: unlockPassword }),
      });
      if (!res.ok) {
        setUnlockError("Incorrect password.");
        return;
      }
      const action = unlockAction;
      setUnlockAction(null);
      setUnlockPassword("");
      router.push(action.href);
    } catch {
      setUnlockError("Could not verify password.");
    } finally {
      setUnlocking(false);
    }
  }

  const showQueueNotification = (noti: QueueNotification, unlockAfterMs = 1500) => {
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    setQueueNoti(noti);

    resetTimerRef.current = setTimeout(() => {
      setQueueNoti(null);
      scannerRef.current?.resetScanLock();
    }, unlockAfterMs);
  };

  const lookup = async (qrCode: string) => {
    const cleanQr = qrCode.trim();
    if (looking || !cleanQr) return;
    if (!campusId) {
      showQueueNotification(
        {
          status: "error",
          title: "Campus Required",
          message: "Select a campus before scanning.",
          time: new Date().toLocaleTimeString(),
        },
        2000
      );
      return;
    }
    setLooking(true);
    try {
      const checkinDate = toLocalDateString();
      const res = await fetch("/api/pending-scans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qrCode: cleanQr, campusId, checkinDate }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        showQueueNotification(
          {
            status: "error",
            title: "Scan Rejected",
            message: data.error || data.message || "Invalid student QR code.",
            time: new Date().toLocaleTimeString(),
          },
          2000
        );
        return;
      }

      setManualCode("");
      showQueueNotification(
        {
          status: "success",
          title: "Scanned Successfully",
          studentName: data.student?.user?.name || "Student Verified",
          studentCode: data.student?.studentCode || cleanQr,
          message: "Sent to pending screen.",
          time: new Date().toLocaleTimeString(),
        },
        1500
      );
    } catch {
      showQueueNotification(
        {
          status: "error",
          title: "Network Error",
          message: "Could not reach server.",
          time: new Date().toLocaleTimeString(),
        },
        2000
      );
    } finally {
      setLooking(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col text-[var(--hinthar-text)]">
      <BrandTopBar
        leftSlot={
          <button
            type="button"
            onClick={() => {
              setUnlockError("");
              setUnlockPassword("");
              setUnlockAction({ type: "route", href: "/check-in" });
            }}
            aria-label="Back to Gate Check-In"
            title="Back to Gate Check-In (Password required)"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--hinthar-gold)] bg-[var(--hinthar-navy-hover)] text-white hover:bg-[var(--hinthar-gold)] hover:text-[var(--hinthar-navy)]"
          >
            <ArrowLeft className="size-3.5" />
          </button>
        }
        rightSlot={
          <div className="flex items-center gap-2 shrink-0">
            {campuses.length > 0 && (
              <select
                value={campusId}
                onChange={(e) => setCampusId(e.target.value)}
                aria-label="Campus"
                className="h-8 border border-[var(--hinthar-gold)] bg-white px-2.5 text-xs font-bold text-[var(--hinthar-navy)]"
              >
                {campuses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name || c.campusName || c.id}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => {
                setUnlockError("");
                setUnlockPassword("");
                setUnlockAction({ type: "route", href: "/pending" });
              }}
              className="hinthar-btn-secondary inline-flex h-8 items-center gap-1 px-2.5 text-xs"
            >
              <Lock className="size-3" />
              Pending
            </button>
          </div>
        }
      />

      {unlockAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--hinthar-navy)]/50 p-4">
          <form
            onSubmit={handleConfirmUnlock}
            className="hinthar-card w-full max-w-xs p-5 space-y-3"
          >
            <div className="flex items-center gap-2 text-[var(--hinthar-navy)]">
              <Lock className="size-4" />
              <h2 className="text-sm font-bold text-[var(--hinthar-navy)]">Enter Password to Leave Scanner</h2>
            </div>
            <p className="text-xs text-[var(--hinthar-muted)]">
              Verify password for <span className="font-bold text-[var(--hinthar-navy)]">{user?.email}</span>
            </p>
            {unlockError && (
              <p className="border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-3 py-1.5 text-xs font-bold text-[var(--hinthar-red)]">
                {unlockError}
              </p>
            )}
            <label className="block space-y-1">
              <span className="text-xs font-bold text-[var(--hinthar-navy)]">Password</span>
              <input
                type="password"
                required
                autoFocus
                placeholder="Account password"
                value={unlockPassword}
                onChange={(e) => setUnlockPassword(e.target.value)}
                className="w-full border border-[var(--hinthar-border)] bg-white px-3 py-2 text-sm text-[var(--hinthar-text)]"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUnlockAction(null)}
                className="hinthar-btn-secondary px-3 py-1.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={unlocking}
                className="hinthar-btn-primary px-3.5 py-1.5 text-xs disabled:opacity-50"
              >
                {unlocking ? "Checking..." : "Unlock"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 p-4 sm:p-6">
        <div className="flex flex-col gap-6 lg:flex-row">
          <div className="flex min-w-0 flex-1 flex-col">
            <QrScanner ref={scannerRef} onScan={(token) => void lookup(token)} />
          </div>

          <div className="flex w-full shrink-0 flex-col gap-5 lg:w-[26rem]">
            <div>
              <h2 className="mb-2 text-xs font-bold text-[var(--hinthar-navy)] uppercase">
                Queue Status
              </h2>

              {looking ? (
                <div className="hinthar-card flex min-h-52 flex-col items-center justify-center p-6 text-center">
                  <Loader2 className="mb-2 size-7 animate-spin text-[var(--hinthar-green)]" />
                  <p className="text-sm font-bold text-[var(--hinthar-navy)]">Recording scan...</p>
                </div>
              ) : queueNoti ? (
                <div
                  className={`flex min-h-52 flex-col justify-between border-2 p-6 transition-all ${
                    queueNoti.status === "success"
                      ? "border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] text-[var(--hinthar-green)]"
                      : "border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] text-[var(--hinthar-red)]"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {queueNoti.status === "success" ? (
                      <CheckCircle2 className="mt-0.5 size-7 shrink-0 text-[var(--hinthar-green)]" />
                    ) : (
                      <AlertTriangle className="mt-0.5 size-7 shrink-0 text-[var(--hinthar-red)]" />
                    )}
                    <div className="space-y-1">
                      <span
                        className={`inline-block px-2.5 py-0.5 text-xs font-bold uppercase ${
                          queueNoti.status === "success"
                            ? "bg-[var(--hinthar-green)] text-white"
                            : "bg-[var(--hinthar-red)] text-white"
                        }`}
                      >
                        {queueNoti.title}
                      </span>

                      {queueNoti.studentName && (
                        <p className="pt-1 text-xl font-bold text-[var(--hinthar-navy)]">{queueNoti.studentName}</p>
                      )}

                      {queueNoti.studentCode && (
                        <p className="text-xs opacity-85">{queueNoti.studentCode}</p>
                      )}

                      <p className="pt-1 text-xs opacity-90">{queueNoti.message}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-current/20 pt-3 text-[11px] opacity-80">
                    <span>{queueNoti.time}</span>
                  </div>
                </div>
              ) : (
                <div className="hinthar-card flex min-h-52 flex-col items-center justify-center p-6 text-center">
                  <QrCode className="mb-2 size-8 text-[var(--hinthar-navy)]" />
                  <p className="text-lg font-bold text-[var(--hinthar-navy)]">Scan Here</p>
                </div>
              )}
            </div>

            <div className="hinthar-card space-y-2 p-4">
              <label className="block text-xs font-bold text-[var(--hinthar-navy)] uppercase">
                Manual Lookup
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && manualCode.trim()) {
                      void lookup(manualCode.trim());
                    }
                  }}
                  placeholder="Enter student code"
                  className="h-9 flex-1 border border-[var(--hinthar-border)] bg-white px-3 text-xs text-[var(--hinthar-text)]"
                />
                <button
                  type="button"
                  disabled={looking || !manualCode.trim()}
                  onClick={() => void lookup(manualCode.trim())}
                  className="hinthar-btn-primary h-9 px-3 text-xs uppercase disabled:opacity-50"
                >
                  Look Up
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
