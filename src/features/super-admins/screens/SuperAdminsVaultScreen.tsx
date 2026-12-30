"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { useAuth } from "@/components/AuthProvider";
import { ConfirmModal } from "@/components/confirm-modal";
import { STATUS_BADGE_CLASSES } from "@/constant/resources/app-colors";
import { useSuperAdmins } from "../hooks/use-super-admins";
import type { SuperAdminRow } from "../services/super-admins.service";

export function SuperAdminsVaultScreen() {
  const { user } = useAuth();
  const isSuperAdmin = (user?.role || "").toUpperCase() === "SUPER_ADMIN";
  const { superAdmins, loading, error, create, setStatus } = useSuperAdmins();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [confirmCreateOpen, setConfirmCreateOpen] = useState(false);
  const [toggleTarget, setToggleTarget] = useState<SuperAdminRow | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  if (!isSuperAdmin) {
    return (
      <AdminShell title="Super Admin Vault">
        <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] p-6 text-sm text-red-700">
          Restricted Founder Vault. Only an active SUPER_ADMIN can view or create Super Admin accounts.
        </div>
      </AdminShell>
    );
  }

  function requestCreateConfirmation(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setConfirmCreateOpen(true);
  }

  async function handleConfirmCreate() {
    setSubmitting(true);
    try {
      await create({ name, email, password, currentPassword });
      setName("");
      setEmail("");
      setPassword("");
      setCurrentPassword("");
      setConfirmCreateOpen(false);
      setMsg({ kind: "ok", text: "New Super Admin account created and recorded in AuditLog." });
    } catch (err) {
      setConfirmCreateOpen(false);
      setMsg({
        kind: "err",
        text: err instanceof Error ? err.message : "Failed to create Super Admin.",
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
      setToggleTarget(null);
      setMsg({
        kind: "err",
        text: err instanceof Error ? err.message : "Failed to update Super Admin status.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AdminShell title="Super Admin Vault">
      <div className="max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/profile"
            className="text-xs font-semibold text-[var(--hinthar-navy)] hover:underline"
          >
            &larr; Back to Admin Profile
          </Link>
          <span className="rounded-none border px-2.5 py-1 text-[11px] font-mono uppercase bg-amber-50 text-amber-700 border-amber-200">
            Founder-Level Privilege
          </span>
        </div>

        <div className="rounded-none border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-800 leading-relaxed">
          <strong>High-Privilege Isolation:</strong> Accounts created here receive full{" "}
          <code>SUPER_ADMIN</code> control over Hinthar Education (including creating/disabling{" "}
          <code>ADMIN</code> and staff accounts). For regular <code>ADMIN</code> or operational
          staff, use{" "}
          <Link href="/staff-accounts" className="underline font-semibold">
            Staff Accounts
          </Link>{" "}
          instead.
        </div>

        <div className="rounded-none border border-black/[0.08] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-2xs">
          <h2 className="text-base font-semibold text-[var(--hinthar-text)] mb-1">
            Authorize New Super Admin
          </h2>
          <p className="text-xs text-[var(--hinthar-muted)] mb-4">
            Requires your current Super Admin password to confirm authorization.
          </p>

          {msg && (
            <div
              className={`mb-4 rounded-none border px-3.5 py-2.5 text-xs font-medium ${
                msg.kind === "ok" ? STATUS_BADGE_CLASSES.active : STATUS_BADGE_CLASSES.inactive
              }`}
            >
              {msg.text}
            </div>
          )}

          <form onSubmit={requestCreateConfirmation} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Co-Founder / Super Admin Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-none border border-zinc-300 px-3 py-2 text-sm"
            />
            <input
              type="email"
              required
              placeholder="founder@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-none border border-zinc-300 px-3 py-2 text-sm"
            />
            <input
              type="password"
              required
              minLength={10}
              placeholder="New Super Admin Password (min 10 chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-none border border-zinc-300 px-3 py-2 text-sm"
            />
            <input
              type="password"
              required
              placeholder="Your Current Super Admin Password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="rounded-none border border-amber-300 bg-amber-50/40 px-3 py-2 text-sm"
            />
            <div className="sm:col-span-2 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-none bg-zinc-900 px-5 py-2 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 transition"
              >
                Grant SUPER_ADMIN Access
              </button>
            </div>
          </form>
        </div>

        <div className="rounded-none border border-black/[0.08] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] overflow-hidden shadow-2xs">
          <div className="px-5 py-3.5 border-b border-black/[0.06] flex items-center justify-between">
            <h3 className="text-sm font-semibold">Registered Super Admins</h3>
            <span className="text-xs text-[var(--hinthar-muted)]">{superAdmins.length} accounts</span>
          </div>

          {loading ? (
            <div className="p-6 text-xs text-zinc-500">Loading Super Admins...</div>
          ) : error ? (
            <div className="p-6 text-xs text-red-600">{error}</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-50 text-xs uppercase text-zinc-500 border-b border-zinc-200">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {superAdmins.map((sa) => {
                  const isSelf = sa.id === user?.id;
                  return (
                    <tr key={sa.id} className="hover:bg-zinc-50/70">
                      <td className="px-4 py-3 font-medium">
                        {sa.name || "—"} {isSelf && <span className="text-xs text-zinc-400">(You)</span>}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{sa.email}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-none border px-2 py-0.5 text-[11px] font-semibold ${
                            sa.isActive
                              ? STATUS_BADGE_CLASSES.active
                              : STATUS_BADGE_CLASSES.inactive
                          }`}
                        >
                          {sa.isActive ? "ACTIVE" : "DISABLED"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => setToggleTarget(sa)}
                            className="rounded-none border border-zinc-300 px-2.5 py-1 text-xs font-medium hover:bg-zinc-100"
                          >
                            {sa.isActive ? "Deactivate" : "Activate"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <ConfirmModal
        open={confirmCreateOpen}
        title="Confirm Super Admin Creation"
        description={`Grant full SUPER_ADMIN privileges to ${email} (${name})?`}
        confirmLabel="Create Super Admin"
        loading={submitting}
        onCancel={() => setConfirmCreateOpen(false)}
        onConfirm={handleConfirmCreate}
      />

      <ConfirmModal
        open={Boolean(toggleTarget)}
        title={toggleTarget?.isActive ? "Deactivate Super Admin" : "Activate Super Admin"}
        description={
          toggleTarget
            ? `Change SUPER_ADMIN status for ${toggleTarget.email} (ID #${toggleTarget.id}) to ${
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
