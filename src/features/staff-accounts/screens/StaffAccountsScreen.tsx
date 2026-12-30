"use client";

import React, { useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { useAuth } from "@/components/AuthProvider";
import { ConfirmModal } from "@/components/confirm-modal";
import { STATUS_BADGE_CLASSES } from "@/constant/resources/app-colors";
import { useStaffAccounts } from "../hooks/use-staff-accounts";
import {
  ASSIGNABLE_STAFF_ROLES,
  type AssignableStaffRole,
  type StaffAccountRow,
} from "../services/staff-accounts.service";

export function StaffAccountsScreen() {
  const { user } = useAuth();
  const isSuperAdmin = (user?.role || "").toUpperCase() === "SUPER_ADMIN";
  const { staff, loading, error, invite, resendInvite, setStatus, resetPassword } = useStaffAccounts();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AssignableStaffRole>("STUDENT_SERVICE_ADMIN");
  const [formMsg, setFormMsg] = useState<{ kind: "ok" | "err"; text: string; invitePath?: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [toggleTarget, setToggleTarget] = useState<StaffAccountRow | null>(null);
  const [resetTarget, setResetTarget] = useState<StaffAccountRow | null>(null);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [newPw, setNewPw] = useState("");

  if (!isSuperAdmin) {
    return (
      <AdminShell title="Staff Accounts">
        <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] p-6 text-sm text-red-700">
          Access denied. Only a Super Admin can create or manage Admin and operational staff accounts.
        </div>
      </AdminShell>
    );
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setFormMsg(null);
    setSubmitting(true);
    try {
      const res = await invite({ name, email, role });
      setName("");
      setEmail("");
      setRole("STUDENT_SERVICE_ADMIN");
      const fullLink =
        typeof window !== "undefined" && res.invitePath
          ? `${window.location.origin}${res.invitePath}`
          : res.invitePath;
      setFormMsg({
        kind: "ok",
        text:
          res.emailSent === false
            ? "Invite created (email delivery unavailable on host — share the link below)."
            : "Email invitation sent (valid for 72 hours).",
        invitePath: fullLink,
      });
    } catch (err) {
      setFormMsg({
        kind: "err",
        text: err instanceof Error ? err.message : "Failed to send invitation.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmToggle() {
    if (!toggleTarget) return;
    setSubmitting(true);
    try {
      await setStatus(toggleTarget.id, !toggleTarget.isActive);
      setToggleTarget(null);
    } catch (err) {
      setFormMsg({
        kind: "err",
        text: err instanceof Error ? err.message : "Failed to update account status.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResendInvite(acc: StaffAccountRow) {
    setOpenMenuId(null);
    setFormMsg(null);
    setSubmitting(true);
    try {
      const res = await resendInvite(acc.id);
      const fullLink =
        typeof window !== "undefined" && res.invitePath
          ? `${window.location.origin}${res.invitePath}`
          : res.invitePath;
      setFormMsg({
        kind: "ok",
        text:
          res.emailSent === false
            ? `New invite link ready for ${acc.email} (share below):`
            : `Invitation resent to ${acc.email} (valid for 72 hours).`,
        invitePath: fullLink,
      });
    } catch (err) {
      setFormMsg({
        kind: "err",
        text: err instanceof Error ? err.message : "Failed to resend invitation.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    setSubmitting(true);
    setFormMsg(null);
    try {
      await resetPassword(resetTarget.id, newPw);
      setFormMsg({ kind: "ok", text: `Password reset for ${resetTarget.email}.` });
      setResetTarget(null);
      setNewPw("");
    } catch (err) {
      setFormMsg({
        kind: "err",
        text: err instanceof Error ? err.message : "Failed to reset password.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AdminShell title="Admin & Staff Accounts">
      <div className="space-y-6">
        <div className="rounded-none border border-black/[0.08] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-2xs">
          <div className="mb-2 flex items-center gap-2">
            <h2 className="text-base font-semibold text-[var(--hinthar-text)]">
              Staff Account Invite
            </h2>
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-zinc-600">
              Planned
            </span>
          </div>
          <p className="text-xs text-[var(--hinthar-muted)]">
            Email invites are planned for a future release. Use password reset below for existing staff accounts.
          </p>

          {formMsg && (
            <div
              className={`mt-3 rounded-none border px-3.5 py-2.5 text-xs font-medium ${
                formMsg.kind === "ok" ? STATUS_BADGE_CLASSES.active : STATUS_BADGE_CLASSES.inactive
              }`}
            >
              <p>{formMsg.text}</p>
            </div>
          )}
        </div>

        {resetTarget && (
          <form
            onSubmit={handleResetPassword}
            className="rounded-none border border-sky-200 bg-sky-50 p-4 flex flex-wrap items-center gap-3"
          >
            <span className="text-xs font-semibold text-sky-900">
              Reset password for {resetTarget.email} (ID #{resetTarget.id}):
            </span>
            <input
              type="password"
              required
              minLength={10}
              placeholder="New password (min 10 chars)"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              className="rounded-none border border-sky-300 bg-white px-3 py-1.5 text-xs"
            />
            <button
              type="submit"
              disabled={submitting}
              className="rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-3 py-1.5 text-xs font-semibold text-white"
            >
              Update Password
            </button>
            <button
              type="button"
              onClick={() => {
                setResetTarget(null);
                setNewPw("");
              }}
              className="rounded-none border border-zinc-300 bg-white px-3 py-1.5 text-xs"
            >
              Cancel
            </button>
          </form>
        )}

        <div className="rounded-none border border-black/[0.08] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] overflow-hidden shadow-2xs">
          <div className="px-5 py-3.5 border-b border-black/[0.06] flex items-center justify-between">
            <h3 className="text-sm font-semibold">Internal Admin & Operational Staff</h3>
            <span className="text-xs text-[var(--hinthar-muted)]">{staff.length} accounts</span>
          </div>

          {loading ? (
            <div className="p-6 text-xs text-zinc-500">Loading staff accounts...</div>
          ) : error ? (
            <div className="p-6 text-xs text-red-600">{error}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-50 text-xs uppercase text-zinc-500 border-b border-zinc-200">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {staff.map((acc, idx) => {
                    const openUp = idx >= staff.length - 2 && staff.length > 2;
                    return (
                    <tr key={acc.id} className="hover:bg-zinc-50/70">
                      <td className="px-4 py-3 font-medium whitespace-nowrap">{acc.name || "—"}</td>
                      <td className="px-4 py-3 font-mono text-xs">{acc.email}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-block rounded-none border px-2 py-0.5 text-[11px] font-mono bg-sky-50 text-sky-700 border-sky-200">
                          {acc.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-none border px-2 py-0.5 text-[11px] font-semibold ${
                            acc.isActive
                              ? STATUS_BADGE_CLASSES.active
                              : acc.isInvited
                                ? "border-amber-200 bg-amber-50 text-amber-700"
                                : STATUS_BADGE_CLASSES.inactive
                          }`}
                        >
                          {acc.isActive ? "ACTIVE" : acc.isInvited ? "INVITED" : "DISABLED"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap relative">
                        <button
                          type="button"
                          aria-label={`Actions for ${acc.email}`}
                          onClick={() => setOpenMenuId((cur) => (cur === acc.id ? null : acc.id))}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-none border border-black/[0.08] bg-white text-[var(--hinthar-text)] hover:bg-[var(--hinthar-navy-light)] transition text-base leading-none"
                        >
                          &hellip;
                        </button>
                        {openMenuId === acc.id && (
                          <div
                            className={`absolute right-4 w-48 rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-1.5 shadow-xl z-30 flex flex-col gap-1 text-left ${
                              openUp ? "bottom-full mb-1.5" : "top-full mt-1"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setResetTarget(acc);
                              }}
                              className="block w-full text-left px-3 py-2 rounded-none text-xs font-medium text-zinc-900 bg-zinc-50 hover:bg-zinc-100 transition whitespace-nowrap"
                            >
                              Reset Password
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setToggleTarget(acc);
                              }}
                              className={`block w-full text-left px-3 py-2 rounded-none text-xs font-semibold transition whitespace-nowrap ${
                                acc.isActive
                                  ? "text-red-700 bg-red-50 hover:bg-red-100"
                                  : "text-emerald-700 bg-emerald-50 hover:bg-emerald-100"
                              }`}
                            >
                              {acc.isActive ? "Deactivate" : "Activate"}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(toggleTarget)}
        title={toggleTarget?.isActive ? "Deactivate Account" : "Activate Account"}
        description={
          toggleTarget
            ? `Change status for ${toggleTarget.email} (ID #${toggleTarget.id}, ${toggleTarget.role}) to ${
                toggleTarget.isActive ? "DISABLED" : "ACTIVE"
              }?`
            : ""
        }
        confirmLabel={toggleTarget?.isActive ? "Deactivate" : "Activate"}
        loading={submitting}
        onCancel={() => setToggleTarget(null)}
        onConfirm={handleConfirmToggle}
      />
    </AdminShell>
  );
}
