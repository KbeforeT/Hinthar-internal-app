"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { RoleListItem } from "@/core/people/queries";
import { createRoleAction, updateRolePermissionsAction } from "@/core/people/actions";

const ALL_PERMISSIONS = [
  "dashboard.view",
  "students.read",
  "students.write",
  "academic.read",
  "academic.write",
  "attendance.read",
  "attendance.write",
  "finance.read",
  "finance.write",
  "staff.invite",
  "staff.manage",
  "roles.manage",
  "audit.read",
] as const;

export function RolesManagementClient({ roles }: { roles: RoleListItem[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedPerms, setSelectedPerms] = useState<string[]>(["dashboard.view"]);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  function toggleNewPerm(p: string) {
    setSelectedPerms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p],
    );
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createRoleAction({
        name,
        description: description || undefined,
        permissions: selectedPerms,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error ?? "Failed to create role." });
        return;
      }
      setName("");
      setDescription("");
      setSelectedPerms(["dashboard.view"]);
      setFeedback({ type: "ok", text: "Role created." });
      router.refresh();
    });
  }

  function toggleRolePerm(role: RoleListItem, perm: string) {
    if (role.isFounder) return;
    const next = role.permissions.includes(perm)
      ? role.permissions.filter((p) => p !== perm)
      : [...role.permissions, perm];
    setFeedback(null);
    startTransition(async () => {
      const res = await updateRolePermissionsAction({ roleId: role.id, permissions: next });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error ?? "Failed to update role." });
        return;
      }
      setFeedback({ type: "ok", text: `Updated permissions for ${role.name}.` });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <section className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-sm space-y-4">
        <h2 className="text-sm font-semibold text-[#1D1D1F]">Create Custom Role</h2>
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Role name (e.g. Academic Lead)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-xl border border-black/[0.1] px-3 py-2 text-xs outline-none focus:border-[#2E4777]"
            />
            <input
              type="text"
              placeholder="Description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="rounded-xl border border-black/[0.1] px-3 py-2 text-xs outline-none focus:border-[#2E4777]"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {ALL_PERMISSIONS.map((perm) => {
              const checked = selectedPerms.includes(perm);
              return (
                <button
                  key={perm}
                  type="button"
                  onClick={() => toggleNewPerm(perm)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-mono transition ${
                    checked
                      ? "border-[#2E4777] bg-[#2E4777]/10 font-semibold text-[#2E4777]"
                      : "border-black/[0.08] bg-[#F5F5F7] text-[#6E6E73]"
                  }`}
                >
                  {perm}
                </button>
              );
            })}
          </div>
          <button
            type="submit"
            disabled={isPending || selectedPerms.length === 0}
            className="rounded-xl bg-[#2E4777] px-4 py-2 text-xs font-semibold text-white hover:bg-[#243960] disabled:opacity-60 transition"
          >
            {isPending ? "Creating..." : "Create Role"}
          </button>
        </form>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        {roles.map((role) => (
          <section
            key={role.id}
            className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-sm space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-[#1D1D1F]">{role.name}</h3>
                  {role.isFounder && (
                    <span className="rounded-full border border-[#2E4777]/20 bg-[#2E4777]/10 px-2 py-0.5 text-[10px] font-semibold text-[#2E4777]">
                      FOUNDER
                    </span>
                  )}
                </div>
                {role.description && (
                  <p className="mt-0.5 text-xs text-[#6E6E73]">{role.description}</p>
                )}
              </div>
              <span className="text-[11px] font-medium text-[#6E6E73]">
                {role.memberCount} member{role.memberCount === 1 ? "" : "s"}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ALL_PERMISSIONS.map((perm) => {
                const has = role.permissions.includes(perm);
                return (
                  <button
                    key={perm}
                    type="button"
                    disabled={isPending || role.isFounder}
                    onClick={() => toggleRolePerm(role, perm)}
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-mono transition ${
                      has
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-black/[0.06] bg-zinc-50 text-zinc-400"
                    } disabled:cursor-default`}
                  >
                    {perm}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
