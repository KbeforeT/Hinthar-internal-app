"use client";

import React from "react";
import type { QrModalState, StudentItem } from "../types";

interface QrPreviewModalProps {
  qrModal: QrModalState;
  mutedTextClass: string;
  primaryBtnClass: string;
  onClose: () => void;
  onRegenerate: (student: StudentItem) => void;
}

export function QrPreviewModal({
  qrModal,
  mutedTextClass,
  primaryBtnClass,
  onClose,
  onRegenerate,
}: QrPreviewModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-sm rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-6 text-zinc-900 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-200/60 pb-3">
          <div>
            <h3 className="text-base font-bold">{qrModal.student.name}</h3>
            <p className={`text-xs font-mono ${mutedTextClass}`}>
              {qrModal.student.uniqueCode}
              {qrModal.student.className ? ` - ${qrModal.student.className}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR preview"
            className="rounded-none border border-zinc-300 bg-white px-2.5 py-1 text-sm text-zinc-900 hover:bg-zinc-100"
          >
            &times;
          </button>
        </div>

        {qrModal.loading ? (
          <div className="py-10 text-center text-xs font-mono">
            Loading / generating QR...
          </div>
        ) : (
          <div className="flex flex-col items-center space-y-3 py-2">
            {qrModal.qrImageUrl && (
              <img
                src={qrModal.qrImageUrl}
                alt={`QR code for ${qrModal.student.name}`}
                className="h-52 w-52 rounded-none border border-zinc-200 bg-white p-2 object-contain"
              />
            )}
            <div className="break-all rounded border border-zinc-200 bg-zinc-100 px-2 py-1 text-center text-xs font-mono text-zinc-800">
              {qrModal.qrValue}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 border-t border-zinc-200/60 pt-3 print:hidden">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={qrModal.loading}
              onClick={() => onRegenerate(qrModal.student)}
              className="rounded-none border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-100 disabled:opacity-50"
            >
              Regenerate QR
            </button>
            <button
              type="button"
              disabled={qrModal.loading || !qrModal.qrImageUrl}
              onClick={() => window.print()}
              className="rounded-none border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-100 disabled:opacity-50"
            >
              Print
            </button>
          </div>
          <button type="button" onClick={onClose} className={primaryBtnClass}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
