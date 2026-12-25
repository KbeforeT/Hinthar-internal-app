"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { schoolDate } from "@/lib/date-utils";

type CampusItem = { id: string; name: string };
type StudentItem = { id: number; uniqueCode: string; name: string; className?: string | null };
type FeeItem = {
  id: string;
  title: string;
  amountMmk: number;
  frequency: string;
  campus?: CampusItem | null;
};
type PaymentItem = {
  id: string;
  amountMmk: number;
  method: string;
  reference?: string | null;
  paidAt: string;
};
type InvoiceItem = {
  id: string;
  invoiceNo: string;
  title: string;
  totalMmk: number;
  paidMmk: number;
  dueDate?: string | null;
  status: string;
  student?: StudentItem | null;
  campus?: CampusItem | null;
  payments?: PaymentItem[];
};
type ExpenseItem = {
  id: string;
  month: string;
  category: string;
  title: string;
  amountMmk: number;
  spentAt: string;
  campus?: CampusItem | null;
};
type FinanceSummary = {
  month: string;
  totalCollectedMmk: number;
  totalExpensesMmk: number;
  lockedPayrollMmk: number;
  outstandingMmk: number;
  netMmk: number;
};

function buildMonths(): { value: string; label: string }[] {
  const names = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth() + 2, 1);
  const out: { value: string; label: string }[] = [];
  for (let i = 0; i < 18; i++) {
    const d = new Date(base.getFullYear(), base.getMonth() - i, 1);
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    out.push({ value, label: `${names[d.getMonth()]} ${d.getFullYear()}` });
  }
  return out;
}

