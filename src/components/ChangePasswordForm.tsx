"use client";

import React, { useState } from "react";
function KeyIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="7.5" cy="15.5" r="5.5" />
      <path d="m21 2-9.6 9.6" />
      <path d="m15.5 7.5 3 3L22 7l-3-3" />
    </svg>
  );
}

export function ChangePasswordForm() {
  const [open, setOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to update password.");
      } else {
        setSuccess(data.message || "Password updated. Use your new password next time you log in.");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch {
      setError("Network error while updating password.");
    } finally {
      setLoading(false);
    }
  };

  if (!open) {
    return (
      <div className="flex items-center justify-start">
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setError(null);
            setSuccess(null);
          }}
          className="hinthar-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-xs"
        >
          <KeyIcon className="h-4 w-4" />
          <span>Change Password</span>
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="hinthar-card p-5 space-y-4"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold inline-flex items-center gap-2 text-[var(--hinthar-navy)]">
            <KeyIcon className="h-4 w-4" />
            <span>Change Password</span>
          </h3>
        </div>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setError(null);
          }}
          className="hinthar-btn-secondary px-2.5 py-1 text-xs"
        >
          Cancel
        </button>
      </div>

      {error && (
        <div className="border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-3 py-2 text-xs font-bold text-[var(--hinthar-red)]">
          {error}
        </div>
      )}

      {success && (
        <div className="border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] px-3 py-2 text-xs font-bold text-[var(--hinthar-green)]">
          {success}
        </div>
      )}

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-bold text-[var(--hinthar-navy)] mb-1">
            Current Password
          </label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full border border-[var(--hinthar-border)] bg-white px-3 py-2 text-sm text-[var(--hinthar-text)]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-[var(--hinthar-navy)] mb-1">
              New Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full border border-[var(--hinthar-border)] bg-white px-3 py-2 text-sm text-[var(--hinthar-text)]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[var(--hinthar-navy)] mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full border border-[var(--hinthar-border)] bg-white px-3 py-2 text-sm text-[var(--hinthar-text)]"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end pt-1">
        <button
          type="submit"
          disabled={loading}
          className="hinthar-btn-primary px-4 py-2 text-xs disabled:opacity-50"
        >
          {loading ? "Updating..." : "Update Password"}
        </button>
      </div>
    </form>
  );
}