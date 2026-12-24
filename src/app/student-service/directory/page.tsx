"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";

type Parent = {
  id: string;
  user: { id: string; name: string; email: string; phoneNumber?: string | null };
  students: { id: string; studentCode: string; user: { name: string; email: string } }[];
};
type Student = { id: string; studentCode: string; user: { name: string } };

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

export default function DirectoryParentsPage() {
  const [parents, setParents] = useState<Parent[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [form, setForm] = useState({ name: "", username: "", email: "", password: "", phoneNumber: "" });
  const [linkForm, setLinkForm] = useState({ parentId: "", studentId: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setErr("");
    try {
      const [p, s] = await Promise.all([
        api<Parent[]>("users/parents"),
        api<Student[]>("users/students"),
      ]);
      setParents(p);
      setStudents(s);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load parents");
    }
  }, []);

  useEffect(() => { const id = setTimeout(() => { void load(); }, 0); return () => clearTimeout(id); }, [load]);

  async function onCreateParent(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await api("users/parents", "POST", form);
      setMsg("Parent created.");
      setForm({ name: "", username: "", email: "", password: "", phoneNumber: "" });
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to create parent");
    } finally {
      setBusy(false);
    }
  }

  async function onLink(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await api(`users/parents/${encodeURIComponent(linkForm.parentId)}/students/${encodeURIComponent(linkForm.studentId)}`, "PATCH");
      setMsg("Parent linked to student.");
      setLinkForm({ parentId: "", studentId: "" });
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to link parent");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell title="Directory & Parents">
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <Link href="/student-service" className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-[#0F1F4B] hover:bg-slate-50">
            ← Student Service App
          </Link>
          <h1 className="text-2xl font-bold text-[#0F1F4B]">Directory & Parents ({parents.length})</h1>
        </div>

        {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}
        {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{msg}</div>}

        <form onSubmit={onCreateParent} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-6">
          <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
          <input required placeholder="Username" value={form.username} onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
          <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
          <input required type="password" placeholder="Password" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
          <input placeholder="Phone" value={form.phoneNumber} onChange={(e) => setForm((p) => ({ ...p, phoneNumber: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
          <button type="submit" disabled={busy} className="rounded-xl bg-[#0F1F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-50">
            Save Parent
          </button>
        </form>

        <form onSubmit={onLink} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-3">
          <select required value={linkForm.parentId} onChange={(e) => setLinkForm((p) => ({ ...p, parentId: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
            <option value="">Select Parent *</option>
            {parents.map((p) => <option key={p.id} value={p.id}>{p.user.name} ({p.user.email})</option>)}
          </select>
          <select required value={linkForm.studentId} onChange={(e) => setLinkForm((p) => ({ ...p, studentId: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
            <option value="">Select Student *</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.user.name} ({s.studentCode})</option>)}
          </select>
          <button type="submit" disabled={busy} className="rounded-xl border border-[#D4AF37] bg-[#0F1F4B] px-4 py-2 text-sm font-semibold text-[#D4AF37] hover:bg-[#1E3A8A] disabled:opacity-50">
            Link Parent → Student (1:N)
          </button>
        </form>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#0F1F4B] text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Parent Name</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Phone</th>
                <th className="px-4 py-3 font-semibold">Linked Children</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {parents.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">No parents found.</td></tr>
              ) : parents.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{p.user.name}</td>
                  <td className="px-4 py-3 text-slate-700">{p.user.email}</td>
                  <td className="px-4 py-3 text-slate-700">{p.user.phoneNumber || "-"}</td>
                  <td className="px-4 py-3 text-slate-700">
                    {p.students.length === 0 ? "-" : p.students.map((s) => `${s.user.name} (${s.studentCode})`).join(", ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
