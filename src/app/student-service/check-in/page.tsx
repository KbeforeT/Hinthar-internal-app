"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";

type Campus = { id: string; campusName: string };
type CheckIn = {
  id: string;
  checkinDate: string;
  scanTime: string;
  confirmedAt?: string | null;
  arrivalStatus: "PENDING" | "ARRIVED";
  student: { studentCode: string; user: { name: string } };
  campus: Campus;
};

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

export default function CheckInPage() {
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [campuses, setCampuses] = useState<Campus[]>([]);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [scanForm, setScanForm] = useState({ qrCode: "", campusId: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setErr("");
    try {
      const [ci, cp] = await Promise.all([
        api<CheckIn[]>(`checkin?date=${encodeURIComponent(date)}`),
        api<Campus[]>("users/campuses"),
      ]);
      setCheckIns(ci);
      setCampuses(cp);
      setScanForm((prev) => ({ ...prev, campusId: prev.campusId || cp[0]?.id || "" }));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load check-ins");
    }
  }, [date]);

  useEffect(() => { const id = setTimeout(() => { void load(); }, 0); return () => clearTimeout(id); }, [load]);

  async function onScan(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await api("checkin/scan", "POST", { ...scanForm, checkinDate: date });
      setMsg("QR scan recorded (PENDING confirmation).");
      setScanForm((p) => ({ ...p, qrCode: "" }));
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "QR scan failed");
    } finally {
      setBusy(false);
    }
  }

  async function onConfirm(id: string) {
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await api(`checkin/${encodeURIComponent(id)}/confirm`, "PATCH");
      setMsg("Arrival confirmed.");
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to confirm arrival");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell title="QR Check-In">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/student-service" className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-[#0F1F4B] hover:bg-slate-50">
              ← Student Service App
            </Link>
            <h1 className="text-2xl font-bold text-[#0F1F4B]">QR Check-In</h1>
          </div>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#0F1F4B]" />
        </div>

        {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}
        {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{msg}</div>}

        <form onSubmit={onScan} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-3">
          <input required placeholder="Scan or paste Student QR Code" value={scanForm.qrCode} onChange={(e) => setScanForm((p) => ({ ...p, qrCode: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
          <select required value={scanForm.campusId} onChange={(e) => setScanForm((p) => ({ ...p, campusId: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
            <option value="">Select Campus *</option>
            {campuses.map((c) => <option key={c.id} value={c.id}>{c.campusName}</option>)}
          </select>
          <button type="submit" disabled={busy} className="rounded-xl bg-[#0F1F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-50">
            Record QR Scan
          </button>
        </form>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#0F1F4B] text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Student</th>
                <th className="px-4 py-3 font-semibold">Campus</th>
                <th className="px-4 py-3 font-semibold">Scan Time</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {checkIns.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">No check-ins for {date}.</td></tr>
              ) : checkIns.map((ci) => (
                <tr key={ci.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{ci.student.user.name}</td>
                  <td className="px-4 py-3 text-slate-700">{ci.campus.campusName}</td>
                  <td className="px-4 py-3 text-slate-700">{new Date(ci.scanTime).toLocaleTimeString()}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ci.arrivalStatus === "ARRIVED" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                      {ci.arrivalStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {ci.arrivalStatus === "PENDING" ? (
                      <button type="button" disabled={busy} onClick={() => void onConfirm(ci.id)} className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
                        Confirm Arrived
                      </button>
                    ) : (
                      <span className="text-xs text-slate-500">Confirmed</span>
                    )}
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
