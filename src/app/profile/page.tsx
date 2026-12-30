import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActiveSessionsCard } from "@/components/ActiveSessionsCard";
import { AdminShell } from "@/components/AdminShell";
import { ChangePasswordForm } from "@/components/ChangePasswordForm";
import { getSession } from "@/lib/auth";
import { SCHOOL_TIME_ZONE } from "@/lib/date-utils";

async function ProfileContent() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const isSuperAdmin = (session.role || "").toUpperCase() === "SUPER_ADMIN";
  const expiresAt = session.exp
    ? new Date(session.exp * 1000).toLocaleString("en-US", {
        timeZone: SCHOOL_TIME_ZONE,
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "Active (7-day session)";

  return (
    <>
      <div className="rounded-none border border-zinc-200 bg-white divide-y divide-zinc-200">
        <div className="flex items-center justify-between px-5 py-4 text-sm">
          <span className="text-zinc-500">Account ID</span>
          <span className="font-mono font-semibold">
            {session.userId ? `ADM-${String(session.userId).padStart(3, "0")}` : "ADM-001"}
          </span>
        </div>
        <div className="flex items-center justify-between px-5 py-4 text-sm">
          <span className="text-zinc-500">Email</span>
          <span className="font-medium">{session.email}</span>
        </div>
        <div className="flex items-center justify-between px-5 py-4 text-sm">
          <span className="text-zinc-500">Role</span>
          <span className="inline-block rounded px-2.5 py-0.5 text-[11px] font-mono uppercase bg-zinc-900 text-white">
            {session.role}
          </span>
        </div>
        <div className="flex items-center justify-between px-5 py-4 text-sm">
          <span className="text-zinc-500">Session Expires</span>
          <span className="font-mono text-xs">{expiresAt}</span>
        </div>
      </div>

      {isSuperAdmin && (
        <div className="rounded-none border border-amber-200 bg-amber-50/70 p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-amber-700 font-semibold">
              Founder Vault (Isolated Access)
            </p>
            <h3 className="text-sm font-semibold text-zinc-900 mt-0.5">
              Super Admin Account Management
            </h3>
            <p className="text-xs text-zinc-600 mt-1">
              Manage co-founder Super Admin accounts separately from normal Staff &amp; Admin creation.
            </p>
          </div>
          <Link
            href="/super-admins"
            className="shrink-0 rounded-none bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition"
          >
            Open Vault &rarr;
          </Link>
        </div>
      )}

      <ChangePasswordForm />

      <ActiveSessionsCard />

      <div className="flex items-center justify-end">
        <form action="/api/auth/logout" method="POST">
          <button
            type="submit"
            className="rounded-none border border-zinc-300 px-4 py-2 text-xs font-semibold hover:bg-zinc-100 transition"
          >
            Log out
          </button>
        </form>
      </div>
    </>
  );
}

export default function AdminProfilePage() {
  return (
    <AdminShell title="Admin Profile">
      <div className="max-w-2xl w-full mx-auto min-h-[calc(100vh-9rem)] flex flex-col justify-center space-y-6">
        <div>
          <h2 className="text-2xl font-bold">Administrator Profile</h2>
        </div>

        <Suspense
          fallback={
            <div className="rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 text-sm text-zinc-500">
              Loading profile...
            </div>
          }
        >
          <ProfileContent />
        </Suspense>
      </div>
    </AdminShell>
  );
}
