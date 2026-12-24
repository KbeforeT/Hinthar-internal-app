"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";

type StaffUser = {
  id: string;
  role: string;
  name: string;
  username: string;
  email: string;
  phoneNumber?: string | null;
  isActive: boolean;
  createdAt: string;
};

const STAFF_ROLES = ["SUPER_ADMIN", "STUDENT_SERVICE", "ACADEMIC", "FINANCE"] as const;

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(`/api/backend/${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data?.message) ? data.message.join(", ") : data?.message;
    throw new Error(msg || `Request failed (${res.status})`);
  }
  return data as T;
}

export default function StaffAccountsPage() {
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [form, setForm] = useState({
    role: "STUDENT_SERVICE",
    name: "",
    username: "",
    email: "",
    password: "",
    phoneNumber: "",
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setErr("");
    try {
      const data = await api<StaffUser[]>("users");
      setUsers(data);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load users");
    }
  }, []);

  useEffect(() => { const id = setTimeout(() => { void load(); }, 0); return () => clearTimeout(id); }, [load]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await api("users/staff", "POST", form);
      setMsg("Staff account created.");
      setForm({ role: "STUDENT_SERVICE", name: "", username: "", email: "", password: "", phoneNumber: "" });
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to create staff");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell title="Staff Accounts">
      <div className="space-y-5">
        <h1 className="text-2xl font-bold text-[#0F1F4B]">Staff Accounts ({users.length})</h1>

        {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}
        {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{msg}</div>}

        <form onSubmit={onCreate} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-3">
          <select value={form.role} onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
            {STAFF_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
          <input required placeholder="Username" value={form.username} onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
          <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
          <input required type="password" placeholder="Temporary Password" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
          <div className="flex gap-2">
            <input placeholder="Phone" value={form.phoneNumber} onChange={(e) => setForm((p) => ({ ...p, phoneNumber: e.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
            <button type="submit" disabled={busy} className="whitespace-nowrap rounded-xl bg-[#0F1F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-50">Save</button>
          </div>
        </form>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#0F1F4B] text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Username</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No users found.</td></tr>
              ) : users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{u.name}</td>
                  <td className="px-4 py-3 text-slate-700">{u.username}</td>
                  <td className="px-4 py-3 text-slate-700">{u.email}</td>
                  <td className="px-4 py-3 font-medium text-[#0F1F4B]">{u.role}</td>
                  <td className="px-4 py-3">{u.isActive ? "ACTIVE" : "INACTIVE"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
