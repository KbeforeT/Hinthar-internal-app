"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";

type Enrollment = {
  id: string;
  batch: { batchCode: string };
  level: { levelCode: string };
  major: { majorCode: string };
};
type Student = {
  id: string;
  studentCode: string;
  user: { name: string; email: string };
  enrollments: Enrollment[];
};
type Payment = {
  id: string;
  studentId: string;
  enrollmentId: string;
  amount: string | number;
  paymentDate: string;
  status: "PENDING" | "PAID" | "OVERDUE";
  student: { studentCode: string; user: { name: string } };
  enrollment: Enrollment;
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

export default function FinancePaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [form, setForm] = useState({
    studentId: "",
    enrollmentId: "",
    amount: "",
    paymentDate: new Date().toISOString().slice(0, 10),
    status: "PENDING" as "PENDING" | "PAID" | "OVERDUE",
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    setErr("");
    try {
      const [pm, st] = await Promise.all([
        api<Payment[]>("payments"),
        api<Student[]>("users/students"),
      ]);
      setPayments(pm);
      setStudents(st);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load payments");
    }
  }, []);

  useEffect(() => { const id = setTimeout(() => { void load(); }, 0); return () => clearTimeout(id); }, [load]);

  const selectedStudent = students.find((s) => s.id === form.studentId);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await api("payments", "POST", {
        studentId: form.studentId,
        enrollmentId: form.enrollmentId,
        amount: Number(form.amount),
        paymentDate: form.paymentDate,
        status: form.status,
      });
      setMsg("Payment created.");
      setForm((p) => ({ ...p, enrollmentId: "", amount: "" }));
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to create payment");
    } finally {
      setBusy(false);
    }
  }

  async function updateStatus(id: string, status: "PENDING" | "PAID" | "OVERDUE") {
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await api(`payments/${encodeURIComponent(id)}/status`, "PATCH", { status });
      setMsg(`Payment marked ${status}.`);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to update status");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell title="Finance & Payment">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-[#0F1F4B]">Finance & Payments</h1>
          <Link href="/finance/payroll" className="rounded-xl bg-[#0F1F4B] px-4 py-2 text-sm font-semibold text-[#D4AF37] hover:bg-[#1E3A8A]">
            Teacher Payroll →
          </Link>
        </div>

        {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}
        {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{msg}</div>}

        <form onSubmit={onCreate} className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-6">
          <select
            required
            value={form.studentId}
            onChange={(e) => setForm((p) => ({ ...p, studentId: e.target.value, enrollmentId: "" }))}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]"
          >
            <option value="">Select Student *</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.user.name} ({s.studentCode})</option>)}
          </select>
          <select
            required
            value={form.enrollmentId}
            onChange={(e) => setForm((p) => ({ ...p, enrollmentId: e.target.value }))}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]"
          >
            <option value="">Select Enrollment *</option>
            {(selectedStudent?.enrollments || []).map((en) => (
              <option key={en.id} value={en.id}>{en.batch.batchCode} · {en.level.levelCode}</option>
            ))}
          </select>
          <input required type="number" step="0.01" min="0" placeholder="Amount" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
          <input required type="date" value={form.paymentDate} onChange={(e) => setForm((p) => ({ ...p, paymentDate: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
          <select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as "PENDING" | "PAID" | "OVERDUE" }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
            <option value="PENDING">PENDING</option>
            <option value="PAID">PAID</option>
            <option value="OVERDUE">OVERDUE</option>
          </select>
          <button type="submit" disabled={busy} className="rounded-xl bg-[#0F1F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-50">
            Save Payment
          </button>
        </form>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#0F1F4B] text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Student</th>
                <th className="px-4 py-3 font-semibold">Enrollment</th>
                <th className="px-4 py-3 font-semibold">Amount</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No payments recorded.</td></tr>
              ) : payments.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-700">{p.paymentDate}</td>
                  <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{p.student.user.name}</td>
                  <td className="px-4 py-3 text-slate-700">{p.enrollment.batch.batchCode} · {p.enrollment.level.levelCode}</td>
                  <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{String(p.amount)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.status === "PAID" ? "bg-emerald-50 text-emerald-700" : p.status === "OVERDUE" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5">
                      {p.status !== "PAID" && (
                        <button type="button" disabled={busy} onClick={() => void updateStatus(p.id, "PAID")} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white">PAID</button>
                      )}
                      {p.status !== "OVERDUE" && (
                        <button type="button" disabled={busy} onClick={() => void updateStatus(p.id, "OVERDUE")} className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white">OVERDUE</button>
                      )}
                    </div>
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