export default function FinancePage() {
  const monthOptions = useMemo(() => buildMonths(), []);
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const [campusId, setCampusId] = useState("");
  const [activeApp, setActiveApp] = useState<"hub" | "accounting" | "payment">("hub");
  const [tab, setTab] = useState<"invoices" | "expenses" | "fees">("invoices");

  const [campuses, setCampuses] = useState<CampusItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [fees, setFees] = useState<FeeItem[]>([]);

  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");
  const [busy, setBusy] = useState(false);

  const [invForm, setInvForm] = useState({
    studentId: "",
    title: "Monthly Tuition",
    totalMmk: "",
    campusId: "",
    dueDate: "",
  });

  const [payModal, setPayModal] = useState<InvoiceItem | null>(null);
  const [payForm, setPayForm] = useState({ amountMmk: "", method: "CASH", reference: "", note: "" });

  const [expForm, setExpForm] = useState(() => ({
    title: "",
    category: "OPERATIONS",
    amountMmk: "",
    campusId: "",
    spentAt: schoolDate(),
  }));

  const [feeForm, setFeeForm] = useState({
    title: "",
    amountMmk: "",
    frequency: "MONTHLY",
    campusId: "",
  });

  const loadAll = useCallback(async () => {
    setError("");
    try {
      const qs = new URLSearchParams({ month });
      if (campusId) qs.set("campusId", campusId);

      const [sumRes, invRes, expRes, feeRes, cmpRes, stRes] = await Promise.all([
        fetch(`/api/finance/summary?${qs.toString()}`, { cache: "no-store" }),
        fetch(`/api/finance/invoices${campusId ? `?campusId=${encodeURIComponent(campusId)}` : ""}`, { cache: "no-store" }),
        fetch(`/api/finance/expenses?${qs.toString()}`, { cache: "no-store" }),
        fetch("/api/finance/fee-structures", { cache: "no-store" }),
        fetch("/api/campuses", { cache: "no-store" }),
        fetch("/api/students", { cache: "no-store" }),
      ]);

      const [sumData, invData, expData, feeData, cmpData, stData] = await Promise.all([
        sumRes.json().catch(() => null),
        invRes.json().catch(() => []),
        expRes.json().catch(() => []),
        feeRes.json().catch(() => []),
        cmpRes.json().catch(() => []),
        stRes.json().catch(() => ({})),
      ]);

      if (sumRes.ok && sumData) setSummary(sumData);
      setInvoices(Array.isArray(invData) ? invData : []);
      setExpenses(Array.isArray(expData) ? expData : []);
      setFees(Array.isArray(feeData) ? feeData : []);
      setCampuses(Array.isArray(cmpData) ? cmpData : []);
      const stList = Array.isArray(stData?.students)
        ? stData.students
        : Array.isArray(stData)
          ? stData
          : [];
      setStudents(stList);
    } catch {
      setError("Failed to load finance data.");
    }
  }, [month, campusId]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      void loadAll();
    });
    return () => cancelAnimationFrame(raf);
  }, [loadAll]);

  async function handleCreateInvoice(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setBanner("");
    try {
      const res = await fetch("/api/finance/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: Number(invForm.studentId),
          title: invForm.title,
          totalMmk: Number(invForm.totalMmk),
          campusId: invForm.campusId || undefined,
          dueDate: invForm.dueDate || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.message || "Could not create invoice.");
      } else {
        setBanner(`Invoice ${data?.invoiceNo || ""} created.`);
        setInvForm((p) => ({ ...p, totalMmk: "" }));
        await loadAll();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payModal) return;
    setBusy(true);
    setError("");
    setBanner("");
    try {
      const res = await fetch(`/api/finance/invoices/${encodeURIComponent(payModal.id)}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountMmk: Number(payForm.amountMmk),
          method: payForm.method,
          reference: payForm.reference || undefined,
          note: payForm.note || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.message || "Could not record payment.");
      } else {
        setBanner("Payment recorded in append-only ledger.");
        setPayModal(null);
        setPayForm({ amountMmk: "", method: "CASH", reference: "", note: "" });
        await loadAll();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateExpense(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setBanner("");
    try {
      const res = await fetch("/api/finance/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...expForm,
          month,
          amountMmk: Number(expForm.amountMmk),
          campusId: expForm.campusId || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.message || "Could not record expense.");
      } else {
        setBanner("Expense recorded.");
        setExpForm((p) => ({ ...p, title: "", amountMmk: "" }));
        await loadAll();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateFee(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setBanner("");
    try {
      const res = await fetch("/api/finance/fee-structures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...feeForm,
          amountMmk: Number(feeForm.amountMmk),
          campusId: feeForm.campusId || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.message || "Could not create fee structure.");
      } else {
        setBanner("Fee structure saved.");
        setFeeForm((p) => ({ ...p, title: "", amountMmk: "" }));
        await loadAll();
      }
    } finally {
      setBusy(false);
    }
  }

  const titleMap = {
    hub: "Finance",
    accounting: "Finance & Accounting",
    payment: "Payment",
  } as const;

  return (
    <AdminShell title={titleMap[activeApp]}>
      {activeApp === "hub" ? (
        <div className="space-y-4 pt-2">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-zinc-900">Finance</h1>
            <span
              title="Fees, invoices, and expenses rules are pending Hinthar Finance Department sign-off. Payroll rules are active."
              className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800"
            >
              Preview
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 max-w-2xl">
            <button
              type="button"
              onClick={() => {
                setActiveApp("accounting");
                setTab("expenses");
              }}
              className="group flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-zinc-900 hover:shadow-md min-h-[128px]"
            >
              <div>
                <p className="text-sm font-bold text-zinc-900">Finance</p>
                <p className="mt-1 text-xs text-zinc-500">
                  Monthly net summary, expenses &amp; fee structures.
                </p>
              </div>
              <span className="mt-4 text-[11px] font-semibold uppercase tracking-wide text-[#2E4777] group-hover:underline">
                Open &rarr;
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveApp("payment");
                setTab("invoices");
              }}
              className="group flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-zinc-900 hover:shadow-md min-h-[128px]"
            >
              <div>
                <p className="text-sm font-bold text-zinc-900">Payment</p>
                <p className="mt-1 text-xs text-zinc-500">
                  Student invoices &amp; payment records.
                </p>
              </div>
              <span className="mt-4 text-[11px] font-semibold uppercase tracking-wide text-[#2E4777] group-hover:underline">
                Open &rarr;
              </span>
            </button>

            <Link
              href="/payroll"
              className="group flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-zinc-900 hover:shadow-md min-h-[128px]"
            >
              <div>
                <p className="text-sm font-bold text-zinc-900">Payroll</p>
                <p className="mt-1 text-xs text-zinc-500">
                  Teacher hours, monthly lock &amp; MMK pay.
                </p>
              </div>
              <span className="mt-4 text-[11px] font-semibold uppercase tracking-wide text-[#2E4777] group-hover:underline">
                Open &rarr;
              </span>
            </Link>
          </div>
        </div>
      ) : (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveApp("hub")}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
            >
              &larr; Back
            </button>
            <div>
              <h1 className="text-xl font-bold text-zinc-900">
                {activeApp === "payment" ? "Payment (MMK)" : "Finance & Accounting (MMK)"}
              </h1>
              <p className="text-xs text-zinc-500">
                {activeApp === "payment"
                  ? "Student invoices and append-only payment records."
                  : "Campus expenses, fee structures, and monthly net summary."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-semibold text-zinc-900"
            >
              {monthOptions.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            <select
              value={campusId}
              onChange={(e) => setCampusId(e.target.value)}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-medium text-zinc-800"
            >
              <option value="">All Campuses</option>
              {campuses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {banner && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {banner}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <p className="text-[11px] font-semibold uppercase text-emerald-600">Collected ({month})</p>
            <p className="mt-1 text-xl font-bold text-emerald-700">
              {(summary?.totalCollectedMmk ?? 0).toLocaleString()} MMK
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <p className="text-[11px] font-semibold uppercase text-amber-600">Outstanding</p>
            <p className="mt-1 text-xl font-bold text-amber-700">
              {(summary?.outstandingMmk ?? 0).toLocaleString()} MMK
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <p className="text-[11px] font-semibold uppercase text-red-600">Expenses</p>
            <p className="mt-1 text-xl font-bold text-red-700">
              {(summary?.totalExpensesMmk ?? 0).toLocaleString()} MMK
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <p className="text-[11px] font-semibold uppercase text-zinc-500">Locked Payroll</p>
            <p className="mt-1 text-xl font-bold text-zinc-900">
              {(summary?.lockedPayrollMmk ?? 0).toLocaleString()} MMK
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-4">
            <p className="text-[11px] font-semibold uppercase text-zinc-500">Net Balance</p>
            <p className="mt-1 text-xl font-bold text-zinc-900">
              {(summary?.netMmk ?? 0).toLocaleString()} MMK
            </p>
          </div>
        </div>

        {activeApp === "accounting" && (
          <div className="flex gap-2 border-b border-zinc-200 pb-2">
            {(["expenses", "fees"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                  tab === t
                    ? "bg-zinc-900 text-white"
                    : "border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
                }`}
              >
                {t === "fees" ? "Fee Structures" : t}
              </button>
            ))}
          </div>
        )}

        {tab === "invoices" && (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateInvoice}
              className="grid gap-3 rounded-2xl border border-zinc-200 bg-white p-5 sm:grid-cols-5 sm:items-end"
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Student *</label>
                <select
                  required
                  value={invForm.studentId}
                  onChange={(e) => setInvForm({ ...invForm, studentId: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">-- Select Student --</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.uniqueCode})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Title *</label>
                <input
                  required
                  value={invForm.title}
                  onChange={(e) => setInvForm({ ...invForm, title: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Amount (MMK) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={invForm.totalMmk}
                  onChange={(e) => setInvForm({ ...invForm, totalMmk: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Due Date</label>
                <input
                  type="date"
                  value={invForm.dueDate}
                  onChange={(e) => setInvForm({ ...invForm, dueDate: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-black disabled:opacity-50"
              >
                + Issue Invoice
              </button>
            </form>

            <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold uppercase text-zinc-500">
                  <tr>
                    <th className="px-4 py-3">Invoice</th>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Paid</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {invoices.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-xs text-zinc-500">
                        No invoices yet.
                      </td>
                    </tr>
                  ) : (
                    invoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-zinc-50">
                        <td className="px-4 py-3 font-mono text-xs">{inv.invoiceNo}</td>
                        <td className="px-4 py-3 font-medium text-zinc-900">
                          {inv.student?.name || "-"}
                        </td>
                        <td className="px-4 py-3 text-xs text-zinc-700">{inv.title}</td>
                        <td className="px-4 py-3 font-mono text-xs">
                          {inv.totalMmk.toLocaleString()} MMK
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-emerald-700">
                          {inv.paidMmk.toLocaleString()} MMK
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              inv.status === "PAID"
                                ? "bg-emerald-100 text-emerald-700"
                                : inv.status === "PARTIAL"
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-red-100 text-red-700"
                            }`}
                          >
                            {inv.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setPayModal(inv);
                              setPayForm({
                                amountMmk: String(Math.max(0, inv.totalMmk - inv.paidMmk)),
                                method: "CASH",
                                reference: "",
                                note: "",
                              });
                            }}
                            className="rounded border border-zinc-300 px-2.5 py-1 text-xs font-medium hover:bg-zinc-100"
                          >
                            + Payment
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "expenses" && (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateExpense}
              className="grid gap-3 rounded-2xl border border-zinc-200 bg-white p-5 sm:grid-cols-5 sm:items-end"
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Title *</label>
                <input
                  required
                  value={expForm.title}
                  onChange={(e) => setExpForm({ ...expForm, title: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Category</label>
                <input
                  value={expForm.category}
                  onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Amount (MMK) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={expForm.amountMmk}
                  onChange={(e) => setExpForm({ ...expForm, amountMmk: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Campus</label>
                <select
                  value={expForm.campusId}
                  onChange={(e) => setExpForm({ ...expForm, campusId: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">All / Shared</option>
                  {campuses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-black disabled:opacity-50"
              >
                + Add Expense
              </button>
            </form>

            <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold uppercase text-zinc-500">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Campus</th>
                    <th className="px-4 py-3">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {expenses.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-xs text-zinc-500">
                        No expenses for {month}.
                      </td>
                    </tr>
                  ) : (
                    expenses.map((ex) => (
                      <tr key={ex.id}>
                        <td className="px-4 py-3 font-mono text-xs">{ex.spentAt}</td>
                        <td className="px-4 py-3 font-medium text-zinc-900">{ex.title}</td>
                        <td className="px-4 py-3 text-xs text-zinc-600">{ex.category}</td>
                        <td className="px-4 py-3 text-xs text-zinc-600">{ex.campus?.name || "Shared"}</td>
                        <td className="px-4 py-3 font-mono text-xs text-red-700">
                          {ex.amountMmk.toLocaleString()} MMK
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "fees" && (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateFee}
              className="grid gap-3 rounded-2xl border border-zinc-200 bg-white p-5 sm:grid-cols-4 sm:items-end"
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Fee Title *</label>
                <input
                  required
                  placeholder="e.g. IGCSE Monthly Tuition"
                  value={feeForm.title}
                  onChange={(e) => setFeeForm({ ...feeForm, title: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Amount (MMK) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={feeForm.amountMmk}
                  onChange={(e) => setFeeForm({ ...feeForm, amountMmk: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Frequency</label>
                <select
                  value={feeForm.frequency}
                  onChange={(e) => setFeeForm({ ...feeForm, frequency: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="MONTHLY">Monthly</option>
                  <option value="TERM">Per Term</option>
                  <option value="ONE_TIME">One Time</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-black disabled:opacity-50"
              >
                + Save Fee Structure
              </button>
            </form>

            <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold uppercase text-zinc-500">
                  <tr>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">Frequency</th>
                    <th className="px-4 py-3">Campus</th>
                    <th className="px-4 py-3">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {fees.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-xs text-zinc-500">
                        No fee structures yet.
                      </td>
                    </tr>
                  ) : (
                    fees.map((f) => (
                      <tr key={f.id}>
                        <td className="px-4 py-3 font-medium text-zinc-900">{f.title}</td>
                        <td className="px-4 py-3 text-xs text-zinc-600">{f.frequency}</td>
                        <td className="px-4 py-3 text-xs text-zinc-600">{f.campus?.name || "All"}</td>
                        <td className="px-4 py-3 font-mono text-xs">{f.amountMmk.toLocaleString()} MMK</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {payModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <form
              onSubmit={handleRecordPayment}
              className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                <div>
                  <h3 className="text-base font-bold text-zinc-900">Record Payment</h3>
                  <p className="text-xs text-zinc-500">
                    {payModal.invoiceNo} · {payModal.student?.name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPayModal(null)}
                  className="rounded border border-zinc-300 px-2.5 py-1 text-xs"
                >
                  ✕
                </button>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Amount (MMK) *</label>
                <input
                  type="number"
                  required
                  value={payForm.amountMmk}
                  onChange={(e) => setPayForm({ ...payForm, amountMmk: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Method</label>
                <select
                  value={payForm.method}
                  onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                >
                  <option value="CASH">Cash</option>
                  <option value="BANK">Bank Transfer</option>
                  <option value="KBZPAY">KBZPay</option>
                  <option value="WAVEPAY">WavePay</option>
                  <option value="ADJUSTMENT">Adjustment / Reversal</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">Reference / Note</label>
                <input
                  value={payForm.reference}
                  onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })}
                  placeholder="Receipt # or transaction ref"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayModal(null)}
                  className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-black"
                >
                  {busy ? "Saving..." : "Save Payment"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
      )}
    </AdminShell>
  );
}
