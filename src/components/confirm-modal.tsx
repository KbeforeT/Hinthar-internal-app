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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-md border border-zinc-200 bg-white p-5 shadow-xl">
        <h3 className="font-mono text-sm font-bold tracking-wider uppercase text-zinc-900">
          {title}
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-zinc-600">
          {description}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="h-8 rounded-sm border border-zinc-300 px-3 font-mono text-xs uppercase hover:bg-zinc-100 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void onConfirm()}
            className="inline-flex h-8 items-center gap-1.5 rounded-sm bg-red-600 px-3 font-mono text-xs font-semibold text-white uppercase hover:bg-red-700 disabled:opacity-50"
          >
            {loading && <Loader2 className="size-3.5 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
