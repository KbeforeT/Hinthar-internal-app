"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { AdminShell } from "@/components/AdminShell";

type LevelOpt = { id: string; levelCode: string; title: string };
type ClassOpt = { id: string; classCode: string; title: string; room?: string | null; levelId?: string | null; level?: LevelOpt | null };
type TeacherOpt = { id: string; teacherCode: string; fullName?: string; name?: string };
type CourseOpt = { id: string; courseCode?: string; title: string; levelId?: string | null }; type StudentOpt = { id: number; uniqueCode: string; name: string; className?: string | null; levelId?: string | null; academicYear?: string | null; major?: { id: string; title: string } | null };

type ScheduleItem = {
  id: string;
  classId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room: string;
  subject?: string | null;
  teacher?: TeacherOpt | null;
  classGroup?: {
    id: string;
    title: string;
    room?: string | null;
    levelId?: string | null;
    level?: LevelOpt | null;
    enrollments?: { student: StudentOpt }[];
  } | null;
};

type SessionItem = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  teacherId?: string | null;
  actualTeacherId?: string | null;
  teacher?: TeacherOpt | null;
  actualTeacher?: TeacherOpt | null;
};

type PeriodCol = {
  start: string;
  end: string;
  top: string;
  bottom: string;
  isLunch?: boolean;
};

const DAYS = [
  { num: 1, label: "Monday" },
  { num: 2, label: "Tuesday" },
  { num: 3, label: "Wednesday" },
  { num: 4, label: "Thursday" },
  { num: 5, label: "Friday" },
];

const DEFAULT_PERIODS: PeriodCol[] = [
  { start: "10:00", end: "10:50", top: "10:00 am", bottom: "10:50 am" },
  { start: "11:00", end: "11:50", top: "11:00 am", bottom: "11:50 am" },
  { start: "12:00", end: "12:50", top: "12:00 pm", bottom: "12:50 pm", isLunch: true },
  { start: "13:00", end: "13:50", top: "1:00 pm", bottom: "1:50 pm" },
  { start: "14:00", end: "14:50", top: "2:00 pm", bottom: "2:50 pm" },
  { start: "15:00", end: "15:50", top: "3:00 pm", bottom: "3:50 pm" },
];

