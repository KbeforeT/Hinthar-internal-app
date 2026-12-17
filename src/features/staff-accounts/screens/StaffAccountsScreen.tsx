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
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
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
        <div className="rounded-2xl border border-black/[0.08] bg-white p-5 shadow-2xs">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-[#1D1D1F]">
              Invite Operational Staff by Email
            </h2>
            <p className="text-xs text-[#86868B] mt-0.5">
              Shwe Padauk Campus · Sends a 72-hour activation link so staff set their own password.
            </p>
          </div>

          {formMsg && (
            <div
              className={`mb-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                formMsg.kind === "ok" ? STATUS_BADGE_CLASSES.active : STATUS_BADGE_CLASSES.inactive
              }`}
            >
              <p>{formMsg.text}</p>
              {formMsg.invitePath && (
                <p className="mt-1 font-mono text-[11px] break-all">
                  Invite link: <span className="underline">{formMsg.invitePath}</span>
                </p>
              )}
            </div>
          )}

          <form onSubmit={handleInvite} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
            <input
              type="email"
              required
              placeholder="staff@hinthar.edu.mm"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as AssignableStaffRole)}
              className="rounded-xl border border-zinc-300 px-3 py-2 text-sm bg-white"
            >
              {ASSIGNABLE_STAFF_ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#2E4777] px-4 py-2 text-sm font-semibold text-white hover:bg-[#243960] disabled:opacity-50 transition"
            >
              {submitting ? "Sending..." : "+ Send Email Invite"}
            </button>
          </form>
        </div>

        {resetTarget && (
          <form
            onSubmit={handleResetPassword}
            className="rounded-2xl border border-sky-200 bg-sky-50 p-4 flex flex-wrap items-center gap-3"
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
              className="rounded-lg border border-sky-300 bg-white px-3 py-1.5 text-xs"
            />
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#2E4777] px-3 py-1.5 text-xs font-semibold text-white"
            >
              Update Password
            </button>
            <button
              type="button"
              onClick={() => {
                setResetTarget(null);
                setNewPw("");
              }}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs"
            >
              Cancel
            </button>
          </form>
        )}

        <div className="rounded-2xl border border-black/[0.08] bg-white overflow-hidden shadow-2xs">
          <div className="px-5 py-3.5 border-b border-black/[0.06] flex items-center justify-between">
            <h3 className="text-sm font-semibold">Internal Admin & Operational Staff</h3>
            <span className="text-xs text-[#86868B]">{staff.length} accounts</span>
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
                        <span className="inline-block rounded-md border px-2 py-0.5 text-[11px] font-mono bg-sky-50 text-sky-700 border-sky-200">
                          {acc.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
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
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-black/[0.08] bg-white text-[#1D1D1F] hover:bg-[#F5F5F7] transition text-base leading-none"
                        >
                          &hellip;
                        </button>
                        {openMenuId === acc.id && (
                          <div
                            className={`absolute right-4 w-48 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xl z-30 flex flex-col gap-1 text-left ${
                              openUp ? "bottom-full mb-1.5" : "top-full mt-1"
                            }`}
                          >
                            {acc.isInvited && (
                              <button
                                type="button"
                                onClick={() => void handleResendInvite(acc)}
                                className="block w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-[#2E4777] bg-[#2E4777]/10 hover:bg-[#2E4777]/15 transition whitespace-nowrap"
                              >
                                Resend / Get Invite Link
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setResetTarget(acc);
                              }}
                              className="block w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-zinc-900 bg-zinc-50 hover:bg-zinc-100 transition whitespace-nowrap"
                            >
                              Reset Password
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setToggleTarget(acc);
                              }}
                              className={`block w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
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
