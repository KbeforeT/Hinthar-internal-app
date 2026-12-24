"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";

type Teacher = { id: string; teacherCode: string; user: { name: string } };
type Level = { id: string; levelCode: string; levelName: string };
type Rate = { id: string; hourlyRate: string | number; effectiveFrom: string; level: Level; teacher: Teacher };
type Payroll = {
  id: string;
  payPeriodStart: string;
  payPeriodEnd: string;
  totalTeachingHours: string | number;
  totalPayrollAmount: string | number;
  payrollStatus: string;
  teacher: Teacher;
  lines: { id: string; sessionCount: number; levelTeachingHours: string | number; subtotalAmount: string | number; level: Level }[];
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

export default function PayrollPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [rates, setRates] = useState<Rate[]>([]);
  const [payrolls, setPayrolls] = useState<Payroll[]>([]);
  const [rateForm, setRateForm] = useState({ teacherId: "", levelId: "", hourlyRate: "" });
  const [genForm, setGenForm] = useState({
    teacherId: "",
    payPeriodStart: new Date().toISOString().slice(0, 7) + "-01",
    payPeriodEnd: new Date().toISOString().slice(0, 10),
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setErr("");
    try {
      const [tc, lv, rt, py] = await Promise.all([
        api<Teacher[]>("resources/teachers"),
        api<Level[]>("resources/levels"),
        api<Rate[]>("payroll/rates"),
        api<Payroll[]>("payroll"),
      ]);
      setTeachers(tc);
      setLevels(lv);
      setRates(rt);
      setPayrolls(py);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load payroll");
    }
  }, []);

  useEffect(() => { const id = setTimeout(() => { void load(); }, 0); return () => clearTimeout(id); }, [load]);

  async function onSetRate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await api("payroll/rates", "POST", { ...rateForm, hourlyRate: Number(rateForm.hourlyRate) });
      setMsg("Teacher level rate saved.");
      setRateForm({ teacherId: "", levelId: "", hourlyRate: "" });
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to set rate");
    } finally {
      setBusy(false);
    }
  }

  async function onGenerate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await api("payroll/generate", "POST", genForm);
      setMsg("Payroll generated.");
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to generate payroll");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell title="Payroll">
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <Link href="/finance" className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-[#0F1F4B] hover:bg-slate-50">
            ← Finance & Payment
          </Link>
          <h1 className="text-2xl font-bold text-[#0F1F4B]">Teacher Level Rates & Payroll</h1>
        </div>

        {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}
        {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{msg}</div>}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <form onSubmit={onSetRate} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-bold text-[#0F1F4B]">Set Teacher Level Hourly Rate</h2>
            <select required value={rateForm.teacherId} onChange={(e) => setRateForm((p) => ({ ...p, teacherId: e.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
              <option value="">Select Teacher *</option>
              {teachers.map((t) => <option key={t.id} value={t.id}>{t.user.name}</option>)}
            </select>
            <select required value={rateForm.levelId} onChange={(e) => setRateForm((p) => ({ ...p, levelId: e.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
              <option value="">Select Level *</option>
              {levels.map((l) => <option key={l.id} value={l.id}>{l.levelCode} — {l.levelName}</option>)}
            </select>
            <input required type="number" step="0.01" min="0" placeholder="Hourly Rate" value={rateForm.hourlyRate} onChange={(e) => setRateForm((p) => ({ ...p, hourlyRate: e.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
            <button type="submit" disabled={busy} className="rounded-xl bg-[#0F1F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-50">Save Rate</button>
          </form>

          <form onSubmit={onGenerate} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-bold text-[#0F1F4B]">Generate Payroll for Period</h2>
            <select required value={genForm.teacherId} onChange={(e) => setGenForm((p) => ({ ...p, teacherId: e.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
              <option value="">Select Teacher *</option>
              {teachers.map((t) => <option key={t.id} value={t.id}>{t.user.name}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input required type="date" value={genForm.payPeriodStart} onChange={(e) => setGenForm((p) => ({ ...p, payPeriodStart: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
              <input required type="date" value={genForm.payPeriodEnd} onChange={(e) => setGenForm((p) => ({ ...p, payPeriodEnd: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
            </div>
            <button type="submit" disabled={busy} className="rounded-xl border border-[#D4AF37] bg-[#0F1F4B] px-4 py-2 text-sm font-semibold text-[#D4AF37] hover:bg-[#1E3A8A] disabled:opacity-50">Generate Payroll</button>
          </form>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#0F1F4B] text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Teacher</th>
                <th className="px-4 py-3 font-semibold">Period</th>
                <th className="px-4 py-3 font-semibold">Hours</th>
                <th className="px-4 py-3 font-semibold">Amount</th>
                <th className="px-4 py-3 font-semibold">By Level</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payrolls.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No payroll records found.</td></tr>
              ) : payrolls.map((py) => (
                <tr key={py.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{py.teacher.user.name}</td>
                  <td className="px-4 py-3 text-slate-700">{py.payPeriodStart} → {py.payPeriodEnd}</td>
                  <td className="px-4 py-3 text-slate-700">{String(py.totalTeachingHours)}h</td>
                  <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{String(py.totalPayrollAmount)}</td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    {py.lines.map((l) => `${l.level.levelCode}: ${l.levelTeachingHours}h = ${l.subtotalAmount}`).join(" · ")}
                  </td>
                  <td className="px-4 py-3">{py.payrollStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-4 py-3 text-sm font-bold text-[#0F1F4B]">Active Teacher Level Rates ({rates.length})</div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-[#0F1F4B]">
              <tr>
                <th className="px-4 py-2 font-semibold">Teacher</th>
                <th className="px-4 py-2 font-semibold">Level</th>
                <th className="px-4 py-2 font-semibold">Hourly Rate</th>
                <th className="px-4 py-2 font-semibold">Effective From</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rates.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-500">No rates configured yet.</td></tr>
              ) : rates.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2 font-medium text-[#0F1F4B]">{r.teacher.user.name}</td>
                  <td className="px-4 py-2 text-slate-700">{r.level.levelCode}</td>
                  <td className="px-4 py-2 text-slate-700">{String(r.hourlyRate)}</td>
                  <td className="px-4 py-2 text-slate-500">{r.effectiveFrom.slice(0, 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