function format12h(hhmm: string) {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  if (Number.isNaN(h)) return hhmm;
  const suffix = h >= 12 ? "pm" : "am";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr || "00"} ${suffix}`;
}

const SUBJECT_PALETTE = [
  "bg-purple-200 text-zinc-900",
  "bg-purple-400 text-white",
  "bg-yellow-200 text-zinc-900",
  "bg-sky-200 text-zinc-900",
  "bg-sky-500 text-white",
  "bg-amber-400 text-zinc-900",
  "bg-lime-400 text-zinc-900",
  "bg-rose-200 text-zinc-900",
];

function subjectColor(label: string) {
  let h = 0;
  for (let i = 0; i < label.length; i++) h = label.charCodeAt(i) + ((h << 5) - h);
  return SUBJECT_PALETTE[Math.abs(h) % SUBJECT_PALETTE.length];
}

function isExamLevel(lvl?: LevelOpt | null) {
  if (!lvl) return false;
  return ["LVL-K", "LVL-L"].includes(lvl.levelCode) || /^(IG|IAL|O.?Level|A.?Level)/i.test(lvl.title);
}

function displayLevelTitle(lvl: LevelOpt) {
  if (lvl.levelCode === "LVL-K" || /^IG$/i.test(lvl.title)) return "O-Level (IGCSE)";
  if (lvl.levelCode === "LVL-L" || /^IAL$/i.test(lvl.title)) return "A-Level (IAL)";
  return lvl.title;
}

function baseCohortTitle(title?: string | null) {
  const t = (title || "").trim();
  const idx = t.indexOf(" — ");
  return idx > 0 ? t.slice(0, idx).trim() : t;
}

const tName = (t?: TeacherOpt | null) => t?.fullName || t?.name || "Unassigned";

export default function SchedulePage() {
  const [darkMode, setDarkMode] = useState(false);
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [levels, setLevels] = useState<LevelOpt[]>([]);
  const [classes, setClasses] = useState<ClassOpt[]>([]);
  const [teachers, setTeachers] = useState<TeacherOpt[]>([]);
  const [students, setStudents] = useState<StudentOpt[]>([]); const [courses, setCourses] = useState<CourseOpt[]>([]); const [majorFilter, setMajorFilter] = useState<string>("ALL");

  const [selectedYear, setSelectedYear] = useState<string>("");
  const [yearPickerOpen, setYearPickerOpen] = useState<boolean>(true);
  const [selectedLevelId, setSelectedLevelId] = useState<string>("");
  const [selectedCohortId, setSelectedCohortId] = useState<string>("");
  const [filterTeacher, setFilterTeacher] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);

  // Single unified drawer state (handles Create New, Click Empty Cell, and Edit Existing Cell)
  const [drawerOpen, setDrawerOpen] = useState(false); const [studentSearch, setStudentSearch] = useState("");
  const [editingSlot, setEditingSlot] = useState<ScheduleItem | null>(null);
  const [lockedSlotTime, setLockedSlotTime] = useState(false);
  const [periodCols, setPeriodCols] = useState<PeriodCol[]>(DEFAULT_PERIODS);
  const [editingCol, setEditingCol] = useState<PeriodCol | null>(null);

  const [form, setForm] = useState({
    cohortTitle: "",
    subject: "",
    teacherName: "",
    dayOfWeek: 1,
    startTime: "10:00",
    endTime: "10:50",
    room: "209",
    studentIds: [] as number[],
  });

  const [todayStr, setTodayStr] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const endMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);
    setTodayStr(today);
    setFromDate(today);
    setToDate(endMonth);
  }, []);

  // Substitute state (shown inside the same drawer when editing an existing slot)
  const [slotSessions, setSlotSessions] = useState<SessionItem[]>([]);
  const [subTeacherId, setSubTeacherId] = useState("");
  const [subScope, setSubScope] = useState<"NEXT_7" | "ALL_UPCOMING" | "SINGLE">("NEXT_7");
  const [singleSessionId, setSingleSessionId] = useState("");
  const [busySub, setBusySub] = useState(false);

  useEffect(() => {
    const onTheme = (e: Event) => {
      const d = (e as CustomEvent<{ darkMode?: boolean }>).detail?.darkMode;
      if (typeof d === "boolean") setDarkMode(d);
    };
    window.addEventListener("hinthar:theme-changed", onTheme);
    return () => window.removeEventListener("hinthar:theme-changed", onTheme);
  }, []);

  const loadData = useCallback(async () => {
    const res = await fetch("/api/schedules", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    setSchedules(Array.isArray(data.schedules) ? data.schedules : []);
    if (data.meta) {
      const rawLevels: LevelOpt[] = Array.isArray(data.meta.levels) ? data.meta.levels : [];
      const rawClasses: ClassOpt[] = Array.isArray(data.meta.classes) ? data.meta.classes : [];
      const rawStudents: StudentOpt[] = Array.isArray(data.meta.students) ? data.meta.students : [];
      setClasses(rawClasses);
      setTeachers(Array.isArray(data.meta.teachers) ? data.meta.teachers : []);
      setStudents(rawStudents); setCourses(Array.isArray(data.meta.courses) ? data.meta.courses : []);

      const usedLevelIds = new Set<string>();
      rawClasses.forEach((c) => c.levelId && usedLevelIds.add(c.levelId));
      rawStudents.forEach((s) => s.levelId && usedLevelIds.add(s.levelId));
      setLevels(
        rawLevels.filter(
          (l) => (usedLevelIds.size === 0 || usedLevelIds.has(l.id) || ["LVL-K", "LVL-L"].includes(l.levelCode))
        )
      );
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const academicYears = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.academicYear && s.academicYear.trim()) set.add(s.academicYear.trim());
    });
    const list = Array.from(set).sort().reverse();
    return list.length ? list : ["2026"];
  }, [students]);

  

  const yearLevels = useMemo(() => {
    if (!selectedYear) return levels;
    const ids = new Set<string>();
    students.forEach((st) => {
      if (st.academicYear === selectedYear && st.levelId) ids.add(st.levelId);
    });
    const matched = levels.filter((l) => ids.has(l.id));
    return matched.length ? matched : levels;
  }, [levels, students, selectedYear]);

  useEffect(() => {
    if (yearLevels.length > 0 && !yearLevels.some((l) => l.id === selectedLevelId)) {
      setSelectedLevelId(yearLevels[0].id);
    }
  }, [yearLevels, selectedLevelId]);

  const levelCohorts = useMemo(() => {
    const raw = !selectedLevelId ? classes : classes.filter((c) => c.levelId === selectedLevelId);
    const seen = new Map<string, ClassOpt>();
    for (const c of raw) {
      const base = baseCohortTitle(c.title);
      if (!seen.has(base)) seen.set(base, { ...c, title: base });
    }
    return Array.from(seen.values());
  }, [classes, selectedLevelId]);

  useEffect(() => {
    if (levelCohorts.length > 0) {
      if (!levelCohorts.some((c) => c.id === selectedCohortId)) {
        setSelectedCohortId(levelCohorts[0].id);
      }
    } else {
      setSelectedCohortId("");
    }
  }, [levelCohorts, selectedCohortId]);

  const activeCohort = useMemo(
    () => classes.find((c) => c.id === selectedCohortId) || null,
    [classes, selectedCohortId]
  );
  const activeLevel = useMemo(
    () => levels.find((l) => l.id === selectedLevelId) || null,
    [levels, selectedLevelId]
  );

  const cohortSchedules = useMemo(() => {
    return schedules.filter((s) => {
      if (activeCohort && baseCohortTitle(s.classGroup?.title) !== activeCohort.title) return false;
      if (!activeCohort && selectedLevelId && s.classGroup?.levelId !== selectedLevelId) return false;
      if (filterTeacher && s.teacher?.id !== filterTeacher) return false;
      return true;
    });
  }, [schedules, activeCohort, selectedLevelId, filterTeacher]);

  const subjectOfferings = useMemo(() => {
    const map = new Map<string, ScheduleItem>();
    for (const s of cohortSchedules) {
      const subj = (s.subject || baseCohortTitle(s.classGroup?.title) || "General").trim();
      if (!map.has(subj)) map.set(subj, s);
    }
    return Array.from(map.entries());
  }, [cohortSchedules]);

  const periodColumns = useMemo(() => {
    const map = new Map<string, PeriodCol>();
    periodCols.forEach((p) => map.set(p.start, p));

    cohortSchedules.forEach((s) => {
      if (!s.startTime || !s.endTime) return;
      if (map.has(s.startTime)) return;
      map.set(s.startTime, {
        start: s.startTime,
        end: s.endTime,
        top: format12h(s.startTime),
        bottom: format12h(s.endTime),
      });
    });

    return Array.from(map.values()).sort((a, b) => a.start.localeCompare(b.start));
  }, [periodCols, cohortSchedules]);

  function openColumnEdit(col: PeriodCol) {
    setEditingSlot(null);
    setEditingCol(null);
    setEditingCol(col);
    setLockedSlotTime(false);
    setForm((p) => ({ ...p, startTime: col.start, endTime: col.end }));
    setDrawerOpen(true);
  }

  const visibleStudents = useMemo(() => {
    const cohortTitle = (activeCohort?.title || "").trim().toLowerCase();
    const levelTitle = (activeLevel?.title || "").trim().toLowerCase();
    return students.filter((st) => {
      if (selectedYear && st.academicYear && st.academicYear.trim() !== selectedYear) return false;
      const stClass = (st.className || "").trim().toLowerCase();
      if (cohortTitle && stClass) return stClass === cohortTitle;
      if (selectedLevelId && st.levelId) return st.levelId === selectedLevelId;
      if (levelTitle && (st as { level?: { title?: string } }).level?.title) {
        return (st as { level?: { title?: string } }).level!.title!.trim().toLowerCase() === levelTitle;
      }
      return true;
    });
  }, [students, selectedYear, selectedLevelId, activeCohort, activeLevel]);

  const availableMajors = useMemo(() => {
    const set = new Set<string>();
    visibleStudents.forEach((st) => {
      if (st.major?.title) set.add(st.major.title.trim());
    });
    return Array.from(set).sort();
  }, [visibleStudents]);

  const cohortRoom = useMemo(() => {
    const fromSlot = cohortSchedules.find((s) => s.room && s.room !== "TBD")?.room;
    return fromSlot || activeCohort?.room || "209";
  }, [cohortSchedules, activeCohort]);

  // Open unified form for Creating (from "+ ADD PERIOD" or clicking an empty cell)
  function openCreateForm(opts?: { cohort?: ClassOpt | null; dayNum?: number; startTime?: string; endTime?: string; lockTime?: boolean }) {
    const targetCohort = opts?.cohort || activeCohort;
    if (targetCohort) setSelectedCohortId(targetCohort.id);
    setEditingSlot(null);
    setEditingCol(null);
    setLockedSlotTime(Boolean(opts?.lockTime));
    setSlotSessions([]);
    setForm({
      cohortTitle: targetCohort?.title || "",
      subject: "",
      teacherName: "",
      dayOfWeek: opts?.dayNum ?? 1,
      startTime: opts?.startTime ?? "10:00",
      endTime: opts?.endTime ?? "10:50",
      room: targetCohort?.room || cohortRoom || "209",
      studentIds: [],
    });
    setDrawerOpen(true);
  }

  // Open the EXACT SAME unified form for Editing an existing cell in the table
  async function openEditForm(slot: ScheduleItem) {
    setEditingSlot(slot);
    setEditingCol(null);
    setLockedSlotTime(false);
    setSubTeacherId("");
    setSingleSessionId("");
    setForm({
      cohortTitle: baseCohortTitle(slot.classGroup?.title) || activeCohort?.title || "",
      subject: slot.subject || "",
      teacherName: slot.teacher ? tName(slot.teacher) : "",
      dayOfWeek: Number(slot.dayOfWeek) || 1,
      startTime: slot.startTime,
      endTime: slot.endTime,
      room: slot.room || "209",
      studentIds: (slot.classGroup?.enrollments || []).map((e) => Number(e.student.id)),
    });
    setDrawerOpen(true);

    const res = await fetch(`/api/schedules/${encodeURIComponent(slot.id)}/sessions`, { cache: "no-store" });
    const list = await res.json().catch(() => []);
    setSlotSessions(Array.isArray(list) ? list : []);
  }

  // Single unified submit handler for both Create (POST) and Edit (PATCH)
  async function handleSaveForm(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const cohortTitle = form.cohortTitle.trim() || activeCohort?.title || "General Cohort";
      const subjectName = form.subject.trim() || cohortTitle;

      if (editingCol) {
        setPeriodCols((prev) =>
          prev.map((c) =>
            c.start === editingCol.start && c.end === editingCol.end
              ? { ...c, start: form.startTime, end: form.endTime, top: format12h(form.startTime), bottom: format12h(form.endTime) }
              : c
          )
        );
        const affected = cohortSchedules.filter((s) => s.startTime === editingCol.start);
        if (affected.length > 0) {
          await Promise.all(
            affected.map((s) =>
              fetch(`/api/schedules/${encodeURIComponent(s.id)}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ startTime: form.startTime, endTime: form.endTime }),
              })
            )
          );
        }
        setToast(`Updated column time to ${format12h(form.startTime)} - ${format12h(form.endTime)}.`);
        setEditingCol(null);
      } else if (!editingSlot) {
        const res = await fetch("/api/schedules", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            className: isExamLevel(activeLevel) ? `${baseCohortTitle(cohortTitle)} — ${subjectName}` : cohortTitle,
            subject: subjectName,
            teacherName: form.teacherName.trim(),
            dayOfWeek: Number(form.dayOfWeek),
            startTime: form.startTime,
            endTime: form.endTime,
            room: form.room.trim() || "209",
            levelId: selectedLevelId || undefined,
            studentIds: form.studentIds,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(Array.isArray(data.message) ? data.message.join(", ") : data.message || "Error creating schedule");
          return;
        }
        setToast(`Added ${subjectName} (${format12h(form.startTime)} - ${format12h(form.endTime)}).`);
      } else {
        const matchedTeacher = teachers.find(
          (t) => tName(t).toLowerCase() === form.teacherName.trim().toLowerCase()
        );
        const [patchRes] = await Promise.all([
          fetch(`/api/schedules/${encodeURIComponent(editingSlot.id)}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              subject: subjectName,
              teacherId: matchedTeacher ? matchedTeacher.id : editingSlot.teacher?.id || null,
              dayOfWeek: Number(form.dayOfWeek),
              startTime: form.startTime,
              endTime: form.endTime,
              room: form.room.trim() || "209",
            }),
          }),
          fetch(`/api/schedules/${encodeURIComponent(editingSlot.id)}/students`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ studentIds: form.studentIds }),
          }),
        ]);
        const data = await patchRes.json().catch(() => ({}));
        if (!patchRes.ok) {
          setError(Array.isArray(data.message) ? data.message.join(", ") : data.message || "Error updating period");
          return;
        }
        setToast(`Updated ${subjectName}.`);
      }

      setDrawerOpen(false);
      setEditingSlot(null);
    setEditingCol(null);
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleGenerate() {
    setGenerating(true);
    setError("");
    try {
      const res = await fetch("/api/schedules/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromDate, toDate, classId: selectedCohortId || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || "Failed to generate sessions");
        return;
      }
      setToast(`Generated ${data.generated ?? 0} sessions (${data.existing ?? 0} already existed).`);
      if (editingSlot) {
        const sRes = await fetch(`/api/schedules/${encodeURIComponent(editingSlot.id)}/sessions`);
        setSlotSessions(await sRes.json().catch(() => []));
      }
    } finally {
      setGenerating(false);
    }
  }

  const targetSessions = useMemo(() => {
    const in7Days = todayStr ? new Date(new Date(todayStr).getTime() + 7 * 86400000).toISOString().slice(0, 10) : "";
    if (subScope === "SINGLE") {
      return slotSessions.filter((s) => s.id === singleSessionId && s.status === "SCHEDULED");
    }
    if (subScope === "NEXT_7") {
      return slotSessions.filter((s) => s.date >= todayStr && s.date <= in7Days && s.status === "SCHEDULED");
    }
    return slotSessions.filter((s) => s.date >= todayStr && s.status === "SCHEDULED");
  }, [slotSessions, subScope, singleSessionId, todayStr]);

  async function handleApplySubstitute(clear = false) {
    if (!editingSlot || !targetSessions.length) return;
    setBusySub(true);
    try {
      await Promise.all(
        targetSessions.map((sess) =>
          fetch(`/api/schedules/sessions/${encodeURIComponent(sess.id)}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ actualTeacherId: clear ? null : subTeacherId || null }),
          })
        )
      );
      const sRes = await fetch(`/api/schedules/${encodeURIComponent(editingSlot.id)}/sessions`);
      setSlotSessions(await sRes.json().catch(() => []));
      setToast(clear ? "Reverted to regular teacher." : `Substitute applied to ${targetSessions.length} session(s).`);
    } finally {
      setBusySub(false);
    }
  }

  async function handleToggleSessionCancel(sess: SessionItem) {
    if (!editingSlot) return;
    const nextStatus = sess.status === "CANCELLED" ? "SCHEDULED" : "CANCELLED";
    await fetch(`/api/schedules/sessions/${encodeURIComponent(sess.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    const sRes = await fetch(`/api/schedules/${encodeURIComponent(editingSlot.id)}/sessions`);
    setSlotSessions(await sRes.json().catch(() => []));
  }

  async function handleDeleteSlot(id: string) {
    await fetch(`/api/schedules/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (editingSlot?.id === id) {
      setDrawerOpen(false);
      setEditingSlot(null);
    setEditingCol(null);
    }
    await loadData();
  }

  const cardBg = darkMode ? "bg-black border-zinc-800 text-white" : "bg-white border-zinc-200 text-zinc-900";


  return (
    <AdminShell title="Schedules & Teacher Assignment">
      <div className={darkMode ? "space-y-4 text-white" : "space-y-4 text-zinc-900"}>
        <div>
          <h2 className="text-lg font-bold tracking-tight">Timetable by Academic Year, Level &amp; Cohort</h2>
          <p className="text-xs text-zinc-500">
            Select an Academic Year, Level, and Cohort, then click any cell to add or edit a period.
          </p>
        </div>

        {(error || toast) && (
          <div
            className={`p-3 rounded-lg border text-xs flex justify-between items-center ${
              error ? "bg-red-50 border-red-200 text-red-700" : "bg-emerald-50 border-emerald-200 text-emerald-800"
            }`}
          >
            <span>{error || toast}</span>
            <button type="button" onClick={() => { setError(""); setToast(""); }} className="font-bold px-2">
              &times;
            </button>
          </div>
        )}

                {/* STEP 1: Academic Year Trigger Button + Collapsible Year Selection Box */}
        <div className="space-y-3">
                    <div className="space-y-2.5">
            {/* Row 1: Academic Year + Level */}
            <div className="flex flex-wrap items-center gap-2">
              {selectedYear && !yearPickerOpen && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedYear("");
                    setYearPickerOpen(true);
                  }}
                  className="px-3.5 py-2 rounded-lg border border-zinc-300 bg-white text-zinc-900 text-xs font-semibold hover:border-black transition"
                >
                  &larr; All Academic Years ({selectedYear})
                </button>
              )}

              {selectedYear && !yearPickerOpen && (
                <>
                  <span className="text-zinc-400 text-xs">&rsaquo;</span>
                  <select
                    aria-label="Select Level"
                    value={selectedLevelId}
                    onChange={(e) => setSelectedLevelId(e.target.value)}
                    className="border border-zinc-300 rounded-lg px-3 py-2 text-xs font-semibold bg-white text-zinc-900"
                  >
                    {yearLevels.map((lvl) => (
                      <option key={lvl.id} value={lvl.id}>
                        {displayLevelTitle(lvl)}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>

            {/* Row 2: Cohort Buttons directly under Level */}
            {selectedYear && !yearPickerOpen && (
              <div className="flex flex-wrap items-center gap-2">
                {levelCohorts.map((coh) => {
                  const active = selectedCohortId === coh.id;
                  return (
                    <div
                      key={coh.id}
                      onClick={() => setSelectedCohortId(coh.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => e.key === "Enter" && setSelectedCohortId(coh.id)}
                      className={`px-3.5 py-2 rounded-lg border cursor-pointer text-xs font-semibold flex items-center gap-2.5 transition ${
                        active
                          ? "bg-zinc-900 text-white border-zinc-900"
                          : "bg-white text-zinc-800 border-zinc-300 hover:border-zinc-500"
                      }`}
                    >
                      <span>{coh.title}</span>
                      <button
                        type="button"
                        title={`Add period with custom time to ${coh.title}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          openCreateForm({ cohort: coh, lockTime: false });
                        }}
                        className={`w-5 h-5 rounded flex items-center justify-center text-xs font-bold ${
                          active
                            ? "bg-zinc-700 text-white hover:bg-zinc-600"
                            : "bg-zinc-100 text-zinc-800 hover:bg-zinc-200"
                        }`}
                      >
                        +
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Year Selection Box (appears when Academic Year button is clicked) */}
          {/* Year Selection Cards (2-column Admin Hub layout) */}
          {yearPickerOpen && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto pt-2">
              {academicYears.map((yr, idx) => {
                const yearStudentCount = students.filter((st) => st.academicYear === yr).length;
                const codeBadge = `YR-0${idx + 1}`;
                return (
                  <div
                    key={yr}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setSelectedYear(yr);
                      setYearPickerOpen(false);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedYear(yr);
                        setYearPickerOpen(false);
                      }
                    }}
                    className={`group cursor-pointer w-full h-[248px] rounded-xl border overflow-hidden flex flex-col text-left transition ${
                      darkMode
                        ? "border-zinc-800 bg-zinc-950 text-white hover:border-white"
                        : "border-zinc-300 bg-white text-zinc-900 hover:border-black"
                    }`}
                  >
                    <div
                      className={`h-[144px] w-full border-b px-5 py-4 flex flex-col justify-between ${
                        darkMode
                          ? "border-zinc-800 bg-zinc-900/70"
                          : "border-zinc-200 bg-zinc-100/80"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-[11px] font-mono uppercase tracking-wider ${
                            darkMode ? "text-zinc-400" : "text-zinc-500"
                          }`}
                        >
                          {yearStudentCount} STUDENTS
                        </span>
                        <span
                          className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                            darkMode
                              ? "border-zinc-700 text-zinc-300"
                              : "border-zinc-300 bg-white text-zinc-600"
                          }`}
                        >
                          {codeBadge}
                        </span>
                      </div>
                      <div className="flex items-end justify-between">
                        <span className="text-xl font-bold tracking-tight leading-snug truncate pr-3">
                          {yr}
                        </span>
                        <span className="text-sm font-semibold transition-transform group-hover:translate-x-1">
                          &rarr;
                        </span>
                      </div>
                    </div>
                    <div className="flex-1 px-5 py-4 flex flex-col justify-start">
                      <p
                        className={`text-xs leading-relaxed line-clamp-2 ${
                          darkMode ? "text-zinc-300" : "text-zinc-600"
                        }`}
                      >
                        Manage weekly timetable periods, room slots, and teacher assignments for the {yr} academic year.
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* STEP 2: Toolbar & Timetable (shown once a Year is selected) */}
        {selectedYear && (
          <div className="space-y-3.5">
            <div className={`border rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2 ${cardBg}`}>
              <select
                value={filterTeacher}
                onChange={(e) => setFilterTeacher(e.target.value)}
                className="border border-zinc-300 rounded-md px-2.5 py-1.5 text-xs bg-white text-zinc-900"
              >
                <option value="">All Teachers</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>{tName(t)}</option>
                ))}
              </select>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="border border-zinc-300 rounded px-2 py-1 text-zinc-900 bg-white"
                />
                <span>to</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="border border-zinc-300 rounded px-2 py-1 text-zinc-900 bg-white"
                />
                <button
                  type="button"
                  disabled={generating}
                  onClick={() => void handleGenerate()}
                  className="px-3 py-1.5 rounded bg-zinc-900 text-white font-medium hover:bg-zinc-800 disabled:opacity-50"
                >
                  {generating ? "..." : "Generate Sessions"}
                </button>
              </div>
            </div>

                        {isExamLevel(activeLevel) && subjectOfferings.length > 0 && (
              <div className={`border rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 ${cardBg}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono uppercase text-zinc-500">
                    Subject Rosters (Click to assign students once):
                  </span>
                  {subjectOfferings.map(([subj, repSlot]) => {
                    const count = repSlot.classGroup?.enrollments?.length ?? 0;
                    return (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => {
                          setStudentSearch("");
                          void openEditForm(repSlot);
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-300 bg-zinc-50 hover:border-zinc-900 text-xs font-semibold text-zinc-900 transition"
                      >
                        <span>{subj}</span>
                        <span className="px-1.5 py-0.2 rounded bg-zinc-900 text-white font-mono text-[10px]">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* MATRIX TIMETABLE TABLE */}
            <div className="overflow-x-auto border border-zinc-800 rounded-lg bg-white text-zinc-900 shadow-sm">
              <table className="w-full border-collapse text-center text-xs min-w-[780px]">
                <thead>
                  <tr>
                    <th
                      colSpan={periodColumns.length + 1}
                      className="border border-zinc-800 py-2 px-3 text-sky-700 font-bold text-sm bg-white"
                    >
                      Timetable _ {activeLevel ? displayLevelTitle(activeLevel) : "Level"} {activeCohort ? `(${activeCohort.title})` : ""} — {selectedYear}
                    </th>
                  </tr>
                  <tr className="bg-white font-semibold">
                    <th className="border border-zinc-800 py-2 px-3 w-28" />
                    {periodColumns.map((p) => (
                      <th key={`${p.start}-${p.end}`} onClick={() => openColumnEdit(p)} title="Click to edit column time" className="border border-zinc-800 py-1.5 px-2 leading-tight cursor-pointer hover:bg-zinc-100 transition">
                        <div>{p.top}</div>
                        <div className="text-[10px] text-zinc-500">-</div>
                        <div>{p.bottom}</div>
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {DAYS.map((day, rowIdx) => {
                    const daySlots = cohortSchedules.filter((s) => Number(s.dayOfWeek) === day.num);
                    const cells: React.ReactNode[] = [];

                    for (let i = 0; i < periodColumns.length; i++) {
                      const period = periodColumns[i];

                      if (period.isLunch) {
                        if (rowIdx === 0) {
                          cells.push(
                            <td
                              key="lunch"
                              rowSpan={DAYS.length}
                              className="border border-zinc-800 bg-white font-semibold text-zinc-800 w-16 select-none"
                            >
                              <div className="mx-auto [writing-mode:vertical-rl] rotate-180 tracking-wider text-xs">
                                Lunch Break
                              </div>
                            </td>
                          );
                        }
                        continue;
                      }

                      const matchingSlots = daySlots.filter((s) => s.startTime === period.start);

                      if (matchingSlots.length > 0) {
                        const maxEnd = matchingSlots.reduce((m, s) => (s.endTime > m ? s.endTime : m), period.end);
                        let span = 1;
                        while (
                          i + span < periodColumns.length &&
                          !periodColumns[i + span].isLunch &&
                          periodColumns[i + span].end <= maxEnd
                        ) {
                          span++;
                        }

                        cells.push(
                          <td
                            key={`${day.num}-${period.start}-group`}
                            colSpan={span}
                            className="border border-zinc-800 p-1 align-top bg-white"
                          >
                            <div className="space-y-1">
                              {matchingSlots.map((slot) => {
                                const label = slot.subject || "Untitled Subject";
                                const colorCls = subjectColor(label);
                                const count = slot.classGroup?.enrollments?.length;
                                return (
                                  <div
                                    key={slot.id}
                                    onClick={() => void openEditForm(slot)}
                                    className={`rounded px-2 py-1.5 cursor-pointer transition hover:opacity-90 ${colorCls}`}
                                  >
                                    <div className="font-bold text-xs leading-tight">
                                      {label} {slot.room ? `· Rm ${slot.room}` : ""}
                                    </div>
                                    <div className="text-[10px] opacity-85 mt-0.5">
                                      {tName(slot.teacher)}{typeof count === "number" ? ` (${count})` : ""}
                                    </div>
                                  </div>
                                );
                              })}
                              <button
                                type="button"
                                title="Add another parallel subject at this time"
                                onClick={() =>
                                  openCreateForm({
                                    cohort: activeCohort,
                                    dayNum: day.num,
                                    startTime: period.start,
                                    endTime: period.end,
                                    lockTime: true,
                                  })
                                }
                                className="w-full rounded border border-dashed border-zinc-300 py-0.5 text-[10px] font-mono text-zinc-500 hover:border-zinc-700 hover:text-zinc-900"
                              >
                                + Parallel Subject
                              </button>
                            </div>
                          </td>
                        );

                        i += span - 1;
                      } else {
                        cells.push(
                          <td
                            key={`${day.num}-${period.start}`}
                            onClick={() =>
                              openCreateForm({
                                cohort: activeCohort,
                                dayNum: day.num,
                                startTime: period.start,
                                endTime: period.end,
                                lockTime: true,
                              })
                            }
                            title={`Assign subject to ${day.label} ${period.top} - ${period.bottom}`}
                            className="border border-zinc-800 py-2 px-2 bg-white hover:bg-zinc-100 cursor-pointer text-transparent hover:text-zinc-500 transition"
                          >
                            +
                          </td>
                        );
                      }
                    }

                    return (
                      <tr key={day.num}>
                        <td className="border border-zinc-800 py-2.5 px-3 font-semibold bg-white">{day.label}</td>
                        {cells}
                      </tr>
                    );
                  })}

                  <tr className="bg-white font-semibold text-xs">
                    <td className="border border-zinc-800 py-1.5 px-3">Room - {cohortRoom}</td>
                    <td colSpan={periodColumns.length} className="border border-zinc-800 py-1.5 px-3 text-left text-zinc-500 font-normal">
                      Click an empty slot to assign a subject at that time, click any filled subject to edit/substitute, or click + on the cohort card to add a new time column.
                    </td>
                  </tr>
                </tbody>
              </table></div></div>)}
      </div>

      {/* SINGLE UNIFIED DRAWER (Drives both Creation and Table Editing) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setDrawerOpen(false)}>
          <div
            className="w-full max-w-md bg-white text-zinc-900 h-full shadow-2xl border-l border-zinc-200 flex flex-col justify-between overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <form onSubmit={handleSaveForm} className="flex flex-col h-full justify-between">
              <div className="p-6 space-y-4">
                                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                      {selectedYear} · {activeLevel ? displayLevelTitle(activeLevel) : ""} {editingCol ? "· Column Time" : editingSlot ? "· Edit Period" : ""}
                    </div>
                    <h3 className="text-lg font-bold">
                      {editingCol ? `Edit Time (${editingCol.top} - ${editingCol.bottom})` : editingSlot ? `Edit ${form.subject || "Timetable Period"}` : "Add Timetable Period"}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    className="w-7 h-7 rounded border border-zinc-300 text-xs hover:bg-zinc-100"
                  >
                    &times;
                  </button>
                </div>

                {editingCol ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">Start *</label>
                      <input
                        type="time"
                        required
                        value={form.startTime}
                        onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                        className="w-full border border-zinc-300 rounded-md px-2.5 py-2 text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">End *</label>
                      <input
                        type="time"
                        required
                        value={form.endTime}
                        onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                        className="w-full border border-zinc-300 rounded-md px-2.5 py-2 text-sm bg-white"
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        {isExamLevel(activeLevel)
                          ? "O-Level / A-Level Cohort Stream (e.g. IG K1, IAL K2) *"
                          : "Cohort (e.g. YEAR A1, A2) *"}
                      </label>
                      
                      <input
                        required
                        list="drawer-cohort-options"
                        disabled={Boolean(editingSlot)}
                        placeholder="Select or type cohort"
                        value={form.cohortTitle}
                        onChange={(e) => setForm({ ...form, cohortTitle: e.target.value })}
                        className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm disabled:bg-zinc-100"
                      />
                      <datalist id="drawer-cohort-options">
                        {levelCohorts.map((c) => (
                          <option key={c.id} value={c.title} />
                        ))}
                      </datalist>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">Subject (from Directory) *</label>
                      <input
                        required
                        list="drawer-subject-options"
                        placeholder="Select or type subject from Directory"
                        value={form.subject}
                        onChange={(e) => setForm({ ...form, subject: e.target.value })}
                        className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm"
                      />
                      <datalist id="drawer-subject-options">
                        {courses
                          .filter((c) => !c.levelId || !selectedLevelId || c.levelId === selectedLevelId)
                          .map((c) => (
                            <option key={c.id} value={c.title} />
                          ))}
                      </datalist>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">Assign Teacher *</label>
                      <input
                        required
                        list="drawer-teacher-options"
                        placeholder="Select or type teacher name"
                        value={form.teacherName}
                        onChange={(e) => setForm({ ...form, teacherName: e.target.value })}
                        className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm"
                      />
                      <datalist id="drawer-teacher-options">
                        {teachers.map((t) => (
                          <option key={t.id} value={tName(t)} />
                        ))}
                      </datalist>
                    </div>

                                        {lockedSlotTime ? (
                      <div className="px-3 py-2 rounded-md bg-zinc-100 border border-zinc-200 text-xs font-medium text-zinc-700">
                        Selected Slot: {DAYS.find((d) => d.num === form.dayOfWeek)?.label} · {format12h(form.startTime)} - {format12h(form.endTime)}
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-xs font-medium text-zinc-700 mb-1">Day</label>
                          <select
                            value={form.dayOfWeek}
                            onChange={(e) => setForm({ ...form, dayOfWeek: Number(e.target.value) })}
                            className="w-full border border-zinc-300 rounded-md px-2.5 py-2 text-sm bg-white"
                          >
                            {DAYS.map((d) => (
                              <option key={d.num} value={d.num}>{d.label}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-zinc-700 mb-1">Start *</label>
                          <input
                            type="time"
                            required
                            value={form.startTime}
                            onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                            className="w-full border border-zinc-300 rounded-md px-2 py-2 text-sm bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-zinc-700 mb-1">End *</label>
                          <input
                            type="time"
                            required
                            value={form.endTime}
                            onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                            className="w-full border border-zinc-300 rounded-md px-2 py-2 text-sm bg-white"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">Room</label>
                      <input
                        placeholder="209"
                        value={form.room}
                        onChange={(e) => setForm({ ...form, room: e.target.value })}
                        className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-medium text-zinc-700">
                          {isExamLevel(activeLevel) ? "Subject Students" : "Enroll Students"} ({form.studentIds.length}/{visibleStudents.length})
                        </label>
                        <div className="flex gap-2 text-[11px] font-mono">
                          <button
                            type="button"
                            onClick={() => setForm((p) => ({ ...p, studentIds: visibleStudents.map((st) => Number(st.id)) }))}
                            className="underline text-zinc-700 hover:text-black"
                          >
                            Select All
                          </button>
                          <button
                            type="button"
                            onClick={() => setForm((p) => ({ ...p, studentIds: [] }))}
                            className="underline text-zinc-500 hover:text-black"
                          >
                            Clear
                          </button>
                        </div>
                      </div>
                      {availableMajors.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-1.5">
                          <button
                            type="button"
                            onClick={() => setMajorFilter("ALL")}
                            className={`px-2 py-0.5 rounded text-[10px] font-mono border ${majorFilter === "ALL" ? "bg-zinc-900 text-white border-zinc-900" : "bg-white text-zinc-700 border-zinc-300"}`}
                          >
                            All ({visibleStudents.length})
                          </button>
                          {availableMajors.map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setMajorFilter(m)}
                              className={`px-2 py-0.5 rounded text-[10px] font-mono border ${majorFilter === m ? "bg-zinc-900 text-white border-zinc-900" : "bg-white text-zinc-700 border-zinc-300"}`}
                            >
                              {m} ({visibleStudents.filter((st) => st.major?.title === m).length})
                            </button>
                          ))}
                        </div>
                      )}
                      <input
                        type="text"
                        value={studentSearch}
                        onChange={(e) => setStudentSearch(e.target.value)}
                        placeholder="Filter by name, code, or major..."
                        className="w-full border border-zinc-300 rounded-md px-2.5 py-1.5 text-xs mb-1.5 bg-white"
                      />
                      <div className="max-h-36 overflow-y-auto border border-zinc-200 rounded-md p-2 space-y-1 bg-zinc-50">
                        {visibleStudents
                          .filter((st) => {
                            if (majorFilter !== "ALL" && (st.major?.title || "") !== majorFilter) return false;
                            const q = studentSearch.trim().toLowerCase();
                            return !q || st.name.toLowerCase().includes(q) || st.uniqueCode.toLowerCase().includes(q) || (st.major?.title || "").toLowerCase().includes(q);
                          })
                          .map((st) => {
                            const on = form.studentIds.includes(Number(st.id));
                            return (
                              <label key={st.id} className="flex items-center justify-between gap-2 text-xs cursor-pointer py-0.5">
                                <span className="flex items-center gap-2">
                                  <input
                                    type="checkbox"
                                    checked={on}
                                    onChange={() =>
                                      setForm((p) => ({
                                        ...p,
                                        studentIds: on
                                          ? p.studentIds.filter((x) => x !== Number(st.id))
                                          : [...p.studentIds, Number(st.id)],
                                      }))
                                    }
                                  />
                                  <span>{st.name} ({st.uniqueCode})</span>
                                </span>
                                {st.major?.title && (
                                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-zinc-200 text-zinc-700">
                                    {st.major.title}
                                  </span>
                                )}
                              </label>
                            );
                          })}
                      </div>
                    </div>
                  </>
                )}

                {/* SUBSTITUTE CONTROLS (Shown inside the same form when editing an existing period) */}
                {editingSlot && (
                  <div className="pt-3 border-t border-zinc-200 space-y-2">
                    <div className="text-xs font-mono uppercase text-zinc-500">
                      Substitute Teacher ({slotSessions.length} dated sessions)
                    </div>
                    <select
                      value={subTeacherId}
                      onChange={(e) => setSubTeacherId(e.target.value)}
                      className="w-full border border-zinc-300 rounded-md px-3 py-1.5 text-xs bg-white"
                    >
                      <option value="">-- Pick Substitute Teacher --</option>
                      {teachers
                        .filter((t) => t.id !== editingSlot.teacher?.id)
                        .map((t) => (
                          <option key={t.id} value={t.id}>{tName(t)}</option>
                        ))}
                    </select>

                    <div className="flex gap-1.5">
                      <select
                        value={subScope}
                        onChange={(e) => setSubScope(e.target.value as "NEXT_7" | "ALL_UPCOMING" | "SINGLE")}
                        className="flex-1 border border-zinc-300 rounded-md px-2.5 py-1.5 text-xs bg-white"
                      >
                        <option value="NEXT_7">Next 7 days</option>
                        <option value="ALL_UPCOMING">All upcoming</option>
                        <option value="SINGLE">Specific date</option>
                      </select>

                      <button
                        type="button"
                        disabled={busySub || !subTeacherId || targetSessions.length === 0}
                        onClick={() => void handleApplySubstitute(false)}
                        className="px-3 py-1.5 rounded-md bg-amber-600 text-white text-xs font-semibold disabled:opacity-40"
                      >
                        Apply ({targetSessions.length})
                      </button>
                      <button
                        type="button"
                        disabled={busySub || targetSessions.length === 0}
                        onClick={() => void handleApplySubstitute(true)}
                        className="px-2.5 py-1.5 rounded-md border border-zinc-300 bg-white text-xs disabled:opacity-40"
                      >
                        Revert
                      </button>
                    </div>

                    {subScope === "SINGLE" && (
                      <select
                        value={singleSessionId}
                        onChange={(e) => setSingleSessionId(e.target.value)}
                        className="w-full border border-zinc-300 rounded-md px-2.5 py-1.5 text-xs bg-white"
                      >
                        <option value="">-- Pick Date --</option>
                        {slotSessions.map((s) => (
                          <option key={s.id} value={s.id}>{s.date} ({s.status})</option>
                        ))}
                      </select>
                    )}

                    {slotSessions.length > 0 && (
                      <div className="max-h-28 overflow-y-auto space-y-1 pt-1">
                        {slotSessions.map((sess) => (
                          <div key={sess.id} className="flex items-center justify-between text-[11px] bg-zinc-50 px-2 py-1 rounded border border-zinc-200">
                            <span className={sess.status === "CANCELLED" ? "line-through text-zinc-400" : ""}>
                              {sess.date}{" "}
                              {sess.actualTeacher && (
                                <span className="ml-1 px-1 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px]">
                                  Sub: {tName(sess.actualTeacher)}
                                </span>
                              )}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleToggleSessionCancel(sess)}
                              className="underline text-zinc-600"
                            >
                              {sess.status === "CANCELLED" ? "Restore" : "Cancel"}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-zinc-200 flex items-center justify-between gap-2 bg-zinc-50">
                {editingSlot ? (
                  <button
                    type="button"
                    onClick={() => void handleDeleteSlot(editingSlot.id)}
                    className="px-3 py-2 rounded-md border border-red-300 text-red-600 text-xs font-medium hover:bg-red-50"
                  >
                    Delete
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    className="px-4 py-2 rounded-md border border-zinc-300 bg-white text-xs font-medium hover:bg-zinc-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-md bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-50"
                  >
                    {saving ? "SAVING..." : editingCol || editingSlot ? "UPDATE TIME" : "SAVE PERIOD"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}