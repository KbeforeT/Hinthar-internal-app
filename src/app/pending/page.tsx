"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ClipboardCheck } from "lucide-react";
import { BrandTopBar } from "@/components/BrandTopBar";
import { ConfirmModal } from "@/components/confirm-modal";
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
  const [pending, setPending] = useState<PendingScan[]>([]);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [confirmedIds, setConfirmedIds] = useState<string[]>([]);
  const [dismissTarget, setDismissTarget] = useState<PendingScan | null>(null);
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
    <div className="min-h-screen flex flex-col text-[var(--hinthar-text)]">
      <BrandTopBar
        rightSlot={
          <div className="flex items-center gap-2">
            <Link
              href="/check-in"
              className="hinthar-btn-secondary inline-flex min-h-[44px] items-center gap-1.5 px-3 py-1.5 text-xs"
            >
              <ArrowLeft className="size-3.5" />
              <span className="hidden sm:inline">Gate Check-In</span>
            </Link>
            <span className="inline-flex items-center border border-[var(--hinthar-gold)] bg-[var(--hinthar-gold-light)] px-2.5 py-1 text-xs font-bold text-[var(--hinthar-navy)]">
              {pending.length} WAITING
            </span>
          </div>
        }
      />

      <div className="flex-1 p-4 sm:p-6">
        <div className="max-w-4xl mx-auto space-y-5">
          <div className="hinthar-card p-6 space-y-5">
            <div className="flex items-center gap-2 border-b border-[var(--hinthar-border)] pb-3">
              <ClipboardCheck className="size-5 text-[var(--hinthar-navy)]" />
              <h1 className="text-lg font-bold text-[var(--hinthar-navy)]">
                Pending Check-In Verification
              </h1>
            </div>

            {statusMsg && (
              <div
                className={`border px-4 py-3 text-xs font-bold ${
                  statusMsg.type === "ok"
                    ? "border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] text-[var(--hinthar-green)]"
                    : "border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] text-[var(--hinthar-red)]"
                }`}
              >
                {statusMsg.text}
              </div>
            )}

            {pending.length === 0 ? (
              <div className="border border-dashed border-[var(--hinthar-border)] bg-[var(--hinthar-navy-light)]/50 p-12 text-center">
                <p className="text-sm font-bold text-[var(--hinthar-muted)]">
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
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-2 p-4 transition-colors duration-200 ${
                        isConfirmed
                          ? "border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)]"
                          : "border-[var(--hinthar-navy)]/30 bg-white hover:bg-[var(--hinthar-navy-light)]/35"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="text-xs font-bold text-[var(--hinthar-muted)]">
                            {item.studentCode || "PENDING"}
                          </span>
                          <span className="font-bold text-base text-[var(--hinthar-navy)]">
                            {item.studentName}
                          </span>
                          <span className="border border-[var(--hinthar-gold)] bg-[var(--hinthar-gold-light)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--hinthar-navy)]">
                            {item.checkInType}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--hinthar-muted)]">
                          Scanned at {formatTime(item.scannedAt)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setDismissTarget(item)}
                          disabled={processingId === item.id || isConfirmed}
                          className="hinthar-btn-secondary inline-flex min-h-[44px] items-center px-3 text-xs disabled:opacity-50"
                        >
                          Dismiss
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleConfirm(item)}
                          disabled={processingId === item.id || isConfirmed}
                          className={`inline-flex min-h-[44px] items-center px-4 text-xs font-bold text-white disabled:opacity-80 ${
                            isConfirmed
                              ? "border border-[var(--hinthar-green)] bg-[var(--hinthar-green)]"
                              : "hinthar-btn-primary"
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

      <ConfirmModal
        open={Boolean(dismissTarget)}
        title="Dismiss pending scan?"
        description={`Dismissing ${dismissTarget?.studentName || "this scan"} removes it from the pending queue without recording check-in.`}
        confirmLabel="Dismiss Scan"
        loading={Boolean(dismissTarget && processingId === dismissTarget.id)}
        onCancel={() => setDismissTarget(null)}
        onConfirm={async () => {
          if (!dismissTarget) return;
          const target = dismissTarget;
          setDismissTarget(null);
          await handleReject(target);
        }}
      />
    </div>
  );
}
