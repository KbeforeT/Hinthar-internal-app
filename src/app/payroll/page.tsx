"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { TeacherCohortWorkspace } from "@/components/TeacherCohortWorkspace";
import { PayrollCutoffPanel } from "@/features/reports/PayrollCutoffPanel";
import { schoolDate } from "@/lib/date-utils";

type TeacherOption = { id: string; fullName?: string; name?: string; teacherCode?: string };
type LevelOption = { id: string; title?: string; levelName?: string; levelCode?: string };
type RateItem = {
  id: string;
  teacherId: string;
  levelId: string;
  hourlyRate: string | number;
  effectiveFrom: string;
  level?: LevelOption | null;
  teacher?: { user?: { name?: string } } | null;
};
type PayrollLine = {
  id: string;
  sessionCount: number;
  levelTeachingHours: string | number;
  subtotalAmount: string | number;
  level?: LevelOption | null;
};
type PayrollItem = {
  id: string;
  teacherId: string;
  payPeriodStart: string;
  payPeriodEnd: string;
  totalTeachingHours: string | number;
  totalPayrollAmount: string | number;
  payrollStatus: string;
  teacher?: { user?: { name?: string } } | null;
  lines?: PayrollLine[];
};

function extractErr(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object") return fallback;
  const msg = (data as { message?: unknown }).message;
  if (Array.isArray(msg)) return msg.join(", ");
  if (typeof msg === "string" && msg.trim()) return msg;
  return fallback;
}

