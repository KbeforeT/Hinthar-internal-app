"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, CheckCircle2, Loader2, Lock, QrCode } from "lucide-react";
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
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F]">
      <header className="sticky top-0 z-40 border-b border-black/[0.08] bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-12 max-w-7xl items-center justify-between gap-2 px-3 sm:px-4">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                setUnlockError("");
                setUnlockPassword("");
                setUnlockAction({ type: "route", href: "/check-in" });
              }}
              aria-label="Back to Gate Check-In"
              title="Back to Gate Check-In (Password required)"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-black/[0.1] bg-[#F5F5F7] text-[#1D1D1F] hover:bg-black/[0.06]"
            >
              <ArrowLeft className="size-3.5" />
            </button>
            <div className="flex items-center gap-1.5 text-xs font-semibold tracking-tight truncate">
              <QrCode className="size-4 shrink-0 text-[#2E4777]" />
              <span className="truncate">GATE SCANNER</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {campuses.length > 0 && (
              <select
                value={campusId}
                onChange={(e) => setCampusId(e.target.value)}
                aria-label="Campus"
                className="h-7 rounded-lg border border-black/[0.1] bg-white px-2 text-xs text-zinc-700"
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
              className="inline-flex items-center gap-1 rounded-lg border border-black/[0.1] bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
            >
              <Lock className="size-3" />
              Pending
            </button>
          </div>
        </div>
      </header>

      {unlockAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleConfirmUnlock}
            className="w-full max-w-xs rounded-2xl border border-zinc-200 bg-white p-5 shadow-xl space-y-3"
          >
            <div className="flex items-center gap-2 text-[#2E4777]">
              <Lock className="size-4" />
              <h2 className="text-sm font-bold text-zinc-900">Enter Password to Leave Scanner</h2>
            </div>
            <p className="text-xs text-zinc-500">
              Verify password for <span className="font-medium text-zinc-800">{user?.email}</span>
            </p>
            {unlockError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-700">
                {unlockError}
              </p>
            )}
            <input
              type="password"
              required
              autoFocus
              placeholder="Account password"
              value={unlockPassword}
              onChange={(e) => setUnlockPassword(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-[#2E4777]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUnlockAction(null)}
                className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={unlocking}
                className="rounded-lg bg-[#2E4777] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#243960] disabled:opacity-50"
              >
                {unlocking ? "Checking..." : "Unlock"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="mx-auto flex max-w-7xl flex-col gap-4 p-4 sm:p-6">
        <div className="flex flex-col gap-6 lg:flex-row">
          <div className="flex min-w-0 flex-1 flex-col">
            <QrScanner ref={scannerRef} onScan={(token) => void lookup(token)} />
          </div>

          <div className="flex w-full shrink-0 flex-col gap-5 lg:w-[26rem]">
            <div>
              <h2 className="mb-2 font-mono text-xs font-semibold text-zinc-500 uppercase">
                Queue Status
              </h2>

              {looking ? (
                <div className="flex min-h-52 flex-col items-center justify-center rounded-xl border border-zinc-200 bg-white p-6 text-center">
                  <Loader2 className="mb-2 size-7 animate-spin text-emerald-500" />
                  <p className="text-sm font-semibold">Recording scan...</p>
                </div>
              ) : queueNoti ? (
                <div
                  className={`flex min-h-52 flex-col justify-between rounded-xl border-2 p-6 transition-all ${
                    queueNoti.status === "success"
                      ? "border-emerald-500 bg-emerald-500/10 text-emerald-950"
                      : "border-red-500 bg-red-500/10 text-red-950"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {queueNoti.status === "success" ? (
                      <CheckCircle2 className="mt-0.5 size-7 shrink-0 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="mt-0.5 size-7 shrink-0 text-red-600" />
                    )}
                    <div className="space-y-1">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 font-mono text-xs font-bold uppercase ${
                          queueNoti.status === "success"
                            ? "bg-emerald-500/20 text-emerald-700"
                            : "bg-red-500/20 text-red-700"
                        }`}
                      >
                        {queueNoti.title}
                      </span>

                      {queueNoti.studentName && (
                        <p className="pt-1 text-xl font-bold">{queueNoti.studentName}</p>
                      )}

                      {queueNoti.studentCode && (
                        <p className="font-mono text-xs opacity-75">{queueNoti.studentCode}</p>
                      )}

                      <p className="pt-1 text-xs opacity-90">{queueNoti.message}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-current/10 pt-3 font-mono text-[11px] opacity-75">
                    <span>{queueNoti.time}</span>
                  </div>
                </div>
              ) : (
                <div className="flex min-h-52 flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-500/50 bg-emerald-500/5 p-6 text-center">
                  <QrCode className="mb-2 size-8 text-emerald-600" />
                  <p className="text-lg font-bold text-zinc-900">Scan Here</p>
                </div>
              )}
            </div>

            <div className="space-y-2 rounded-xl border border-zinc-200 bg-white p-4">
              <p className="font-mono text-xs text-zinc-500 uppercase">Manual Lookup</p>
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
                  className="h-9 flex-1 rounded-md border border-zinc-300 bg-transparent px-3 font-mono text-xs"
                />
                <button
                  type="button"
                  disabled={looking || !manualCode.trim()}
                  onClick={() => void lookup(manualCode.trim())}
                  className="h-9 rounded-md border border-zinc-300 px-3 font-mono text-xs uppercase"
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
