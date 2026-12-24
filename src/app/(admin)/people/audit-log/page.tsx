"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";

type ActionLog = {
  id: string;
  action: string;
  targetEntity: string;
  targetId?: string | null;
  createdAt: string;
  user: { name: string; email: string; role: string };
};

export default function ActionLogPage() {
  const [logs, setLogs] = useState<ActionLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const res = await fetch("/api/backend/users/action-logs", { cache: "no-store" });
      const data = await res.json().catch(() => []);
      if (!res.ok) throw new Error(data?.message || `Request failed (${res.status})`);
      setLogs(Array.isArray(data) ? data : []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load action logs");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { const id = setTimeout(() => { void load(); }, 0); return () => clearTimeout(id); }, [load]);

  return (
    <AdminShell title="Action Log">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-[#0F1F4B]">Action Log</h1>
          <button type="button" onClick={() => void load()} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-[#0F1F4B] hover:bg-slate-50">
            Refresh
          </button>
        </div>

        {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#0F1F4B] text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Timestamp</th>
                <th className="px-4 py-3 font-semibold">Actor</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Loading...</td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No action logs recorded yet.</td></tr>
              ) : logs.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-xs text-slate-600">{new Date(l.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{l.user.name}</td>
                  <td className="px-4 py-3 text-slate-700">{l.user.role}</td>
                  <td className="px-4 py-3 font-mono text-xs text-[#0F1F4B]">{l.action}</td>
                  <td className="px-4 py-3 text-slate-700">{l.targetEntity}{l.targetId ? ` (${l.targetId.slice(0, 8)}…)` : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
