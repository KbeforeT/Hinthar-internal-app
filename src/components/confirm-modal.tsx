"use client"

import * as React from "react"
import { Loader2 } from "lucide-react"

export function ConfirmModal({
  open,
  title,
  description,
  onConfirm,
  onCancel,
  loading = false,
  confirmLabel = "Confirm Revert",
}: {
  open: boolean
  title: string
  description: string
  onConfirm: () => void | Promise<void>
  onCancel: () => void
  loading?: boolean
  confirmLabel?: string
}) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--hinthar-navy)]/50 p-4 backdrop-blur-xs">
      <div className="hinthar-card w-full max-w-md p-6">
        <h3 className="text-base font-bold text-[var(--hinthar-navy)]">
          {title}
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-[var(--hinthar-muted)]">
          {description}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="hinthar-btn-secondary h-9 px-4 text-xs disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void onConfirm()}
            className="hinthar-btn-danger inline-flex h-9 items-center gap-1.5 px-4 text-xs disabled:opacity-50"
          >
            {loading && <Loader2 className="size-3.5 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
