"use client";

import React, { useEffect, useState } from "react";
import {
  v2Fetch,
  type V2Batch,
  type V2Level,
  type V2Major,
  type V2PlacementQuestion,
  type V2PlacementTest,
} from "@/lib/v2-api";

type TabKey = "take-test" | "check-result" | "academic" | "student-service";

export default function AdmissionsPage() {
  const [tab, setTab] = useState<TabKey>("take-test");
  const [token, setToken] = useState("");
  const [levels, setLevels] = useState<V2Level[]>([]);
  const [majors, setMajors] = useState<V2Major[]>([]);
  const [batches, setBatches] = useState<V2Batch[]>([]);
  const [questions, setQuestions] = useState<V2PlacementQuestion[]>([]);
  const [tests, setTests] = useState<V2PlacementTest[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Applicant placement test state
  const [applicantName, setApplicantName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [selectedLevelId, setSelectedLevelId] = useState("");
  const [selectedMajorId, setSelectedMajorId] = useState("");
  const [answers, setAnswers] = useState<Record<string, "A" | "B" | "C" | "D">>({});
  const [submittedTestId, setSubmittedTestId] = useState<string | null>(null);

  // Check result state
  const [lookupTestId, setLookupTestId] = useState("");
  const [lookupResult, setLookupResult] = useState<Record<string, unknown> | null>(null);

  // Academic question creation state
  const [qText, setQText] = useState("");
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [correctOpt, setCorrectOpt] = useState<"A" | "B" | "C" | "D">("A");
  const [releaseDate, setReleaseDate] = useState("");
  const [targetBatchId, setTargetBatchId] = useState("");

  async function loadPublicQuestions(levelId = selectedLevelId, majorId = selectedMajorId) {
    if (!levelId || !majorId) return;
    setErrorMsg(null);
    try {
      const qs = await v2Fetch<V2PlacementQuestion[]>(
        `admissions/placement-questions/public?levelId=${encodeURIComponent(levelId)}&majorId=${encodeURIComponent(majorId)}`
      );
      setQuestions(qs);
    } catch (e) {
      setErrorMsg((e as Error).message);
    }
  }

  async function loadStaffData(activeToken = token) {
    if (!activeToken) return;
    setErrorMsg(null);
    try {
      const [lv, mj, bt, pt] = await Promise.all([
        v2Fetch<V2Level[]>("resources/levels", { token: activeToken }),
        v2Fetch<V2Major[]>("resources/majors", { token: activeToken }),
        v2Fetch<V2Batch[]>("resources/batches", { token: activeToken }),
        v2Fetch<V2PlacementTest[]>("admissions/placement-tests", { token: activeToken }),
      ]);
      setLevels(lv);
      setMajors(mj);
      setBatches(bt);
      setTests(pt);
      if (lv[0] && !selectedLevelId) setSelectedLevelId(lv[0].id);
      if (mj[0] && !selectedMajorId) setSelectedMajorId(mj[0].id);
      if (bt[0] && !targetBatchId) setTargetBatchId(bt[0].id);
    } catch (e) {
      setErrorMsg((e as Error).message);
    }
  }

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("hinthar_v2_token") : null;
    if (!saved) return;
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      setToken(saved);
      void loadStaffData(saved);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmitTest(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const payload = {
        applicantName,
        email,
        phoneNumber: phoneNumber || undefined,
        levelId: selectedLevelId,
        majorId: selectedMajorId,
        answers: Object.entries(answers).map(([questionId, selectedOption]) => ({
          questionId,
          selectedOption,
        })),
      };
      const res = await v2Fetch<{ id: string; message: string }>(
        "admissions/placement-tests/submit",
        { method: "POST", body: JSON.stringify(payload) }
      );
      setSubmittedTestId(res.id);
      setLookupTestId(res.id);
      setStatusMsg(`${res.message} Reference ID: ${res.id}`);
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  }

  async function handleCheckResult(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLookupResult(null);
    try {
      const res = await v2Fetch<Record<string, unknown>>(
        `admissions/placement-tests/${encodeURIComponent(lookupTestId.trim())}/result`
      );
      setLookupResult(res);
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  }

  async function handleCreateQuestion(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await v2Fetch("admissions/placement-questions", {
        method: "POST",
        token,
        body: JSON.stringify({
          levelId: selectedLevelId,
          majorId: selectedMajorId,
          questionText: qText,
          optionA: optA,
          optionB: optB,
          optionC: optC,
          optionD: optD,
          correctOption: correctOpt,
          points: 1,
        }),
      });
      setQText("");
      setOptA("");
      setOptB("");
      setOptC("");
      setOptD("");
      setStatusMsg("MCQ placement question added to the bank.");
      await loadPublicQuestions();
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  }

  async function handleReviewPlacement(id: string, approvalStatus: "APPROVED" | "REJECTED") {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await v2Fetch(`admissions/placement-tests/${id}/review`, {
        method: "PATCH",
        token,
        body: JSON.stringify({
          approvalStatus,
          resultReleaseDate: releaseDate || undefined,
        }),
      });
      setStatusMsg(`Placement test marked ${approvalStatus}.`);
      await loadStaffData();
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  }

  async function handleEnrollFromApplication(applicationId: string) {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await v2Fetch(`admissions/applications/${applicationId}/review`, {
        method: "PATCH",
        token,
        body: JSON.stringify({
          status: "APPROVED",
          batchId: targetBatchId,
        }),
      });
      setStatusMsg("Application approved and new Enrollment row created (history preserved).");
      await loadStaffData();
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B]">
      {/* Deep Navy Header with Gold bottom border */}
      <header className="bg-[#0F1F4B] text-white border-b-4 border-[#D4AF37] px-6 py-5 shadow-sm">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Hinthar Admissions &amp; Placement Test
            </h1>
            <p className="text-sm text-[#E8EEF8] mt-1">
              v2 Single Source of Truth • Online MCQ Test (Hidden Until Result Date) • Non-Destructive Enrollment
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="password"
              value={token}
              onChange={(e) => {
                setToken(e.target.value);
                if (typeof window !== "undefined") {
                  localStorage.setItem("hinthar_v2_token", e.target.value);
                }
              }}
              placeholder="Staff v2 Bearer Token"
              className="rounded-lg px-3 py-2 text-sm text-[#1E293B] bg-white border border-[#E2E8F0] w-56"
            />
            <button
              onClick={() => void loadStaffData()}
              className="rounded-lg px-4 py-2 text-sm font-semibold bg-[#D4AF37] text-[#0F1F4B] hover:bg-[#B8941F] cursor-pointer"
            >
              Load Data
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-6 space-y-6">
        {/* Tabs */}
        <nav className="flex flex-wrap gap-2 bg-white p-2 rounded-xl border border-[#E2E8F0]">
          {[
            { id: "take-test", label: "1. Take Placement Test (MCQ)" },
            { id: "check-result", label: "2. Check Result Status" },
            { id: "academic", label: "3. Academic Bank & Review" },
            { id: "student-service", label: "4. Student Service Enrollment" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id as TabKey)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
                tab === item.id
                  ? "bg-[#1E3A8A] text-white border-b-2 border-[#D4AF37]"
                  : "text-[#1E293B] hover:bg-[#E8EEF8]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {statusMsg && (
          <div className="rounded-lg bg-[#ECFDF5] border border-[#10B981] text-[#065F46] px-4 py-3 text-sm font-medium">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="rounded-lg bg-[#FEF2F2] border border-[#EF4444] text-[#991B1B] px-4 py-3 text-sm font-medium">
            {errorMsg}
          </div>
        )}

        {/* Tab 1: Online MCQ Placement Test */}
        {tab === "take-test" && (
          <section className="bg-white rounded-xl border border-[#E2E8F0] p-6 space-y-5">
            <h2 className="text-lg font-bold text-[#0F1F4B]">Online MCQ Placement Test</h2>
            <form onSubmit={handleSubmitTest} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder="Full Name"
                  className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email"
                  className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
                <input
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="Phone Number (optional)"
                  className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <select
                  value={selectedLevelId}
                  onChange={(e) => setSelectedLevelId(e.target.value)}
                  className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                >
                  <option value="">Select Level</option>
                  {levels.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.levelCode} — {l.levelName}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedMajorId}
                  onChange={(e) => setSelectedMajorId(e.target.value)}
                  className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                >
                  <option value="">Select Major</option>
                  {majors.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.majorCode} — {m.majorName}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => void loadPublicQuestions()}
                  className="rounded-lg px-4 py-2 text-sm font-semibold border border-[#1E3A8A] text-[#1E3A8A] bg-white hover:bg-[#E8EEF8] cursor-pointer"
                >
                  Load Questions
                </button>
              </div>

              {questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2"
                >
                  <p className="font-semibold text-sm text-[#0F1F4B]">
                    {idx + 1}. {q.questionText}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(["A", "B", "C", "D"] as const).map((opt) => (
                      <label
                        key={opt}
                        className="flex items-center gap-2 text-sm bg-white border border-[#E2E8F0] rounded-lg px-3 py-2 cursor-pointer"
                      >
                        <input
                          type="radio"
                          name={q.id}
                          checked={answers[q.id] === opt}
                          onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                        />
                        <span className="font-semibold text-[#1E3A8A]">{opt}.</span>
                        <span>{q[`option${opt}` as const]}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}

              <button
                type="submit"
                className="rounded-lg px-6 py-2.5 text-sm font-semibold bg-[#1E3A8A] text-white hover:bg-[#1E40AF] cursor-pointer"
              >
                Submit Placement Test
              </button>
              {submittedTestId && (
                <p className="text-xs text-[#64748B]">
                  Saved Reference ID: <span className="font-mono font-semibold">{submittedTestId}</span>
                </p>
              )}
            </form>
          </section>
        )}

        {/* Tab 2: Check Result */}
        {tab === "check-result" && (
          <section className="bg-white rounded-xl border border-[#E2E8F0] p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#0F1F4B]">Check Placement Result</h2>
            <form onSubmit={handleCheckResult} className="flex flex-wrap gap-3">
              <input
                required
                value={lookupTestId}
                onChange={(e) => setLookupTestId(e.target.value)}
                placeholder="Placement Test Reference ID"
                className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm flex-1 min-w-[240px]"
              />
              <button
                type="submit"
                className="rounded-lg px-5 py-2 text-sm font-semibold bg-[#1E3A8A] text-white hover:bg-[#1E40AF] cursor-pointer"
              >
                Check Result
              </button>
            </form>
            {lookupResult && (
              <pre className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-4 text-xs overflow-x-auto">
                {JSON.stringify(lookupResult, null, 2)}
              </pre>
            )}
          </section>
        )}

        {/* Tab 3: Academic Question Bank & Review */}
        {tab === "academic" && (
          <div className="space-y-6">
            <section className="bg-white rounded-xl border border-[#E2E8F0] p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#0F1F4B]">Add MCQ Placement Question</h2>
              <form onSubmit={handleCreateQuestion} className="space-y-3">
                <input
                  required
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  placeholder="Question text"
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input required value={optA} onChange={(e) => setOptA(e.target.value)} placeholder="Option A" className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                  <input required value={optB} onChange={(e) => setOptB(e.target.value)} placeholder="Option B" className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                  <input required value={optC} onChange={(e) => setOptC(e.target.value)} placeholder="Option C" className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                  <input required value={optD} onChange={(e) => setOptD(e.target.value)} placeholder="Option D" className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={correctOpt}
                    onChange={(e) => setCorrectOpt(e.target.value as "A" | "B" | "C" | "D")}
                    className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                  >
                    <option value="A">Correct: A</option>
                    <option value="B">Correct: B</option>
                    <option value="C">Correct: C</option>
                    <option value="D">Correct: D</option>
                  </select>
                  <button
                    type="submit"
                    className="rounded-lg px-5 py-2 text-sm font-semibold bg-[#D4AF37] text-[#0F1F4B] hover:bg-[#B8941F] cursor-pointer"
                  >
                    Save MCQ Question
                  </button>
                </div>
              </form>
            </section>

            <section className="bg-white rounded-xl border border-[#E2E8F0] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-[#0F1F4B]">Submitted Placement Tests</h2>
                <input
                  type="datetime-local"
                  value={releaseDate}
                  onChange={(e) => setReleaseDate(e.target.value)}
                  className="rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-sm"
                />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-[#0F1F4B] text-white text-left">
                      <th className="p-3">Applicant</th>
                      <th className="p-3">Level / Major</th>
                      <th className="p-3">Score</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tests.map((t) => (
                      <tr key={t.id} className="border-b border-[#E2E8F0] hover:bg-[#E8EEF8]/40">
                        <td className="p-3">
                          <div className="font-semibold">{t.applicantName}</div>
                          <div className="text-xs text-[#64748B]">{t.email}</div>
                        </td>
                        <td className="p-3">
                          {t.level?.levelCode} / {t.major?.majorCode}
                        </td>
                        <td className="p-3 font-semibold">
                          {t.totalScore} / {t.maxScore}
                        </td>
                        <td className="p-3">
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FBF5E1] text-[#92400E] border border-[#D4AF37]">
                            {t.approvalStatus}
                          </span>
                        </td>
                        <td className="p-3 flex gap-2">
                          <button
                            onClick={() => void handleReviewPlacement(t.id, "APPROVED")}
                            className="px-3 py-1 rounded-md text-xs font-semibold bg-[#10B981] text-white cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => void handleReviewPlacement(t.id, "REJECTED")}
                            className="px-3 py-1 rounded-md text-xs font-semibold bg-[#EF4444] text-white cursor-pointer"
                          >
                            Reject
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* Tab 4: Student Service Applications & Non-Destructive Enrollment */}
        {tab === "student-service" && (
          <section className="bg-white rounded-xl border border-[#E2E8F0] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#0F1F4B]">Enroll Approved Applicants</h2>
              <select
                value={targetBatchId}
                onChange={(e) => setTargetBatchId(e.target.value)}
                className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
              >
                <option value="">Target Batch</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.batchCode} ({b.level?.levelCode})
                  </option>
                ))}
              </select>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-[#0F1F4B] text-white text-left">
                    <th className="p-3">Applicant</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Application Status</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {tests
                    .filter((t) => t.application)
                    .map((t) => (
                      <tr key={t.id} className="border-b border-[#E2E8F0]">
                        <td className="p-3 font-semibold">{t.applicantName}</td>
                        <td className="p-3">
                          {t.student ? `Returning (${t.student.studentCode})` : "New Student"}
                        </td>
                        <td className="p-3">{t.application?.status}</td>
                        <td className="p-3">
                          {t.application && t.application.status === "PENDING" && (
                            <button
                              onClick={() => void handleEnrollFromApplication(t.application!.id)}
                              className="px-3 py-1.5 rounded-md text-xs font-semibold bg-[#1E3A8A] text-white hover:bg-[#1E40AF] cursor-pointer"
                            >
                              Approve &amp; Enroll
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
