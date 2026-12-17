"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ClipboardCheck, LogOut } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { formatTime } from "@/lib/date-utils";

interface PendingScan {
  id: string;
  studentId: string;
  studentName: string;
  studentCode: string;
  checkInType: "qr" | "manual";
  scannedAt: string;
}

export default function PendingConfirmationPage() {
  const { user, logout } = useAuth();
  const isReceptionOnly = (user?.role || "").toUpperCase() === "RECEPTION";
  const [pending, setPending] = useState<PendingScan[]>([]);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [confirmedIds, setConfirmedIds] = useState<string[]>([]);
  const confirmedItemsRef = useRef<Map<string, PendingScan>>(new Map());
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchPending() {
      try {
        const res = await fetch("/api/pending-scans", { cache: "no-store" });
        if (res.ok && active) {
          const data = await res.json();
          const serverList: PendingScan[] = data.pending || [];
          const serverIds = new Set(serverList.map((item) => item.id));
          const transitioning = Array.from(confirmedItemsRef.current.values()).filter(
            (item) => !serverIds.has(item.id)
          );
          setPending([...transitioning, ...serverList]);
        }
      } catch {
        // Ignore transient polling errors
      }
    }

    const initialTimer = setTimeout(() => {
      void fetchPending();
    }, 0);
    const timer = setInterval(() => {
      void fetchPending();
    }, 2000);
    return () => {
      active = false;
      clearTimeout(initialTimer);
      clearInterval(timer);
    };
  }, []);

  async function handleConfirm(item: PendingScan) {
    setProcessingId(item.id);
    setStatusMsg(null);

    try {
      const saveRes = await fetch("/api/check-ins/commit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: item.studentId,
          checkInType: item.checkInType,
        }),
      });

      const data = await saveRes.json().catch(() => ({}));

      if (!saveRes.ok) {
        setStatusMsg({
          type: "err",
          text: data.error || "Failed to save check-in to database.",
        });
        setProcessingId(null);
        return;
      }

      await fetch(`/api/pending-scans?id=${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });

      confirmedItemsRef.current.set(item.id, item);
      setConfirmedIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
      setStatusMsg({
        type: "ok",
        text: `Confirmed: ${item.studentName} saved.`,
      });

      setTimeout(() => {
        confirmedItemsRef.current.delete(item.id);
        setConfirmedIds((prev) => prev.filter((id) => id !== item.id));
        setPending((prev) => prev.filter((p) => p.id !== item.id));
      }, 700);
    } catch {
      setStatusMsg({ type: "err", text: "Network error while confirming." });
    } finally {
      setProcessingId(null);
    }
  }

  async function handleReject(item: PendingScan) {
    setProcessingId(item.id);
    try {
      await fetch(`/api/pending-scans?id=${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      setPending((prev) => prev.filter((p) => p.id !== item.id));
      setStatusMsg({ type: "ok", text: `Dismissed ${item.studentName}.` });
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900">
      <header className="sticky top-0 z-40 border-b border-black/[0.08] bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-12 max-w-4xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            {!isReceptionOnly && (
              <Link
                href="/check-in"
                aria-label="Back to Gate Check-In"
                title="Back to Gate Check-In"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-black/[0.1] bg-[#F5F5F7] text-[#1D1D1F] hover:bg-black/[0.06]"
              >
                <ArrowLeft className="size-3.5" />
              </Link>
            )}
            <div className="flex items-center gap-2 text-xs font-semibold tracking-tight">
              <ClipboardCheck className="size-4 text-[#2E4777]" />
              <span>HINTHAR // RECEPTION VERIFICATION</span>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-black/[0.1] bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
          >
            <LogOut className="size-3.5" />
            Logout
          </button>
        </div>
      </header>

      <div className="p-4 sm:p-6">
        <div className="max-w-4xl mx-auto space-y-5">
          <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-zinc-200 pb-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
                  Pending Check-In Verification
                </h1>
              </div>
              <span className="inline-flex items-center rounded-sm border border-amber-300 bg-amber-50 px-3 py-1 font-mono text-xs font-semibold text-amber-800">
                {pending.length} WAITING
              </span>
            </div>

            {statusMsg && (
              <div
                className={`rounded-md border px-4 py-3 text-xs font-medium ${
                  statusMsg.type === "ok"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                    : "border-red-300 bg-red-50 text-red-900"
                }`}
              >
                {statusMsg.text}
              </div>
            )}

            {pending.length === 0 ? (
              <div className="rounded-md border border-dashed border-zinc-300 bg-zinc-50/70 p-12 text-center">
                <p className="text-sm font-medium text-zinc-600">
                  No students waiting in queue.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {pending.map((item) => {
                  const isConfirmed = confirmedIds.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border-2 p-4 transition-colors duration-200 ${
                        isConfirmed
                          ? "border-emerald-600 bg-emerald-50/70"
                          : "border-zinc-900 bg-white hover:bg-zinc-50/70"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs font-semibold text-zinc-500">
                            {item.studentCode || "PENDING"}
                          </span>
                          <span className="font-semibold text-base text-zinc-900">
                            {item.studentName}
                          </span>
                          <span className="rounded-sm border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-zinc-700">
                            {item.checkInType}
                          </span>
                        </div>
                        <p className="font-mono text-xs text-zinc-500">
                          Scanned at {formatTime(item.scannedAt)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleReject(item)}
                          disabled={processingId === item.id || isConfirmed}
                          className="inline-flex h-8 items-center rounded-sm border border-zinc-300 bg-white px-3 font-mono text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
                        >
                          Dismiss
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleConfirm(item)}
                          disabled={processingId === item.id || isConfirmed}
                          className={`inline-flex h-8 items-center rounded-sm px-4 font-mono text-xs font-semibold text-white disabled:opacity-80 ${
                            isConfirmed
                              ? "bg-emerald-600"
                              : "bg-zinc-900 hover:bg-zinc-800"
                          }`}
                        >
                          {isConfirmed
                            ? "Confirmed"
                            : processingId === item.id
                              ? "Saving..."
                              : "Confirm & Save"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
