"use client";

import React, { useEffect, useState } from "react";
import { V2PageHeader } from "@/components/V2PageHeader";
import { v2Fetch, type V2Level } from "@/lib/v2-api";

interface PayrollRow {
  id: string;
  payPeriodStart: string;
  payPeriodEnd: string;
  totalTeachingHours: string | number;
  totalPayrollAmount: string | number;
  payrollStatus: string;
  teacher?: { user: { name: string } };
  lines: Array<{
    id: string;
    sessionCount: number;
    levelTeachingHours: string | number;
    subtotalAmount: string | number;
    level?: V2Level;
  }>;
}
interface Option { id: string; label: string; }

export default function V2PayrollPage() {
  const [payrolls, setPayrolls] = useState<PayrollRow[]>([]);
  const [teachers, setTeachers] = useState<Option[]>([]);
  const [levels, setLevels] = useState<Option[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [teacherId, setTeacherId] = useState("");
  const [levelId, setLevelId] = useState("");
  const [hourlyRate, setHourlyRate] = useState("15000");
  const [payStart, setPayStart] = useState("2026-12-01");
  const [payEnd, setPayEnd] = useState("2026-12-31");

  async function loadAll() {
    const [pr, tc, lv] = await Promise.all([
      v2Fetch<PayrollRow[]>("payroll").catch(() => []),
      v2Fetch<Array<{ id: string; user: { name: string } }>>("resources/teachers").catch(() => []),
      v2Fetch<V2Level[]>("resources/levels").catch(() => []),
    ]);
    setPayrolls(pr);
    setTeachers(tc.map((x) => ({ id: x.id, label: x.user.name })));
    setLevels(lv.map((x) => ({ id: x.id, label: x.levelCode })));
    if (tc[0]) setTeacherId((p) => p || tc[0].id);
    if (lv[0]) setLevelId((p) => p || lv[0].id);
  }

  useEffect(() => {
    void Promise.resolve().then(() => void loadAll());
  }, []);

  async function runAction(fn: () => Promise<unknown>, okText: string) {
    setMsg(null); setErr(null);
    try { await fn(); setMsg(okText); await loadAll(); } catch (e) { setErr((e as Error).message); }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B]">
      <V2PageHeader title="Teacher Level-Based Payroll" subtitle="Swimlane 8 • Aggregate Professional Teaching Hours per Level × Hourly Rate" />
      <main className="max-w-6xl mx-auto px-6 py-6 space-y-6">
        {msg && <div className="rounded-lg bg-[#ECFDF5] border border-[#10B981] text-[#065F46] px-4 py-3 text-sm font-medium">{msg}</div>}
        {err && <div className="rounded-lg bg-[#FEF2F2] border border-[#EF4444] text-[#991B1B] px-4 py-3 text-sm font-medium">{err}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <form onSubmit={(e) => { e.preventDefault(); void runAction(() => v2Fetch("payroll/rates", { method: "POST", body: JSON.stringify({ teacherId, levelId, hourlyRate: Number(hourlyRate) }) }), "Teacher level hourly rate saved."); }} className="bg-white rounded-xl border border-[#E2E8F0] p-5 space-y-3">
            <h2 className="font-bold text-[#0F1F4B]">Set Teacher Level Rate (Finance)</h2>
            <div className="grid grid-cols-2 gap-2">
              <select value={teacherId} onChange={(e) => setTeacherId(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2 py-2 text-sm bg-white">{teachers.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
              <select value={levelId} onChange={(e) => setLevelId(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2 py-2 text-sm bg-white">{levels.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
            </div>
            <input value={hourlyRate} onChange={(e) => setHourlyRate(e.target.value)} placeholder="Hourly Rate" className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
            <button type="submit" className="w-full rounded-lg py-2 text-sm font-semibold bg-[#1E3A8A] text-white hover:bg-[#1E40AF] cursor-pointer">Save Rate</button>
          </form>

          <form onSubmit={(e) => { e.preventDefault(); void runAction(() => v2Fetch("payroll/generate", { method: "POST", body: JSON.stringify({ teacherId, payPeriodStart: payStart, payPeriodEnd: payEnd }) }), "Payroll generated from TeacherAttendance hours."); }} className="bg-white rounded-xl border border-[#E2E8F0] p-5 space-y-3">
            <h2 className="font-bold text-[#0F1F4B]">Generate Period Payroll (Finance)</h2>
            <select value={teacherId} onChange={(e) => setTeacherId(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">{teachers.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={payStart} onChange={(e) => setPayStart(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2 py-2 text-sm" />
              <input type="date" value={payEnd} onChange={(e) => setPayEnd(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2 py-2 text-sm" />
            </div>
            <button type="submit" className="w-full rounded-lg py-2 text-sm font-semibold bg-[#D4AF37] text-[#0F1F4B] hover:bg-[#B8941F] cursor-pointer">Generate Payroll</button>
          </form>
        </div>

        <section className="bg-white rounded-xl border border-[#E2E8F0] p-5 space-y-3">
          <h2 className="font-bold text-[#0F1F4B]">Generated Payroll Statements ({payrolls.length})</h2>
          <table className="w-full text-sm border-collapse">
            <thead><tr className="bg-[#0F1F4B] text-white text-left"><th className="p-3">Teacher</th><th className="p-3">Period</th><th className="p-3">Hours</th><th className="p-3">Total Amount</th><th className="p-3">Status</th></tr></thead>
            <tbody>
              {payrolls.map((p) => (
                <tr key={p.id} className="border-b border-[#E2E8F0]">
                  <td className="p-3 font-semibold">{p.teacher?.user.name}</td>
                  <td className="p-3">{p.payPeriodStart} → {p.payPeriodEnd}</td>
                  <td className="p-3">{String(p.totalTeachingHours)}</td>
                  <td className="p-3 font-bold text-[#1E3A8A]">{String(p.totalPayrollAmount)}</td>
                  <td className="p-3"><span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-[#FBF5E1] text-[#92400E] border border-[#D4AF37]">{p.payrollStatus}</span></td>
                </tr>
              ))}
              {!payrolls.length && <tr><td colSpan={5} className="p-4 text-center text-[#64748B]">No payroll generated yet.</td></tr>}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}