export default function PayrollPage() {
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [levels, setLevels] = useState<LevelOption[]>([]);
  const [rates, setRates] = useState<RateItem[]>([]);
  const [payrolls, setPayrolls] = useState<PayrollItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  const [rateForm, setRateForm] = useState({ teacherId: "", levelId: "", hourlyRate: "" });
  const [genForm, setGenForm] = useState(() => {
    const today = schoolDate();
    return { teacherId: "", payPeriodStart: `${today.slice(0, 7)}-01`, payPeriodEnd: today };
  });

  const loadV2 = useCallback(async () => {
    try {
      const [tRes, lRes, rRes, pRes] = await Promise.all([
        fetch("/api/teachers", { cache: "no-store" }),
        fetch("/api/levels", { cache: "no-store" }),
        fetch("/api/finance/rates", { cache: "no-store" }),
        fetch("/api/finance", { cache: "no-store" }),
      ]);
      const [tData, lData, rData, pData] = await Promise.all([
        tRes.json().catch(() => ({ teachers: [] })),
        lRes.json().catch(() => []),
        rRes.json().catch(() => []),
        pRes.json().catch(() => []),
      ]);
      setTeachers(Array.isArray(tData?.teachers) ? tData.teachers : []);
      setLevels(Array.isArray(lData) ? lData : []);
      setRates(Array.isArray(rData) ? rData : []);
      setPayrolls(Array.isArray(pData) ? pData : []);
    } catch {
      setError("Failed to load payroll data.");
    }
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(() => void loadV2());
    return () => cancelAnimationFrame(raf);
  }, [loadV2]);

  async function handleSetRate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setBanner("");
    try {
      const res = await fetch("/api/finance/rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teacherId: rateForm.teacherId,
          levelId: rateForm.levelId,
          hourlyRate: Number(rateForm.hourlyRate),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) setError(extractErr(data, "Could not save rate."));
      else {
        setBanner("Teacher level rate saved.");
        setRateForm((p) => ({ ...p, hourlyRate: "" }));
        await loadV2();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setBanner("");
    try {
      const res = await fetch("/api/finance/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(genForm),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) setError(extractErr(data, "Could not generate payroll."));
      else {
        setBanner("Payroll generated.");
        await loadV2();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmHours() {
    setBusy(true);
    setError("");
    setBanner("");
    try {
      const res = await fetch("/api/finance/teaching-hours/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(genForm.teacherId ? { teacherId: genForm.teacherId } : {}),
          from: genForm.payPeriodStart,
          to: genForm.payPeriodEnd,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) setError(extractErr(data, "Could not confirm teaching hours."));
      else setBanner(`Confirmed ${data?.sessionCount ?? 0} deduplicated session(s) for ${genForm.payPeriodStart} to ${genForm.payPeriodEnd}.`);
    } finally {
      setBusy(false);
    }
  }

  async function handleMarkPaid(id: string) {
    setBusy(true);
    setError("");
    setBanner("");
    try {
      const res = await fetch(`/api/finance/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "PAID" }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) setError(extractErr(data, "Could not mark payroll as PAID."));
      else {
        setBanner("Payroll marked PAID.");
        await loadV2();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell title="Payroll">
      <div className="mb-4 flex justify-end">
        <Link
          href="/teaching-hours"
          className="rounded-none border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-[var(--hinthar-navy)] hover:bg-zinc-50"
        >
          View teaching hours &rarr;
        </Link>
      </div>

      <section className="mb-5 space-y-4 rounded-none border border-zinc-200/80 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-sm">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">Teacher Rates &amp; Payroll</h3>
          <p className="text-xs text-zinc-500">
            Set hourly rates per level and generate payroll from deduplicated teaching hours.
          </p>
        </div>

        {error && (
          <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}
        {banner && (
          <div className="rounded-none border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] px-3 py-2 text-xs text-emerald-700">
            {banner}
          </div>
        )}

        <form onSubmit={handleSetRate} className="grid gap-3 sm:grid-cols-4 sm:items-end">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600">Teacher *</label>
            <select
              required
              value={rateForm.teacherId}
              onChange={(e) => setRateForm((p) => ({ ...p, teacherId: e.target.value }))}
              className="w-full rounded-none border border-zinc-300 bg-white px-3 py-1.5 text-xs"
            >
              <option value="">-- Teacher --</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName || t.name || t.teacherCode}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600">Level *</label>
            <select
              required
              value={rateForm.levelId}
              onChange={(e) => setRateForm((p) => ({ ...p, levelId: e.target.value }))}
              className="w-full rounded-none border border-zinc-300 bg-white px-3 py-1.5 text-xs"
            >
              <option value="">-- Level --</option>
              {levels.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.levelName || l.title || l.levelCode}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600">Hourly Rate (MMK) *</label>
            <input
              type="number"
              min={0}
              required
              value={rateForm.hourlyRate}
              onChange={(e) => setRateForm((p) => ({ ...p, hourlyRate: e.target.value }))}
              className="w-full rounded-none border border-zinc-300 px-3 py-1.5 text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--hinthar-navy-hover)] disabled:opacity-50"
          >
            Save Rate
          </button>
        </form>

        <form onSubmit={handleGenerate} className="grid gap-3 border-t border-zinc-100 pt-4 sm:grid-cols-4 sm:items-end">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600">Teacher *</label>
            <select
              required
              value={genForm.teacherId}
              onChange={(e) => setGenForm((p) => ({ ...p, teacherId: e.target.value }))}
              className="w-full rounded-none border border-zinc-300 bg-white px-3 py-1.5 text-xs"
            >
              <option value="">-- Teacher --</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName || t.name || t.teacherCode}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600">Period Start *</label>
            <input
              type="date"
              required
              value={genForm.payPeriodStart}
              onChange={(e) => setGenForm((p) => ({ ...p, payPeriodStart: e.target.value }))}
              className="w-full rounded-none border border-zinc-300 px-3 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600">Period End *</label>
            <input
              type="date"
              required
              value={genForm.payPeriodEnd}
              onChange={(e) => setGenForm((p) => ({ ...p, payPeriodEnd: e.target.value }))}
              className="w-full rounded-none border border-zinc-300 px-3 py-1.5 text-xs"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleConfirmHours()}
              className="flex-1 rounded-none border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 disabled:opacity-50"
            >
              Confirm Hours
            </button>
            <button
              type="submit"
              disabled={busy}
              className="flex-1 rounded-none bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-black disabled:opacity-50"
            >
              Generate Payroll
            </button>
          </div>
        </form>

        <div className="grid gap-4 lg:grid-cols-2 pt-2">
          <div className="overflow-hidden rounded-none border border-zinc-200/80">
            <div className="border-b border-zinc-200 bg-zinc-50 px-3 py-2 text-[11px] font-semibold uppercase text-zinc-500">
              Active Rates ({rates.length})
            </div>
            <table className="w-full text-left text-xs">
              <tbody className="divide-y divide-zinc-100">
                {rates.length === 0 ? (
                  <tr>
                    <td className="px-3 py-4 text-center text-zinc-400">No rates set yet.</td>
                  </tr>
                ) : (
                  rates.map((r) => (
                    <tr key={r.id}>
                      <td className="px-3 py-2 font-medium text-zinc-900">
                        {r.teacher?.user?.name || r.teacherId}
                      </td>
                      <td className="px-3 py-2 text-zinc-600">
                        {r.level?.levelName || r.level?.levelCode || r.levelId}
                      </td>
                      <td className="px-3 py-2 text-right font-mono">
                        {Number(r.hourlyRate).toLocaleString()} MMK/h
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="overflow-hidden rounded-none border border-zinc-200/80">
            <div className="border-b border-zinc-200 bg-zinc-50 px-3 py-2 text-[11px] font-semibold uppercase text-zinc-500">
              Generated Payroll ({payrolls.length})
            </div>
            <table className="w-full text-left text-xs">
              <tbody className="divide-y divide-zinc-100">
                {payrolls.length === 0 ? (
                  <tr>
                    <td className="px-3 py-4 text-center text-zinc-400">No payroll generated yet.</td>
                  </tr>
                ) : (
                  payrolls.map((p) => (
                    <tr key={p.id}>
                      <td className="px-3 py-2 font-medium text-zinc-900">
                        {p.teacher?.user?.name || p.teacherId}
                        <div className="font-mono text-[10px] text-zinc-500">
                          {p.payPeriodStart} → {p.payPeriodEnd}
                        </div>
                      </td>
                      <td className="px-3 py-2 font-mono">{String(p.totalTeachingHours)}h</td>
                      <td className="px-3 py-2 text-right font-mono font-semibold text-emerald-700">
                        {Number(p.totalPayrollAmount).toLocaleString()} MMK
                      </td>
                      <td className="px-3 py-2 text-right whitespace-nowrap space-x-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            p.payrollStatus === "PAID"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-zinc-100 text-zinc-700"
                          }`}
                        >
                          {p.payrollStatus}
                        </span>
                        {p.payrollStatus !== "PAID" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleMarkPaid(p.id)}
                            className="rounded border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] px-2 py-0.5 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                          >
                            Mark PAID
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <PayrollCutoffPanel />
      <TeacherCohortWorkspace initialScreen="payroll" hideBackFromPayroll />
    </AdminShell>
  );
}
