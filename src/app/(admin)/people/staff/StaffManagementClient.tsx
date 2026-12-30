"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { StaffListItem, RoleListItem } from "@/core/people/queries";
import type { CampusOption } from "@/core/tenancy/campus-context";
import {
  changeStaffRoleAction,
  inviteStaffAction,
  reactivateStaffAction,
  removeStaffAction,
  suspendStaffAction,
} from "@/core/people/actions";

const STATUS_BADGE: Record<string, string> = {
  ACTIVE: "border-emerald-200 bg-[var(--hinthar-green-light)] text-[var(--hinthar-green)]",
  INVITED: "border-amber-200 bg-amber-50 text-amber-700",
  SUSPENDED: "border-red-200 bg-[var(--hinthar-red-light)] text-[var(--hinthar-red)]",
};

export function StaffManagementClient({
  staff,
  roles,
  campuses,
  canInvite,
  canManage,
  hasOrgWideAccess,
}: {
  staff: StaffListItem[];
  roles: Array<Pick<RoleListItem, "id" | "name" | "isFounder">>;
  campuses: CampusOption[];
  canInvite: boolean;
  canManage: boolean;
  hasOrgWideAccess: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [inviteLink, setInviteLink] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState(roles[0]?.id ?? "");
  const [campusId, setCampusId] = useState<string>(hasOrgWideAccess ? "" : campuses[0]?.id ?? "");

  function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setInviteLink(null);
    startTransition(async () => {
      const res = await inviteStaffAction({
        name,
        email,
        roleId,
        campusId: campusId || null,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error ?? "Failed to invite staff." });
        return;
      }
      setName("");
      setEmail("");
      setInviteLink(res.data?.invitePath ?? null);
      setFeedback({ type: "ok", text: "Invitation created (valid for 72 hours)." });
      router.refresh();
    });
  }

  function runAction(fn: () => Promise<{ ok: boolean; error?: string }>, okText: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error ?? "Action failed." });
        return;
      }
      setFeedback({ type: "ok", text: okText });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`rounded-none border px-4 py-3 text-xs font-medium ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-[var(--hinthar-green-light)] text-[var(--hinthar-green)]"
              : "border-red-200 bg-[var(--hinthar-red-light)] text-[var(--hinthar-red)]"
          }`}
        >
          <p>{feedback.text}</p>
          {inviteLink && (
            <p className="mt-1 font-mono text-[11px] break-all">
              Invite link: <span className="underline">{inviteLink}</span>
            </p>
          )}
        </div>
      )}

      {canInvite && (
        <section className="rounded-none border border-black/[0.06] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-[var(--hinthar-text)]">Invite Staff Member</h2>
          <form onSubmit={handleInvite} className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input
              type="text"
              required
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-none border border-black/[0.1] px-3 py-2 text-xs outline-none focus:border-[var(--hinthar-navy)]"
            />
            <input
              type="email"
              required
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-none border border-black/[0.1] px-3 py-2 text-xs outline-none focus:border-[var(--hinthar-navy)]"
            />
            <select
              aria-label="Role"
              value={roleId}
              onChange={(e) => setRoleId(e.target.value)}
              className="rounded-none border border-black/[0.1] bg-white px-3 py-2 text-xs outline-none focus:border-[var(--hinthar-navy)]"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Campus Scope"
              value={campusId}
              onChange={(e) => setCampusId(e.target.value)}
              className="rounded-none border border-black/[0.1] bg-white px-3 py-2 text-xs outline-none focus:border-[var(--hinthar-navy)]"
            >
              {hasOrgWideAccess && <option value="">All Campuses (Org-wide)</option>}
              {campuses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={isPending || !roleId}
              className="rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--hinthar-navy-hover)] disabled:opacity-60 transition"
            >
              {isPending ? "Sending..." : "Send Invite"}
            </button>
          </form>
        </section>
      )}

      <section className="overflow-hidden rounded-none border border-black/[0.06] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-black/[0.06] bg-[var(--hinthar-navy-light)] text-[11px] font-semibold uppercase tracking-wider text-[var(--hinthar-muted)]">
              <tr>
                <th className="px-4 py-3">Staff</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Role &amp; Campus</th>
                {canManage && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05]">
              {staff.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-[var(--hinthar-muted)]">
                    No staff members found.
                  </td>
                </tr>
              ) : (
                staff.map((member) => {
                  const primary = member.memberships[0];
                  return (
                    <tr key={member.id} className="hover:bg-black/[0.015]">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[var(--hinthar-text)]">{member.name}</div>
                        <div className="text-[11px] text-[var(--hinthar-muted)]">{member.email}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                            STATUS_BADGE[member.status] ?? "border-zinc-200 bg-zinc-50 text-zinc-700"
                          }`}
                        >
                          {member.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {canManage && primary ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              aria-label={`Role for ${member.email}`}
                              disabled={isPending}
                              value={primary.roleId}
                              onChange={(e) =>
                                runAction(
                                  () =>
                                    changeStaffRoleAction({
                                      userId: member.id,
                                      roleId: e.target.value,
                                      campusId: primary.campusId,
                                    }),
                                  `Updated role for ${member.name}.`,
                                )
                              }
                              className="rounded-none border border-black/[0.1] bg-white px-2 py-1 text-xs"
                            >
                              {roles.map((r) => (
                                <option key={r.id} value={r.id}>
                                  {r.name}
                                </option>
                              ))}
                            </select>
                            <span className="text-[11px] text-[var(--hinthar-muted)]">
                              {primary.campusName ?? "All Campuses"}
                            </span>
                          </div>
                        ) : (
                          <span>
                            {primary?.roleName ?? "—"} · {primary?.campusName ?? "All Campuses"}
                          </span>
                        )}
                      </td>
                      {canManage && (
                        <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                          {member.status === "SUSPENDED" ? (
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() =>
                                runAction(
                                  () => reactivateStaffAction(member.id),
                                  `Reactivated ${member.name}.`,
                                )
                              }
                              className="rounded-none border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              Reactivate
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() =>
                                runAction(
                                  () => suspendStaffAction(member.id),
                                  `Suspended ${member.name}.`,
                                )
                              }
                              className="rounded-none border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 hover:bg-amber-100"
                            >
                              Suspend
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() =>
                              runAction(
                                () => removeStaffAction(member.id),
                                `Removed ${member.name}.`,
                              )
                            }
                            className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100"
                          >
                            Remove
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
