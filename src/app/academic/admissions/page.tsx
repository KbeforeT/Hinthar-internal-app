"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";

type QuestionItem = {
  id: string;
  quizTitle: string;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  points: number;
};

type PlacementTestItem = {
  id: string;
  applicantName: string;
  email: string;
  phoneNumber?: string | null;
  quizTitle: string;
  totalScore: number;
  maxScore: number;
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
  resultReleaseDate?: string | null;
  reviewNote?: string | null;
  registerDate: string;
};

function extractErr(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object") return fallback;
  const msg = (data as { message?: unknown }).message;
  if (Array.isArray(msg)) return msg.join(", ");
  if (typeof msg === "string" && msg.trim()) return msg;
  return fallback;
}

export default function AcademicAdmissionsPage() {
  const [tab, setTab] = useState<"tests" | "quizzes">("tests");
  const [statusFilter, setStatusFilter] = useState<"" | "PENDING" | "APPROVED" | "REJECTED">("");
  const [quizFilter, setQuizFilter] = useState("");
  const [quizzes, setQuizzes] = useState<string[]>([]);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [tests, setTests] = useState<PlacementTestItem[]>([]);
  const [releaseDates, setReleaseDates] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  const [qForm, setQForm] = useState({
    quizTitle: "",
    questionText: "",
    optionA: "",
    optionB: "",
    optionC: "",
    optionD: "",
    correctOption: "A" as "A" | "B" | "C" | "D",
    points: "1",
  });

  const loadAll = useCallback(async () => {
    try {
      const tQs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : "";
      const qQs = quizFilter ? `?quizTitle=${encodeURIComponent(quizFilter)}` : "";
      const [qzRes, qsRes, ptRes] = await Promise.all([
        fetch("/api/backend/admissions/quizzes", { cache: "no-store" }),
        fetch(`/api/backend/admissions/placement-questions/public${qQs}`, { cache: "no-store" }),
        fetch(`/api/backend/admissions/placement-tests${tQs}`, { cache: "no-store" }),
      ]);
      const [qzData, qsData, ptData] = await Promise.all([
        qzRes.json().catch(() => []),
        qsRes.json().catch(() => []),
        ptRes.json().catch(() => []),
      ]);
      setQuizzes(Array.isArray(qzData) ? qzData : []);
      setQuestions(Array.isArray(qsData) ? qsData : []);
      setTests(Array.isArray(ptData) ? ptData : []);
    } catch {
      setError("Failed to load admissions data.");
    }
  }, [statusFilter, quizFilter]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => void loadAll());
    return () => cancelAnimationFrame(raf);
  }, [loadAll]);

  async function handleCreateQuestion(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setBanner("");
    try {
      const res = await fetch("/api/backend/admissions/placement-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...qForm,
          points: Number(qForm.points || 1),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) setError(extractErr(data, "Could not create question."));
      else {
        setBanner("Quiz question added.");
        setQForm((p) => ({
          ...p,
          questionText: "",
          optionA: "",
          optionB: "",
          optionC: "",
          optionD: "",
        }));
        await loadAll();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleReviewTest(id: string, approvalStatus: "APPROVED" | "REJECTED") {
    setBusy(true);
    setError("");
    setBanner("");
    try {
      const body: Record<string, unknown> = { approvalStatus };
      if (releaseDates[id]) body.resultReleaseDate = releaseDates[id];
      if (notes[id]?.trim()) body.reviewNote = notes[id].trim();
      const res = await fetch(`/api/backend/admissions/placement-tests/${encodeURIComponent(id)}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) setError(extractErr(data, "Could not review placement test."));
      else {
        setBanner(`Placement test marked ${approvalStatus}.`);
        await loadAll();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell title="Admissions (Academic)">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[#1D1D1F]">Admissions &amp; Placement Quizzes</h1>
            <p className="text-xs text-[#6E6E73]">
              Manage placement quiz questions (shared with the placement test mini-app) and review submitted tests.
            </p>
          </div>
          <div className="flex gap-2">
            {(["tests", "quizzes"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  tab === t
                    ? "bg-[#2E4777] text-white"
                    : "border border-black/[0.1] bg-white text-[#1D1D1F] hover:bg-black/[0.04]"
                }`}
              >
                {t === "tests" ? "Test Reviews" : "Quiz Questions"}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {error}
          </div>
        )}
        {banner && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">
            {banner}
          </div>
        )}

        {tab === "tests" && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {(["", "PENDING", "APPROVED", "REJECTED"] as const).map((st) => (
                <button
                  key={st || "ALL"}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    statusFilter === st
                      ? "bg-zinc-900 text-white"
                      : "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100"
                  }`}
                >
                  {st || "ALL"}
                </button>
              ))}
            </div>

            <div className="overflow-hidden rounded-2xl border border-black/[0.07] bg-white shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-black/[0.06] bg-[#F5F5F7] text-[11px] font-semibold uppercase text-[#6E6E73]">
                  <tr>
                    <th className="px-4 py-3">Applicant</th>
                    <th className="px-4 py-3">Quiz</th>
                    <th className="px-4 py-3">Score</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Release Date / Note</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05]">
                  {tests.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-[#86868B]">
                        No placement tests found.
                      </td>
                    </tr>
                  ) : (
                    tests.map((t) => (
                      <tr key={t.id}>
                        <td className="px-4 py-3">
                          <div className="font-medium text-[#1D1D1F]">{t.applicantName}</div>
                          <div className="text-[11px] text-[#6E6E73]">{t.email}</div>
                        </td>
                        <td className="px-4 py-3">{t.quizTitle}</td>
                        <td className="px-4 py-3 font-mono">
                          {t.totalScore} / {t.maxScore}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              t.approvalStatus === "APPROVED"
                                ? "bg-emerald-100 text-emerald-700"
                                : t.approvalStatus === "REJECTED"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {t.approvalStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3 space-y-1">
                          <input
                            type="date"
                            value={releaseDates[t.id] ?? (t.resultReleaseDate?.slice(0, 10) || "")}
                            onChange={(e) => setReleaseDates((p) => ({ ...p, [t.id]: e.target.value }))}
                            className="w-full rounded-lg border border-zinc-200 px-2 py-1 text-[11px]"
                          />
                          <input
                            placeholder="Review note"
                            value={notes[t.id] ?? (t.reviewNote || "")}
                            onChange={(e) => setNotes((p) => ({ ...p, [t.id]: e.target.value }))}
                            className="w-full rounded-lg border border-zinc-200 px-2 py-1 text-[11px]"
                          />
                        </td>
                        <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleReviewTest(t.id, "APPROVED")}
                            className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleReviewTest(t.id, "REJECTED")}
                            className="rounded-lg border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            Reject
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

        {tab === "quizzes" && (
          <div className="space-y-4">
            <form
              onSubmit={handleCreateQuestion}
              className="grid gap-3 rounded-2xl border border-black/[0.07] bg-white p-5 shadow-sm sm:grid-cols-4"
            >
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#6E6E73]">Quiz Title *</label>
                <input
                  required
                  placeholder="e.g. IGCSE English Placement"
                  value={qForm.quizTitle}
                  onChange={(e) => setQForm((p) => ({ ...p, quizTitle: e.target.value }))}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E6E73]">Correct Option *</label>
                <select
                  value={qForm.correctOption}
                  onChange={(e) =>
                    setQForm((p) => ({ ...p, correctOption: e.target.value as "A" | "B" | "C" | "D" }))
                  }
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6E6E73]">Points</label>
                <input
                  type="number"
                  min={1}
                  value={qForm.points}
                  onChange={(e) => setQForm((p) => ({ ...p, points: e.target.value }))}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="mb-1 block text-xs font-medium text-[#6E6E73]">Question *</label>
                <input
                  required
                  value={qForm.questionText}
                  onChange={(e) => setQForm((p) => ({ ...p, questionText: e.target.value }))}
                  className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                />
              </div>
              {(["A", "B", "C", "D"] as const).map((opt) => {
                const key = `option${opt}` as "optionA" | "optionB" | "optionC" | "optionD";
                return (
                  <div key={opt}>
                    <label className="mb-1 block text-xs font-medium text-[#6E6E73]">Option {opt} *</label>
                    <input
                      required
                      value={qForm[key]}
                      onChange={(e) => setQForm((p) => ({ ...p, [key]: e.target.value }))}
                      className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs"
                    />
                  </div>
                );
              })}
              <button
                type="submit"
                disabled={busy}
                className="sm:col-span-4 rounded-xl bg-[#2E4777] px-4 py-2 text-xs font-semibold text-white hover:bg-[#243960] disabled:opacity-50"
              >
                + Add Quiz Question
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setQuizFilter("")}
                className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                  !quizFilter ? "bg-zinc-900 text-white" : "border border-zinc-200 bg-white text-zinc-700"
                }`}
              >
                All Quizzes ({quizzes.length})
              </button>
              {quizzes.map((qz) => (
                <button
                  key={qz}
                  type="button"
                  onClick={() => setQuizFilter(qz)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                    quizFilter === qz ? "bg-zinc-900 text-white" : "border border-zinc-200 bg-white text-zinc-700"
                  }`}
                >
                  {qz}
                </button>
              ))}
            </div>

            <div className="overflow-hidden rounded-2xl border border-black/[0.07] bg-white shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-black/[0.06] bg-[#F5F5F7] text-[11px] font-semibold uppercase text-[#6E6E73]">
                  <tr>
                    <th className="px-4 py-3">Quiz</th>
                    <th className="px-4 py-3">Question</th>
                    <th className="px-4 py-3">Options</th>
                    <th className="px-4 py-3 text-right">Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05]">
                  {questions.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-[#86868B]">
                        No quiz questions created yet.
                      </td>
                    </tr>
                  ) : (
                    questions.map((q) => (
                      <tr key={q.id}>
                        <td className="px-4 py-3 font-medium text-[#2E4777]">{q.quizTitle}</td>
                        <td className="px-4 py-3 font-medium text-[#1D1D1F]">{q.questionText}</td>
                        <td className="px-4 py-3 text-[#6E6E73]">
                          A: {q.optionA} · B: {q.optionB} · C: {q.optionC} · D: {q.optionD}
                        </td>
                        <td className="px-4 py-3 text-right font-mono">{q.points}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
