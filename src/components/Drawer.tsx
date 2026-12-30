"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ConfirmModal } from "@/components/confirm-modal";

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  dirty?: boolean;
  widthClass?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  badge,
  dirty = false,
  widthClass = "max-w-xl",
  footer,
  children,
}: DrawerProps) {
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const dirtyRef = useRef(dirty);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    dirtyRef.current = dirty;
    onCloseRef.current = onClose;
  }, [dirty, onClose]);

  const attemptClose = () => {
    if (dirtyRef.current) {
      setConfirmDiscard(true);
      return;
    }
    onCloseRef.current();
  };

  useEffect(() => {
    if (!open) return;
    lastFocusedRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = panel.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length > 0) {
        focusable[0].focus();
      } else {
        panel.focus();
      }
    }, 10);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (dirtyRef.current) {
          setConfirmDiscard(true);
        } else {
          onCloseRef.current();
        }
        return;
      }
      if (e.key === "Tab" && panelRef.current) {
        const focusable = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      lastFocusedRef.current?.focus?.();
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]"
        role="presentation"
        onClick={attemptClose}
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          tabIndex={-1}
          onClick={(e) => e.stopPropagation()}
          className={`flex h-full w-full ${widthClass} flex-col border-l-2 border-[var(--hinthar-gold)] bg-white shadow-2xl outline-none rounded-none`}
        >
          <div className="flex items-start justify-between gap-3 border-b-2 border-[var(--hinthar-gold)] bg-[var(--hinthar-navy)] text-white px-5 py-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-white truncate">
                  {title}
                </h2>
                {badge}
              </div>
              {subtitle && (
                <p className="mt-0.5 text-xs text-[var(--hinthar-gold-light)] truncate">{subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={attemptClose}
              aria-label="Close drawer"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-none border border-[var(--hinthar-gold)] bg-[var(--hinthar-navy-hover)] text-sm font-bold text-white hover:bg-[var(--hinthar-gold)] hover:text-[var(--hinthar-navy)] transition"
            >
              &times;
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4">{children}</div>

          {footer && (
            <div className="sticky bottom-0 border-t border-[var(--hinthar-border)] bg-[var(--hinthar-navy-light)] px-4 sm:px-5 py-3 flex flex-wrap items-center justify-end gap-2">
              {footer}
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={confirmDiscard}
        title="Discard unsaved changes?"
        description="You have unsaved edits in this drawer. Closing will discard them."
        confirmLabel="Discard"
        onCancel={() => setConfirmDiscard(false)}
        onConfirm={() => {
          setConfirmDiscard(false);
          onClose();
        }}
      />
    </>,
    document.body,
  );
}
