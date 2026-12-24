"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";

type Student = {
  id: string;
  studentCode: string;
  qrCode: string;
  address?: string | null;
  firstEnrolledDate?: string | null;
  user: { id: string; name: string; email: string; phoneNumber?: string | null };
  parent?: { id: string; user: { name: string; phoneNumber?: string | null } } | null;
  enrollments: {
    id: string;
    status: string;
    batch: { batchCode: string };
    level: { levelCode: string };
    major: { majorCode: string };
  }[];
};

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const res = await fetch("/api/backend/users/students", { cache: "no-store" });
      const data = await res.json().catch(() => []);
      if (!res.ok) throw new Error(data?.message || `Request failed (${res.status})`);
      setStudents(Array.isArray(data) ? data : []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load students");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { const id = setTimeout(() => { void load(); }, 0); return () => clearTimeout(id); }, [load]);

  const filtered = students.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.studentCode.toLowerCase().includes(q) ||
      s.user.name.toLowerCase().includes(q) ||
      s.user.email.toLowerCase().includes(q)
    );
  });

  return (
    <AdminShell title="Students & Enrollments">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/student-service" className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-[#0F1F4B] hover:bg-slate-50">
              ← Student Service App
            </Link>
            <h1 className="text-2xl font-bold text-[#0F1F4B]">Students & Enrollments ({students.length})</h1>
          </div>
          <div className="flex gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code, name, email..."
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F1F4B]"
            />
            <button type="button" onClick={() => void load()} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-[#0F1F4B] hover:bg-slate-50">
              Refresh
            </button>
          </div>
        </div>

        {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#0F1F4B] text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Student Code</th>
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Email / Phone</th>
                <th className="px-4 py-3 font-semibold">Parent</th>
                <th className="px-4 py-3 font-semibold">Enrollments</th>
                <th className="px-4 py-3 font-semibold">QR Code</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No students found.</td></tr>
              ) : filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{s.studentCode}</td>
                  <td className="px-4 py-3 text-slate-800">{s.user.name}</td>
                  <td className="px-4 py-3 text-slate-700">
                    <div>{s.user.email}</div>
                    <div className="text-xs text-slate-500">{s.user.phoneNumber || "-"}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {s.parent ? `${s.parent.user.name} (${s.parent.user.phoneNumber || "-"})` : "-"}
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {s.enrollments.length === 0 ? "-" : s.enrollments.map((en) => (
                      <div key={en.id} className="text-xs">
                        {en.batch.batchCode} · {en.level.levelCode} · {en.major.majorCode} ({en.status})
                      </div>
                    ))}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{s.qrCode}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
