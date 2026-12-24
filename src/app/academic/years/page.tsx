"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";

type Level = { id: string; levelCode: string; levelName: string };
type Major = { id: string; majorCode: string; majorName: string };
type Batch = {
  id: string;
  batchCode: string;
  levelId: string;
  startDate: string;
  endDate: string;
  level?: Level;
};
type Subject = {
  id: string;
  subjectCode: string;
  subjectName: string;
  levelId: string;
  majorId: string;
  level?: Level;
  major?: Major;
};
type AcademicCalendar = {
  id: string;
  batchId: string;
  timelineTitle: string;
  startDate: string;
  endDate: string;
  batch?: Batch;
};

type Tab = "batches" | "levels" | "majors" | "subjects" | "calendars";

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(`/api/backend/resources/${path}`, {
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

function isoDay(val?: string | null) {
  return val ? val.slice(0, 10) : "";
}

export default function BatchesAndLevelsPage() {
  const [tab, setTab] = useState<Tab>("batches");
  const [levels, setLevels] = useState<Level[]>([]);
  const [majors, setMajors] = useState<Major[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [calendars, setCalendars] = useState<AcademicCalendar[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [levelForm, setLevelForm] = useState({ levelCode: "", levelName: "" });
  const [majorForm, setMajorForm] = useState({ majorCode: "", majorName: "" });
  const [batchForm, setBatchForm] = useState({ batchCode: "", levelId: "", startDate: "", endDate: "" });
  const [subjectForm, setSubjectForm] = useState({ subjectCode: "", subjectName: "", levelId: "", majorId: "" });
  const [calForm, setCalForm] = useState({ batchId: "", timelineTitle: "", startDate: "", endDate: "" });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const [lv, mj, bt, sb, cl] = await Promise.all([
        api<Level[]>("levels"),
        api<Major[]>("majors"),
        api<Batch[]>("batches"),
        api<Subject[]>("subjects"),
        api<AcademicCalendar[]>("calendars"),
      ]);
      setLevels(lv);
      setMajors(mj);
      setBatches(bt);
      setSubjects(sb);
      setCalendars(cl);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load resources");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { const id = setTimeout(() => { void loadAll(); }, 0); return () => clearTimeout(id); }, [loadAll]);

  async function runCreate(path: string, body: unknown, onDone: () => void, label: string) {
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await api(path, "POST", body);
      setMsg(`${label} created.`);
      onDone();
      await loadAll();
    } catch (e) {
      setErr(e instanceof Error ? e.message : `Failed to create ${label}`);
    } finally {
      setBusy(false);
    }
  }

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "batches", label: "Batches", count: batches.length },
    { key: "levels", label: "Levels", count: levels.length },
    { key: "majors", label: "Majors", count: majors.length },
    { key: "subjects", label: "Subjects", count: subjects.length },
    { key: "calendars", label: "Academic Calendar", count: calendars.length },
  ];

  return (
    <AdminShell title="Batches & Levels">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/academic"
              className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-[#0F1F4B] hover:bg-slate-50"
            >
              ← Academic App
            </Link>
            <h1 className="text-2xl font-bold text-[#0F1F4B]">Batches, Levels & Subjects</h1>
          </div>
          <button
            type="button"
            onClick={() => void loadAll()}
            disabled={loading}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-[#0F1F4B] hover:bg-slate-50 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {err && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>
        )}
        {msg && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{msg}</div>
        )}

        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setTab(t.key);
                setErr("");
                setMsg("");
              }}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                tab === t.key
                  ? "bg-[#0F1F4B] text-white ring-1 ring-[#D4AF37]"
                  : "border border-slate-200 bg-white text-[#0F1F4B] hover:bg-slate-50"
              }`}
            >
              {t.label} ({t.count})
            </button>
          ))}
        </div>

        {tab === "batches" && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runCreate(
                  "batches",
                  batchForm,
                  () => setBatchForm({ batchCode: "", levelId: "", startDate: "", endDate: "" }),
                  "Batch"
                );
              }}
              className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-5"
            >
              <input
                required
                placeholder="Batch Code (e.g. 2026-B1)"
                value={batchForm.batchCode}
                onChange={(e) => setBatchForm((p) => ({ ...p, batchCode: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]"
              />
              <select
                required
                value={batchForm.levelId}
                onChange={(e) => setBatchForm((p) => ({ ...p, levelId: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]"
              >
                <option value="">Select Level *</option>
                {levels.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.levelCode} — {l.levelName}
                  </option>
                ))}
              </select>
              <input
                required
                type="date"
                value={batchForm.startDate}
                onChange={(e) => setBatchForm((p) => ({ ...p, startDate: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]"
              />
              <input
                required
                type="date"
                value={batchForm.endDate}
                onChange={(e) => setBatchForm((p) => ({ ...p, endDate: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]"
              />
              <button
                type="submit"
                disabled={busy || levels.length === 0}
                className="rounded-xl bg-[#0F1F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-50"
              >
                Save Batch
              </button>
            </form>

            {levels.length === 0 && (
              <p className="text-xs text-amber-700">Create at least one Level first before creating a Batch.</p>
            )}

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0F1F4B] text-white">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Batch Code</th>
                    <th className="px-4 py-3 font-semibold">Level</th>
                    <th className="px-4 py-3 font-semibold">Start Date</th>
                    <th className="px-4 py-3 font-semibold">End Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {batches.length === 0 ? (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">No batches found.</td></tr>
                  ) : batches.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{b.batchCode}</td>
                      <td className="px-4 py-3 text-slate-700">{b.level ? `${b.level.levelCode} — ${b.level.levelName}` : b.levelId}</td>
                      <td className="px-4 py-3 text-slate-700">{isoDay(b.startDate)}</td>
                      <td className="px-4 py-3 text-slate-700">{isoDay(b.endDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "levels" && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runCreate("levels", levelForm, () => setLevelForm({ levelCode: "", levelName: "" }), "Level");
              }}
              className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-3"
            >
              <input
                required
                placeholder="Level Code (e.g. IGCSE-1)"
                value={levelForm.levelCode}
                onChange={(e) => setLevelForm((p) => ({ ...p, levelCode: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]"
              />
              <input
                required
                placeholder="Level Name (e.g. IGCSE Year 1)"
                value={levelForm.levelName}
                onChange={(e) => setLevelForm((p) => ({ ...p, levelName: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[#0F1F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-50"
              >
                Save Level
              </button>
            </form>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0F1F4B] text-white">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Level Code</th>
                    <th className="px-4 py-3 font-semibold">Level Name</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {levels.length === 0 ? (
                    <tr><td colSpan={2} className="px-4 py-8 text-center text-slate-500">No levels found.</td></tr>
                  ) : levels.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{l.levelCode}</td>
                      <td className="px-4 py-3 text-slate-700">{l.levelName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "majors" && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runCreate("majors", majorForm, () => setMajorForm({ majorCode: "", majorName: "" }), "Major");
              }}
              className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-3"
            >
              <input
                required
                placeholder="Major Code (e.g. SCI)"
                value={majorForm.majorCode}
                onChange={(e) => setMajorForm((p) => ({ ...p, majorCode: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]"
              />
              <input
                required
                placeholder="Major Name (e.g. Science)"
                value={majorForm.majorName}
                onChange={(e) => setMajorForm((p) => ({ ...p, majorName: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[#0F1F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-50"
              >
                Save Major
              </button>
            </form>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0F1F4B] text-white">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Major Code</th>
                    <th className="px-4 py-3 font-semibold">Major Name</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {majors.length === 0 ? (
                    <tr><td colSpan={2} className="px-4 py-8 text-center text-slate-500">No majors found.</td></tr>
                  ) : majors.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{m.majorCode}</td>
                      <td className="px-4 py-3 text-slate-700">{m.majorName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "subjects" && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runCreate(
                  "subjects",
                  subjectForm,
                  () => setSubjectForm({ subjectCode: "", subjectName: "", levelId: "", majorId: "" }),
                  "Subject"
                );
              }}
              className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-5"
            >
              <input
                required
                placeholder="Subject Code (e.g. MATH-101)"
                value={subjectForm.subjectCode}
                onChange={(e) => setSubjectForm((p) => ({ ...p, subjectCode: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]"
              />
              <input
                required
                placeholder="Subject Name"
                value={subjectForm.subjectName}
                onChange={(e) => setSubjectForm((p) => ({ ...p, subjectName: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]"
              />
              <select
                required
                value={subjectForm.levelId}
                onChange={(e) => setSubjectForm((p) => ({ ...p, levelId: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]"
              >
                <option value="">Select Level *</option>
                {levels.map((l) => (
                  <option key={l.id} value={l.id}>{l.levelCode} — {l.levelName}</option>
                ))}
              </select>
              <select
                required
                value={subjectForm.majorId}
                onChange={(e) => setSubjectForm((p) => ({ ...p, majorId: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]"
              >
                <option value="">Select Major *</option>
                {majors.map((m) => (
                  <option key={m.id} value={m.id}>{m.majorCode} — {m.majorName}</option>
                ))}
              </select>
              <button
                type="submit"
                disabled={busy || levels.length === 0 || majors.length === 0}
                className="rounded-xl bg-[#0F1F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-50"
              >
                Save Subject
              </button>
            </form>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0F1F4B] text-white">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Subject Code</th>
                    <th className="px-4 py-3 font-semibold">Subject Name</th>
                    <th className="px-4 py-3 font-semibold">Level</th>
                    <th className="px-4 py-3 font-semibold">Major</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {subjects.length === 0 ? (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">No subjects found.</td></tr>
                  ) : subjects.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{s.subjectCode}</td>
                      <td className="px-4 py-3 text-slate-700">{s.subjectName}</td>
                      <td className="px-4 py-3 text-slate-700">{s.level?.levelName || s.levelId}</td>
                      <td className="px-4 py-3 text-slate-700">{s.major?.majorName || s.majorId}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "calendars" && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runCreate(
                  "calendars",
                  calForm,
                  () => setCalForm({ batchId: "", timelineTitle: "", startDate: "", endDate: "" }),
                  "Calendar entry"
                );
              }}
              className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-5"
            >
              <select
                required
                value={calForm.batchId}
                onChange={(e) => setCalForm((p) => ({ ...p, batchId: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]"
              >
                <option value="">Select Batch *</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>{b.batchCode}</option>
                ))}
              </select>
              <input
                required
                placeholder="Timeline Title (e.g. Term 1)"
                value={calForm.timelineTitle}
                onChange={(e) => setCalForm((p) => ({ ...p, timelineTitle: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]"
              />
              <input
                required
                type="date"
                value={calForm.startDate}
                onChange={(e) => setCalForm((p) => ({ ...p, startDate: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]"
              />
              <input
                required
                type="date"
                value={calForm.endDate}
                onChange={(e) => setCalForm((p) => ({ ...p, endDate: e.target.value }))}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]"
              />
              <button
                type="submit"
                disabled={busy || batches.length === 0}
                className="rounded-xl bg-[#0F1F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-50"
              >
                Save Timeline
              </button>
            </form>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0F1F4B] text-white">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Batch</th>
                    <th className="px-4 py-3 font-semibold">Timeline Title</th>
                    <th className="px-4 py-3 font-semibold">Start Date</th>
                    <th className="px-4 py-3 font-semibold">End Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {calendars.length === 0 ? (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">No calendar entries found.</td></tr>
                  ) : calendars.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{c.batch?.batchCode || c.batchId}</td>
                      <td className="px-4 py-3 text-slate-700">{c.timelineTitle}</td>
                      <td className="px-4 py-3 text-slate-700">{isoDay(c.startDate)}</td>
                      <td className="px-4 py-3 text-slate-700">{isoDay(c.endDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
