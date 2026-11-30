import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { ChangePasswordForm } from "@/components/ChangePasswordForm";
import { getSession } from "@/lib/auth";

async function ProfileContent() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const expiresAt = session.exp
    ? new Date(session.exp * 1000).toLocaleString("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "Active (7-day session)";

  return (
    <>
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 divide-y divide-zinc-200 dark:divide-zinc-800">
        <div className="flex items-center justify-between px-5 py-4 text-sm">
          <span className="text-zinc-500 dark:text-zinc-400">Admin ID</span>
          <span className="font-mono font-semibold">
            {session.userId ? `ADM-${String(session.userId).padStart(3, "0")}` : "ADM-001"}
          </span>
        </div>
        <div className="flex items-center justify-between px-5 py-4 text-sm">
          <span className="text-zinc-500 dark:text-zinc-400">Email</span>
          <span className="font-medium">{session.email}</span>
        </div>
        <div className="flex items-center justify-between px-5 py-4 text-sm">
          <span className="text-zinc-500 dark:text-zinc-400">Role</span>
          <span className="inline-block rounded px-2.5 py-0.5 text-[11px] font-mono uppercase bg-zinc-900 text-white dark:bg-white dark:text-zinc-950">
            {session.role || "ADMIN"}
          </span>
        </div>
        <div className="flex items-center justify-between px-5 py-4 text-sm">
          <span className="text-zinc-500 dark:text-zinc-400">Session Expires</span>
          <span className="font-mono text-xs">{expiresAt}</span>
        </div>
      </div>

      <ChangePasswordForm />

      <div className="flex items-center justify-end">
        <form action="/api/auth/logout" method="POST">
          <button
            type="submit"
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-900 transition"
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
          <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            Hinthar Core • Account
          </p>
          <h2 className="text-2xl font-bold mt-1">Administrator Profile</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Signed-in session details and password settings for Student Service Admin.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 text-sm text-zinc-500">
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
