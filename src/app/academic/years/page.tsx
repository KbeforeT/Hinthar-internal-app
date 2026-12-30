"use client";

import { useEffect, useMemo, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { ImportDrawer } from "@/components/ImportDrawer";
import { useAuth } from "@/components/AuthProvider";
import { CoverCard, type CoverPresetId } from "@/components/CoverCard";
import { AcademicYearSheetWorkspace } from "@/features/academic-sheets/AcademicYearSheetWorkspace";
import { CloseYearConfirmModal } from "@/features/academic-sheets/CloseYearConfirmModal";
import { AcademicYearArchivePanel } from "@/features/reports/AcademicYearArchivePanel";
import { MonthlyRecordsPanel } from "@/features/reports/MonthlyRecordsPanel";

type Term = { id: string; name: string; startDate: string; endDate: string };
type LevelOpt = { id: string; levelCode: string; title: string };
type ClassItem = {
  id: string;
  classCode: string;
  title: string;
  academicYearId?: string | null;
  academicYear?: { id: string; label: string } | null;
  level?: { title: string };
};
type Year = { id: string; label: string; batchSeries?: string | null; startDate: string; endDate: string; isCurrent: boolean; isClosed?: boolean; terms: Term[]; classes: ClassItem[] };
type Course = { id: string; courseCode: string; title: string; level?: { title: string }; term?: { name: string } };
type CampusOpt = { id: string; name: string };

const PRESETS: CoverPresetId[] = ["cobalt-pixels", "sky-plaid", "amber-hex", "slate-circles", "ochre-triangles", "cool-facets"];
const TERM_BAR_COLORS = ["bg-[var(--hinthar-navy)]", "bg-[#34C759]", "bg-[#FF9500]", "bg-[#AF52DE]", "bg-[#5856D6]"];

async function api(path: string, method = "GET", body?: unknown) {
  const res = await fetch(`/api/academics/${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}

function isoDay(value?: string | null) {
  return value ? value.slice(0, 10) : "";
}

function computeTimelineBar(yearStart: string, yearEnd: string, termStart: string, termEnd: string) {
  const ys = Date.parse(isoDay(yearStart));
  const ye = Date.parse(isoDay(yearEnd));
  const ts = Date.parse(isoDay(termStart));
  const te = Date.parse(isoDay(termEnd));
  if (!Number.isFinite(ys) || !Number.isFinite(ye) || !Number.isFinite(ts) || !Number.isFinite(te) || ye <= ys) {
    return { leftPct: 0, widthPct: 100 };
  }
  const total = ye - ys;
  const clampedStart = Math.max(ys, Math.min(ye, ts));
  const clampedEnd = Math.max(clampedStart, Math.min(ye, te));
  const leftPct = ((clampedStart - ys) / total) * 100;
  const widthPct = Math.max(4, ((clampedEnd - clampedStart) / total) * 100);
  return { leftPct, widthPct };
}

export default function AcademicYearPage() {
  const { user } = useAuth();
  const isAcademicAdmin = (user?.role || "").toUpperCase() === "ACADEMIC_ADMIN";

  const [years, setYears] = useState<Year[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [levels, setLevels] = useState<LevelOpt[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [campuses, setCampuses] = useState<CampusOpt[]>([]);
  const [selectedYearId, setSelectedYearId] = useState<string | null>(null);
  const [selectedYearSection, setSelectedYearSection] = useState<"sheet" | "calendar">("sheet");
  const [showCloseYearModal, setShowCloseYearModal] = useState(false);
  const [yearTab, setYearTab] = useState<"open" | "closed">("open");
  const [showAddYear, setShowAddYear] = useState(false);
  const [showImportYears, setShowImportYears] = useState(false);
  const [showAddCohort, setShowAddCohort] = useState(false);
  const [showSubjects, setShowSubjects] = useState(false);
  const [cohortForm, setCohortForm] = useState({
    title: "",
    levelId: "",
    room: "",
    deliveryMode: "IN_PERSON" as "IN_PERSON" | "ONLINE",
  });

  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  // Add Year form
  const [yearForm, setYearForm] = useState({ label: "", batchSeries: "", startDate: "", endDate: "" });

  // Edit Selected Year form
  const [yearEdit, setYearEdit] = useState({ label: "", batchSeries: "", startDate: "", endDate: "" });

  // Edit Terms map
  const [termEdits, setTermEdits] = useState<Record<string, { name: string; startDate: string; endDate: string }>>({});

  // Add Term form
  const [termForm, setTermForm] = useState({ name: "", startDate: "", endDate: "" });

  // Assign Cohort
  const [assignClassId, setAssignClassId] = useState("");

  function syncSelectedDrafts(year: Year | null) {
    if (!year) return;
    setYearEdit({
      label: year.label,
      batchSeries: year.batchSeries ?? "",
      startDate: isoDay(year.startDate),
      endDate: isoDay(year.endDate),
    });
    const nextTerms: Record<string, { name: string; startDate: string; endDate: string }> = {};
    for (const t of year.terms) {
      nextTerms[t.id] = {
        name: t.name,
        startDate: isoDay(t.startDate),
        endDate: isoDay(t.endDate),
      };
    }
    setTermEdits(nextTerms);
    setAssignClassId("");
  }

  function selectYear(year: Year) {
    setSelectedYearId(year.id);
    setSelectedYearSection("sheet");
    syncSelectedDrafts(year);
  }

function extractClassRows(payload: unknown): ClassItem[] {
  if (Array.isArray(payload)) return payload as ClassItem[];
  if (payload && typeof payload === "object" && Array.isArray((payload as { classes?: unknown }).classes)) {
    return (payload as { classes: ClassItem[] }).classes;
  }
  return [];
}

  async function load(activeYearId = selectedYearId) {
    try {
      const [yRes, clRes, coRes, lvRes, cmRes] = await Promise.all([
        fetch("/api/academics/years"),
        fetch("/api/classes"),
        fetch("/api/courses"),
        fetch("/api/levels"),
        fetch("/api/campuses"),
      ]);
      const [y, cl, co, lv, cm] = await Promise.all([
        yRes.json().catch(() => []),
        clRes.json().catch(() => []),
        coRes.json().catch(() => []),
        lvRes.json().catch(() => []),
        cmRes.json().catch(() => []),
      ]);
      const yearList: Year[] = Array.isArray(y) ? y : [];
      setYears(yearList);
      setClasses(extractClassRows(cl));
      setCourses(Array.isArray(co) ? co : []);
      setLevels(Array.isArray(lv) ? lv : []);
      setCampuses(Array.isArray(cm) ? cm : []);
      if (activeYearId) {
        syncSelectedDrafts(yearList.find((item) => item.id === activeYearId) ?? null);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load academic data");
    }
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [yRes, clRes, coRes, lvRes, cmRes] = await Promise.all([
          fetch("/api/academics/years"),
          fetch("/api/classes"),
          fetch("/api/courses"),
          fetch("/api/levels"),
          fetch("/api/campuses"),
        ]);
        const [y, cl, co, lv, cm] = await Promise.all([
          yRes.json().catch(() => []),
          clRes.json().catch(() => []),
          coRes.json().catch(() => []),
          lvRes.json().catch(() => []),
          cmRes.json().catch(() => []),
        ]);
        if (cancelled) return;
        setYears(Array.isArray(y) ? y : []);
        setClasses(extractClassRows(cl));
        setCourses(Array.isArray(co) ? co : []);
        setLevels(Array.isArray(lv) ? lv : []);
        setCampuses(Array.isArray(cm) ? cm : []);
      } catch (e) {
        if (!cancelled) setErr(e instanceof Error ? e.message : "Failed to load academic data");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedYear = useMemo(
    () => years.find((y) => y.id === selectedYearId) ?? null,
    [years, selectedYearId],
  );

  async function run(fn: () => Promise<void>, okMsg: string) {
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await fn();
      setMsg(okMsg);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(false);
    }
  }

  const unassignedOrOtherClasses = useMemo(
    () => classes.filter((c) => !c.academicYearId),
    [classes],
  );

  return (
    <AdminShell title="Academic Calendar">
      <div className="space-y-6">
        {err && (
          <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-4 py-3 text-xs font-medium text-red-700">
            {err}
          </div>
        )}
        {msg && (
          <div className="rounded-none border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] px-4 py-3 text-xs font-medium text-emerald-700">
            {msg}
          </div>
        )}

        {!selectedYear ? (
          <>
            {/* Top Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowSubjects((v) => !v)}
                  className={`inline-flex h-9 items-center justify-center rounded-none px-4 text-xs font-semibold transition ${
                    showSubjects
                      ? "bg-[var(--hinthar-text)] text-white"
                      : "border border-black/[0.08] bg-white text-[var(--hinthar-text)] hover:bg-black/[0.03]"
                  }`}
                >
                  {showSubjects ? "← Academic Years" : `Subjects (${courses.length})`}
                </button>
              </div>
              {!showSubjects && (
                <button
                  type="button"
                  onClick={() => setShowAddYear((v) => !v)}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-[var(--hinthar-navy-hover)]"
                >
                  <span>+</span>
                  Add Year
                </button>
              )}
            </div>

            {showSubjects ? (
              <section className="rounded-none border border-black/[0.06] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                <h2 className="text-base font-semibold tracking-tight text-[var(--hinthar-text)]">School Subjects Catalog</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {courses.map((c) => (
                    <div key={c.id} className="rounded-none border border-black/[0.06] bg-[var(--hinthar-navy-light)]/70 p-4">
                      <div className="text-sm font-semibold text-[var(--hinthar-text)]">{c.title}</div>
                      <div className="mt-1 text-xs text-[var(--hinthar-muted)]">
                        {c.courseCode} · {c.level?.title || "—"} {c.term?.name ? `· ${c.term.name}` : ""}
                      </div>
                    </div>
                  ))}
                  {courses.length === 0 && <div className="text-xs text-[var(--hinthar-muted)]">No subjects yet.</div>}
                </div>
              </section>
            ) : (
              <>
                {showAddYear && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      run(async () => {
                        await api("years", "POST", yearForm);
                        setYearForm({ label: "", batchSeries: "", startDate: "", endDate: "" });
                        setShowAddYear(false);
                      }, "Academic year created.");
                    }}
                    className="grid gap-3 rounded-none border border-black/[0.06] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] sm:grid-cols-5 sm:items-end"
                  >
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[var(--hinthar-muted)]">Year Label</label>
                      <input
                        className="w-full rounded-none border border-black/[0.1] bg-[var(--hinthar-navy-light)]/60 px-3 py-2 text-sm text-[var(--hinthar-text)] outline-none focus:border-[var(--hinthar-navy)] focus:bg-white"
                        placeholder="2026-2028 (L Batch)"
                        value={yearForm.label}
                        onChange={(e) => setYearForm({ ...yearForm, label: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[var(--hinthar-muted)]">Series</label>
                      <input
                        className="w-full rounded-none border border-black/[0.1] bg-[var(--hinthar-navy-light)]/60 px-3 py-2 text-sm text-[var(--hinthar-text)] outline-none focus:border-[var(--hinthar-navy)] focus:bg-white"
                        placeholder="L Series"
                        value={yearForm.batchSeries}
                        onChange={(e) => setYearForm({ ...yearForm, batchSeries: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[var(--hinthar-muted)]">Start Date</label>
                      <input
                        type="date"
                        className="w-full rounded-none border border-black/[0.1] bg-[var(--hinthar-navy-light)]/60 px-3 py-2 text-sm text-[var(--hinthar-text)] outline-none focus:border-[var(--hinthar-navy)] focus:bg-white"
                        value={yearForm.startDate}
                        onChange={(e) => setYearForm({ ...yearForm, startDate: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[var(--hinthar-muted)]">End Date</label>
                      <input
                        type="date"
                        className="w-full rounded-none border border-black/[0.1] bg-[var(--hinthar-navy-light)]/60 px-3 py-2 text-sm text-[var(--hinthar-text)] outline-none focus:border-[var(--hinthar-navy)] focus:bg-white"
                        value={yearForm.endDate}
                        onChange={(e) => setYearForm({ ...yearForm, endDate: e.target.value })}
                        required
                      />
                    </div>
                    <button
                      disabled={busy}
                      className="rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-4 py-2.5 text-xs font-medium text-white shadow-sm transition hover:bg-[var(--hinthar-navy-hover)] disabled:opacity-50"
                    >
                      Save Year
                    </button>
                  </form>
                )}

                {/* Active vs Closed Years Tabs */}
                <div className="mx-auto mb-4 flex max-w-3xl items-center gap-2 border-b border-black/[0.06] pb-2">
                  <button
                    type="button"
                    onClick={() => setYearTab("open")}
                    className={`rounded-none px-3.5 py-1.5 text-xs font-medium transition ${
                      yearTab === "open"
                        ? "bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] text-white shadow-sm"
                        : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                    }`}
                  >
                    Active &amp; Open Years ({years.filter((y) => !y.isClosed).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setYearTab("closed")}
                    className={`rounded-none px-3.5 py-1.5 text-xs font-medium transition ${
                      yearTab === "closed"
                        ? "bg-zinc-900 text-white shadow-sm"
                        : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                    }`}
                  >
                    Closed Academic Years ({years.filter((y) => y.isClosed).length})
                  </button>
                </div>

                {/* Timeline Boxes Grid */}
                <div className="mx-auto grid max-w-3xl grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {years
                    .filter((y) => (yearTab === "closed" ? Boolean(y.isClosed) : !y.isClosed))
                    .map((y, idx) => (
                      <CoverCard
                        key={y.id}
                        cardKey={`academic-year-${y.id}`}
                        title={y.label}
                        subtitle={`${isoDay(y.startDate)} → ${isoDay(y.endDate)}${y.isClosed ? " · CLOSED" : ""}`}
                        footerText={`${y.batchSeries ? `${y.batchSeries} · ` : ""}${y.terms.length} Terms · ${y.classes.length} Cohorts`}
                        defaultPreset={PRESETS[idx % PRESETS.length]}
                        onClick={() => selectYear(y)}
                      />
                    ))}
                  {years.filter((y) => (yearTab === "closed" ? Boolean(y.isClosed) : !y.isClosed)).length === 0 && (
                    <div className="col-span-full rounded-none border border-black/[0.06] bg-white p-10 text-center text-sm text-[var(--hinthar-muted)]">
                      {yearTab === "closed"
                        ? "No closed academic years yet."
                        : "No active/open academic years found."}
                    </div>
                  )}
                </div>
              </>
            )}
          </>
        ) : (
          /* Screen 2: Selected Academic Year — Student Database Sheet & Calendar */
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedYearId(null)}
                  aria-label="Back to Academic Years"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-none border border-black/[0.08] bg-white text-sm font-semibold text-[var(--hinthar-text)] shadow-sm transition hover:bg-black/[0.03]"
                >
                  &larr;
                </button>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold tracking-tight text-[var(--hinthar-text)]">{selectedYear.label}</h2>
                    {selectedYear.batchSeries && (
                      <span className="rounded-full bg-[var(--hinthar-navy)]/10 px-2.5 py-0.5 text-[11px] font-medium text-[var(--hinthar-navy)]">
                        {selectedYear.batchSeries}
                      </span>
                    )}
                    {selectedYear.isClosed ? (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                        Closed (Read-Only)
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        Open
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--hinthar-muted)]">
                    {isoDay(selectedYear.startDate)} &rarr; {isoDay(selectedYear.endDate)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-none border border-black/[0.08] bg-zinc-100 p-1">
                  <button
                    type="button"
                    onClick={() => setSelectedYearSection("sheet")}
                    className={`rounded-none px-3 py-1.5 text-xs font-semibold transition ${
                      selectedYearSection === "sheet"
                        ? "bg-[#1B365D] text-white shadow-xs"
                        : "text-zinc-700 hover:text-zinc-900"
                    }`}
                  >
                    Student Database Sheet
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedYearSection("calendar")}
                    className={`rounded-none px-3 py-1.5 text-xs font-semibold transition ${
                      selectedYearSection === "calendar"
                        ? "bg-white text-zinc-900 shadow-xs"
                        : "text-zinc-700 hover:text-zinc-900"
                    }`}
                  >
                    Calendar, Terms &amp; Archive
                  </button>
                </div>

                {!selectedYear.isClosed && isAcademicAdmin && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setShowCloseYearModal(true)}
                    className="rounded-none border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
                  >
                    Close Year
                  </button>
                )}
              </div>
            </div>

            {selectedYearSection === "sheet" ? (
              <AcademicYearSheetWorkspace
                academicYearId={selectedYear.id}
                onYearChanged={() => void load(selectedYear.id)}
              />
            ) : (
              <>
            {/* Academic Year Date Editor */}
            <section className="rounded-none border border-black/[0.06] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--hinthar-muted)]">
                Academic Year Dates {selectedYear.isClosed ? "(Read-Only)" : ""}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (selectedYear.isClosed) return;
                  run(
                    () => api(`years/${selectedYear.id}`, "PATCH", yearEdit),
                    "Academic year dates updated.",
                  );
                }}
                className="grid gap-3 sm:grid-cols-5 sm:items-end"
              >
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--hinthar-muted)]">Label</label>
                  <input
                    disabled={Boolean(selectedYear.isClosed)}
                    className="w-full rounded-none border border-black/[0.1] bg-[var(--hinthar-navy-light)]/60 px-3 py-2 text-sm text-[var(--hinthar-text)] outline-none focus:border-[var(--hinthar-navy)] focus:bg-white disabled:opacity-60"
                    value={yearEdit.label}
                    onChange={(e) => setYearEdit({ ...yearEdit, label: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--hinthar-muted)]">Series</label>
                  <input
                    disabled={Boolean(selectedYear.isClosed)}
                    className="w-full rounded-none border border-black/[0.1] bg-[var(--hinthar-navy-light)]/60 px-3 py-2 text-sm text-[var(--hinthar-text)] outline-none focus:border-[var(--hinthar-navy)] focus:bg-white disabled:opacity-60"
                    value={yearEdit.batchSeries}
                    onChange={(e) => setYearEdit({ ...yearEdit, batchSeries: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--hinthar-muted)]">Start Date</label>
                  <input
                    type="date"
                    disabled={Boolean(selectedYear.isClosed)}
                    className="w-full rounded-none border border-black/[0.1] bg-[var(--hinthar-navy-light)]/60 px-3 py-2 text-sm text-[var(--hinthar-text)] outline-none focus:border-[var(--hinthar-navy)] focus:bg-white disabled:opacity-60"
                    value={yearEdit.startDate}
                    onChange={(e) => setYearEdit({ ...yearEdit, startDate: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--hinthar-muted)]">End Date</label>
                  <input
                    type="date"
                    disabled={Boolean(selectedYear.isClosed)}
                    className="w-full rounded-none border border-black/[0.1] bg-[var(--hinthar-navy-light)]/60 px-3 py-2 text-sm text-[var(--hinthar-text)] outline-none focus:border-[var(--hinthar-navy)] focus:bg-white disabled:opacity-60"
                    value={yearEdit.endDate}
                    onChange={(e) => setYearEdit({ ...yearEdit, endDate: e.target.value })}
                    required
                  />
                </div>
                {!selectedYear.isClosed && (
                  <button
                    disabled={busy}
                    className="inline-flex items-center justify-center gap-1.5 rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-4 py-2.5 text-xs font-medium text-white shadow-sm transition hover:bg-[var(--hinthar-navy-hover)] disabled:opacity-50"
                  >
                    Save Year
                  </button>
                )}
              </form>
            </section>

            {/* Visual Timeline + Term Editor */}
            <section className="rounded-none border border-black/[0.06] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[var(--hinthar-text)]">Term Timeline</h3>
                <span className="text-xs text-[var(--hinthar-muted)]">
                  {isoDay(yearEdit.startDate)} → {isoDay(yearEdit.endDate)}
                </span>
              </div>

              {/* Visual Bar Track */}
              <div className="mb-6 space-y-2 rounded-none bg-[var(--hinthar-navy-light)] p-4">
                {selectedYear.terms.length === 0 ? (
                  <div className="text-xs text-[var(--hinthar-muted)]">No terms yet.</div>
                ) : (
                  selectedYear.terms.map((t, idx) => {
                    const draft = termEdits[t.id] ?? { name: t.name, startDate: isoDay(t.startDate), endDate: isoDay(t.endDate) };
                    const bar = computeTimelineBar(yearEdit.startDate, yearEdit.endDate, draft.startDate, draft.endDate);
                    const barColor = TERM_BAR_COLORS[idx % TERM_BAR_COLORS.length];
                    return (
                      <div key={t.id} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-medium text-[var(--hinthar-text)]">
                          <span>{draft.name}</span>
                          <span className="text-[var(--hinthar-muted)]">
                            {draft.startDate} → {draft.endDate}
                          </span>
                        </div>
                        <div className="relative h-3 w-full overflow-hidden rounded-full bg-black/[0.06]">
                          <div
                            className={`absolute top-0 h-full rounded-full transition-all ${barColor}`}
                            style={{ left: `${bar.leftPct}%`, width: `${bar.widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Editable Term Rows */}
              <div className="space-y-2.5">
                {selectedYear.terms.map((t) => {
                  const draft = termEdits[t.id] ?? { name: t.name, startDate: isoDay(t.startDate), endDate: isoDay(t.endDate) };
                  return (
                    <div
                      key={t.id}
                      className="grid gap-2.5 rounded-none border border-black/[0.06] bg-[var(--hinthar-navy-light)]/50 p-3 sm:grid-cols-[1.5fr_1fr_1fr_auto_auto] sm:items-center"
                    >
                      <input
                        className="rounded-none border border-black/[0.08] bg-white px-3 py-2 text-sm font-medium text-[var(--hinthar-text)] outline-none focus:border-[var(--hinthar-navy)]"
                        value={draft.name}
                        onChange={(e) =>
                          setTermEdits((prev) => ({ ...prev, [t.id]: { ...draft, name: e.target.value } }))
                        }
                      />
                      <input
                        type="date"
                        className="rounded-none border border-black/[0.08] bg-white px-3 py-2 text-sm text-[var(--hinthar-text)] outline-none focus:border-[var(--hinthar-navy)]"
                        value={draft.startDate}
                        onChange={(e) =>
                          setTermEdits((prev) => ({ ...prev, [t.id]: { ...draft, startDate: e.target.value } }))
                        }
                      />
                      <input
                        type="date"
                        className="rounded-none border border-black/[0.08] bg-white px-3 py-2 text-sm text-[var(--hinthar-text)] outline-none focus:border-[var(--hinthar-navy)]"
                        value={draft.endDate}
                        onChange={(e) =>
                          setTermEdits((prev) => ({ ...prev, [t.id]: { ...draft, endDate: e.target.value } }))
                        }
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => run(() => api(`terms/${t.id}`, "PATCH", draft), `${draft.name} updated.`)}
                        className="rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[var(--hinthar-navy-hover)] disabled:opacity-50"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => run(() => api(`terms/${t.id}`, "DELETE"), `${draft.name} deleted.`)}
                        aria-label={`Delete ${draft.name}`}
                        className="inline-flex items-center justify-center rounded-none border border-red-200 bg-white px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Add New Term */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  run(async () => {
                    await api(`years/${selectedYear.id}/terms`, "POST", termForm);
                    setTermForm({ name: "", startDate: "", endDate: "" });
                  }, "Term added.");
                }}
                className="mt-4 grid gap-2.5 border-t border-black/[0.06] pt-4 sm:grid-cols-[1.5fr_1fr_1fr_auto] sm:items-end"
              >
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--hinthar-muted)]">New Term Name</label>
                  <input
                    className="w-full rounded-none border border-black/[0.1] bg-[var(--hinthar-navy-light)]/60 px-3 py-2 text-sm text-[var(--hinthar-text)] outline-none focus:border-[var(--hinthar-navy)] focus:bg-white"
                    placeholder="Term 4 / Exam"
                    value={termForm.name}
                    onChange={(e) => setTermForm({ ...termForm, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--hinthar-muted)]">Start</label>
                  <input
                    type="date"
                    className="w-full rounded-none border border-black/[0.1] bg-[var(--hinthar-navy-light)]/60 px-3 py-2 text-sm text-[var(--hinthar-text)] outline-none focus:border-[var(--hinthar-navy)] focus:bg-white"
                    value={termForm.startDate}
                    onChange={(e) => setTermForm({ ...termForm, startDate: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--hinthar-muted)]">End</label>
                  <input
                    type="date"
                    className="w-full rounded-none border border-black/[0.1] bg-[var(--hinthar-navy-light)]/60 px-3 py-2 text-sm text-[var(--hinthar-text)] outline-none focus:border-[var(--hinthar-navy)] focus:bg-white"
                    value={termForm.endDate}
                    onChange={(e) => setTermForm({ ...termForm, endDate: e.target.value })}
                    required
                  />
                </div>
                <button
                  disabled={busy}
                  className="inline-flex items-center justify-center gap-1 rounded-none bg-[var(--hinthar-text)] px-4 py-2.5 text-xs font-medium text-white transition hover:bg-black/85 disabled:opacity-50"
                >
                  + Add Term
                </button>
              </form>
            </section>

            {/* Cohorts in this Academic Year */}
            <section className="rounded-none border border-black/[0.06] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-[var(--hinthar-text)]">Classes ({selectedYear.classes.length})</h3>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddCohort((prev) => !prev)}
                    className="rounded-none bg-[var(--hinthar-text)] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-black/85"
                  >
                    {showAddCohort ? "Close" : "+ Add Class"}
                  </button>
                  <select
                    className="rounded-none border border-black/[0.1] bg-[var(--hinthar-navy-light)]/60 px-3 py-1.5 text-xs text-[var(--hinthar-text)] outline-none focus:border-[var(--hinthar-navy)] focus:bg-white"
                    value={assignClassId}
                    onChange={(e) => setAssignClassId(e.target.value)}
                  >
                    <option value="">
                      {unassignedOrOtherClasses.length === 0 ? "No unassigned classes" : "Assign class..."}
                    </option>
                    {unassignedOrOtherClasses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title} {c.level?.title ? `(${c.level.title})` : ""} — Unassigned
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={busy || !assignClassId}
                    onClick={() =>
                      run(
                        () => api(`classes/${assignClassId}/academic-year`, "PATCH", { academicYearId: selectedYear.id }),
                        "Class assigned.",
                      )
                    }
                    className="rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[var(--hinthar-navy-hover)] disabled:opacity-40"
                  >
                    Assign
                  </button>
                </div>
              </div>

              {showAddCohort && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!cohortForm.title.trim()) return;
                    void run(async () => {
                      const res = await fetch("/api/classes", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          title: cohortForm.title.trim(),
                          levelId: cohortForm.levelId || null,
                          room: cohortForm.room || null,
                          deliveryMode: cohortForm.deliveryMode,
                          academicYearId: selectedYear.id,
                        }),
                      });
                      const data = await res.json().catch(() => ({}));
                      if (!res.ok) throw new Error(data.message || data.error || "Failed to create class");
                      setCohortForm({ title: "", levelId: "", room: campuses[0]?.name || "", deliveryMode: "IN_PERSON" });
                      setShowAddCohort(false);
                    }, "Class created and linked to this academic year.");
                  }}
                  className="grid gap-3 rounded-none border border-black/[0.06] bg-[var(--hinthar-navy-light)]/50 p-3 sm:grid-cols-5 sm:items-end"
                >
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[var(--hinthar-muted)]">Class Name *</label>
                    <input
                      required
                      placeholder="e.g. K5 or IAL H"
                      value={cohortForm.title}
                      onChange={(e) => setCohortForm({ ...cohortForm, title: e.target.value })}
                      className="w-full rounded-none border border-black/[0.1] bg-white px-3 py-2 text-xs text-[var(--hinthar-text)] outline-none focus:border-[var(--hinthar-navy)]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[var(--hinthar-muted)]">Academic Level</label>
                    <select
                      value={cohortForm.levelId}
                      onChange={(e) => setCohortForm({ ...cohortForm, levelId: e.target.value })}
                      className="w-full rounded-none border border-black/[0.1] bg-white px-3 py-2 text-xs text-[var(--hinthar-text)] outline-none focus:border-[var(--hinthar-navy)]"
                    >
                      <option value="">Select level...</option>
                      {levels.map((lv) => (
                        <option key={lv.id} value={lv.id}>
                          {lv.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[var(--hinthar-muted)]">Campus</label>
                    <select
                      value={cohortForm.room}
                      onChange={(e) => setCohortForm({ ...cohortForm, room: e.target.value })}
                      className="w-full rounded-none border border-black/[0.1] bg-white px-3 py-2 text-xs text-[var(--hinthar-text)] outline-none focus:border-[var(--hinthar-navy)]"
                    >
                      <option value="">Select campus...</option>
                      {campuses.map((campus) => (
                        <option key={campus.id} value={campus.name}>
                          {campus.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[var(--hinthar-muted)]">Mode</label>
                    <select
                      value={cohortForm.deliveryMode}
                      onChange={(e) =>
                        setCohortForm({ ...cohortForm, deliveryMode: e.target.value as "IN_PERSON" | "ONLINE" })
                      }
                      className="w-full rounded-none border border-black/[0.1] bg-white px-3 py-2 text-xs text-[var(--hinthar-text)] outline-none focus:border-[var(--hinthar-navy)]"
                    >
                      <option value="IN_PERSON">In-Person</option>
                      <option value="ONLINE">Online</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-4 py-2 text-xs font-medium text-white transition hover:bg-[var(--hinthar-navy-hover)] disabled:opacity-50"
                  >
                    Create Class
                  </button>
                </form>
              )}
              <div className="flex flex-wrap gap-2">
                {selectedYear.classes.map((c) => (
                  <span
                    key={c.id}
                    className="rounded-none border border-black/[0.06] bg-[var(--hinthar-navy-light)] px-3 py-1.5 text-xs font-medium text-[var(--hinthar-text)]"
                  >
                    {c.title} {c.level?.title ? `(${c.level.title})` : ""}
                  </span>
                ))}
                {selectedYear.classes.length === 0 && (
                  <span className="text-xs text-[var(--hinthar-muted)]">No classes assigned to this academic year yet.</span>
                )}
              </div>
            </section>
              </>
            )}
          </div>
        )}
        {selectedYear && selectedYearSection === "calendar" && (
          <>
            <AcademicYearArchivePanel
              academicYearId={selectedYear.id}
              academicYearLabel={selectedYear.label}
              isClosed={selectedYear.isClosed}
            />
            <MonthlyRecordsPanel
              academicYearId={selectedYear.id}
              academicYearLabel={selectedYear.label}
            />
          </>
        )}
        {selectedYear && showCloseYearModal && (
          <CloseYearConfirmModal
            academicYearId={selectedYear.id}
            academicYearLabel={selectedYear.label}
            onClose={() => setShowCloseYearModal(false)}
            onClosed={async () => {
              setShowCloseYearModal(false);
              setMsg(`Academic year "${selectedYear.label}" closed and snapshotted (read-only).`);
              await load(selectedYear.id);
            }}
          />
        )}
        {showImportYears && (
          <ImportDrawer
            open={showImportYears}
            kind="ACADEMIC_YEARS"
            endpoint="/api/academics/import/years"
            title="Import Academic Years"
            onClose={() => setShowImportYears(false)}
            onImported={async (_batchId, summary) => {
              setMsg(`Imported ${summary.create} created, ${summary.update} updated.`);
              await load();
            }}
          />
        )}
      </div>
    </AdminShell>
  );
}
