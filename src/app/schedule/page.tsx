"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import { AdminShell } from "@/components/AdminShell";
import { ImportDrawer } from "@/components/ImportDrawer";
import { schoolDate } from "@/lib/date-utils";
import { useAuth } from "@/components/AuthProvider";
import { CoverCard, type CoverPresetId } from "@/components/CoverCard";
import {
  useScheduleStore,
  type LevelOpt,
  type ClassOpt,
  type TeacherOpt,
  type ScheduleItem,
  type PeriodCol,
} from "@/components/ScheduleStoreProvider";

type VersionedScheduleItem = ScheduleItem & {
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  status?: string;
  replacesId?: string | null;
  actionType?: string;
  confirmedBy?: string | null;
  confirmedAt?: string | null;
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

const DAYS = [
  { num: 1, label: "Monday" },
  { num: 2, label: "Tuesday" },
  { num: 3, label: "Wednesday" },
  { num: 4, label: "Thursday" },
  { num: 5, label: "Friday" },
  { num: 6, label: "Saturday" },
  { num: 7, label: "Sunday" },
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
  const {
    schedules,
    meta,
    periodCols,
    setPeriodCols,
    effectiveFrom,
    setEffectiveFrom,
    syncError,
    ensureLoaded,
    queueCreate,
    queueUpdate,
    queueDelete,
  } = useScheduleStore();

  const classes = meta.classes;
  const teachers = meta.teachers;
  const students = meta.students;
  const courses = meta.courses;
  const levels = useMemo(() => {
    const usedLevelIds = new Set<string>();
    meta.classes.forEach((c) => c.levelId && usedLevelIds.add(c.levelId));
    meta.students.forEach((s) => s.levelId && usedLevelIds.add(s.levelId));
    return meta.levels.filter(
      (l) => usedLevelIds.size === 0 || usedLevelIds.has(l.id) || ["LVL-K", "LVL-L"].includes(l.levelCode)
    );
  }, [meta.classes, meta.students, meta.levels]);

  const { user } = useAuth();
  const isAdmin = (user?.role || "").toUpperCase() === "ADMIN";
  const [scheduleView, setScheduleView] = useState<"current" | "coming" | "history">("current");
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [pendingSchedules, setPendingSchedules] = useState<VersionedScheduleItem[]>([]);
  const [archivedSchedules, setArchivedSchedules] = useState<VersionedScheduleItem[]>([]);
  const [versionBusyId, setVersionBusyId] = useState<string | null>(null);
  const [footerMenu, setFooterMenu] = useState<"delete" | "save" | null>(null);

  const [majorFilter, setMajorFilter] = useState<string>("ALL");

  const [selectedYearId, setSelectedYearId] = useState<string>("");
  const [yearPickerOpen, setYearPickerOpen] = useState<boolean>(true);
  const [selectedCohortId, setSelectedCohortId] = useState<string>("");
  const [filterTeacher, setFilterTeacher] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);

  // Single unified drawer state (handles Create New, Click Empty Cell, and Edit Existing Cell)
  const [drawerOpen, setDrawerOpen] = useState(false); const [studentSearch, setStudentSearch] = useState("");
  const [editingSlot, setEditingSlot] = useState<ScheduleItem | null>(null);
  const [lockedSlotTime, setLockedSlotTime] = useState(false);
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
    const timer = setTimeout(() => {
      const now = new Date();
      const today = schoolDate(now);
      const [y, m] = today.split("-").map(Number);
      const endMonth = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
      setTodayStr(today);
      setFromDate(today);
      setToDate(endMonth);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Substitute state (shown inside the same drawer when editing an existing slot)
  const [slotSessions, setSlotSessions] = useState<SessionItem[]>([]);
  const [subTeacherId, setSubTeacherId] = useState("");
  const [subScope, setSubScope] = useState<"NEXT_7" | "ALL_UPCOMING" | "SINGLE">("NEXT_7");
  const [singleSessionId, setSingleSessionId] = useState("");
  const [busySub, setBusySub] = useState(false);

  const loadVersionedSchedules = useCallback(async () => {
    try {
      const [pRes, aRes] = await Promise.all([
        fetch("/api/schedules?status=PENDING", { cache: "no-store" }),
        fetch("/api/schedules?status=ARCHIVED", { cache: "no-store" }),
      ]);
      const pData = pRes.ok ? await pRes.json().catch(() => ({})) : {};
      const aData = aRes.ok ? await aRes.json().catch(() => ({})) : {};
      setPendingSchedules(Array.isArray(pData?.schedules) ? pData.schedules : []);
      setArchivedSchedules(Array.isArray(aData?.schedules) ? aData.schedules : []);
    } catch {
      // Ignore transient network errors
    }
  }, []);

  useEffect(() => {
    void ensureLoaded();
    const timer = setTimeout(() => {
      void loadVersionedSchedules();
    }, 0);
    return () => clearTimeout(timer);
  }, [ensureLoaded, loadVersionedSchedules]);

  const academicYears = useMemo(
    () => meta.academicYears ?? [],
    [meta.academicYears]
  );

  const selectedYearObj = useMemo(
    () => academicYears.find((y) => y.id === selectedYearId) ?? null,
    [academicYears, selectedYearId]
  );
  const selectedYear = selectedYearObj?.label ?? "";

  const levelCohorts = useMemo(() => {
    if (!selectedYearId) return [];
    const raw = classes.filter(
      (c) => (c.academicYearId ?? c.academicYear?.id) === selectedYearId
    );
    const seen = new Map<string, ClassOpt>();
    for (const c of raw) {
      const base = baseCohortTitle(c.title);
      if (!seen.has(base)) seen.set(base, { ...c, title: base });
    }
    return Array.from(seen.values());
  }, [classes, selectedYearId]);

  const batchSeriesLabel = selectedYearObj?.batchSeries ?? "";

  useEffect(() => {
    const timer = setTimeout(() => {
      if (levelCohorts.length > 0) {
        if (!levelCohorts.some((c) => c.id === selectedCohortId)) {
          setSelectedCohortId(levelCohorts[0].id);
        }
      } else {
        setSelectedCohortId("");
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [levelCohorts, selectedCohortId]);

  const activeCohort = useMemo(
    () => classes.find((c) => c.id === selectedCohortId) || null,
    [classes, selectedCohortId]
  );
  const selectedLevelId = activeCohort?.levelId ?? "";
  const activeLevel = useMemo(
    () => levels.find((l) => l.id === selectedLevelId) || activeCohort?.level || null,
    [levels, selectedLevelId, activeCohort]
  );

  const cohortSchedules = useMemo(() => {
    return schedules.filter((s) => {
      if (activeCohort && baseCohortTitle(s.classGroup?.title) !== activeCohort.title) return false;
      if (!activeCohort && selectedLevelId && s.classGroup?.levelId !== selectedLevelId) return false;
      if (filterTeacher && s.teacher?.id !== filterTeacher) return false;
      return true;
    });
  }, [schedules, activeCohort, selectedLevelId, filterTeacher]);

  const filteredPending = useMemo(() => {
    return pendingSchedules.filter((s) => {
      if (activeCohort && baseCohortTitle(s.classGroup?.title) !== activeCohort.title) return false;
      if (!activeCohort && selectedLevelId && s.classGroup?.levelId !== selectedLevelId) return false;
      return true;
    });
  }, [pendingSchedules, activeCohort, selectedLevelId]);

  const filteredArchived = useMemo(() => {
    return archivedSchedules.filter((s) => {
      if (activeCohort && baseCohortTitle(s.classGroup?.title) !== activeCohort.title) return false;
      if (!activeCohort && selectedLevelId && s.classGroup?.levelId !== selectedLevelId) return false;
      return true;
    });
  }, [archivedSchedules, activeCohort, selectedLevelId]);

  const comingPreviewSchedules = useMemo(() => {
    const replacedIds = new Set(filteredPending.map((p) => p.replacesId).filter(Boolean) as string[]);
    const base = cohortSchedules.filter((s) => !replacedIds.has(s.id));
    const additions = filteredPending.filter((p) => p.actionType !== "DELETE");
    return [...base, ...additions];
  }, [cohortSchedules, filteredPending]);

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

  // Single unified submit handler for both Create and Edit (stored in Global Store until Save / screen change)
  async function handleSaveForm(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const cohortTitle = form.cohortTitle.trim() || activeCohort?.title || "General Class";
      const subjectName = form.subject.trim() || cohortTitle;

      if (form.startTime >= form.endTime) {
        setError("End time must be after start time.");
        return;
      }

      if (editingCol) {
        setPeriodCols((prev) =>
          prev.map((c) =>
            c.start === editingCol.start && c.end === editingCol.end
              ? { ...c, start: form.startTime, end: form.endTime, top: format12h(form.startTime), bottom: format12h(form.endTime) }
              : c
          )
        );
        const affected = cohortSchedules.filter((s) => s.startTime === editingCol.start);
        affected.forEach((s) => {
          queueUpdate({
            id: s.id,
            startTime: form.startTime,
            endTime: form.endTime,
          });
        });
        setToast(`Queued column time update to ${format12h(form.startTime)} - ${format12h(form.endTime)}.`);
        setEditingCol(null);
      } else if (!editingSlot) {
        queueCreate({
          className: isExamLevel(activeLevel) ? `${baseCohortTitle(cohortTitle)} — ${subjectName}` : cohortTitle,
          cohortDisplayTitle: cohortTitle,
          subject: subjectName,
          teacherName: form.teacherName.trim(),
          dayOfWeek: Number(form.dayOfWeek),
          startTime: form.startTime,
          endTime: form.endTime,
          room: form.room.trim() || "209",
          levelId: selectedLevelId || undefined,
          studentIds: form.studentIds,
        });
        setToast(`Queued ${subjectName} (${format12h(form.startTime)} - ${format12h(form.endTime)}) in store.`);
      } else {
        const matchedTeacher = teachers.find(
          (t) => tName(t).toLowerCase() === form.teacherName.trim().toLowerCase()
        );
        queueUpdate({
          id: editingSlot.id,
          subject: subjectName,
          teacherId: matchedTeacher ? matchedTeacher.id : undefined,
          teacherName: form.teacherName.trim(),
          dayOfWeek: Number(form.dayOfWeek),
          startTime: form.startTime,
          endTime: form.endTime,
          room: form.room.trim() || "209",
          studentIds: form.studentIds,
        });
        setToast(`Queued update for ${subjectName} in store.`);
      }

      setDrawerOpen(false);
      setEditingSlot(null);
      setEditingCol(null);
    } finally {
      setSaving(false);
    }
  }

  async function handleStagePending() {
    setError("");
    setSaving(true);
    try {
      const cohortTitle = form.cohortTitle.trim() || activeCohort?.title || "General Class";
      const subjectName = form.subject.trim() || cohortTitle;
      if (form.startTime >= form.endTime) {
        setError("End time must be after start time.");
        return;
      }

      if (!editingSlot) {
        const res = await fetch("/api/schedules/stage", {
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
            effectiveFrom: effectiveFrom || todayStr,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(data.message || "Failed to stage coming schedule.");
          return;
        }
        setToast(`Staged ${subjectName} to Coming Schedule (Effective ${effectiveFrom || todayStr}).`);
      } else {
        const matchedTeacher = teachers.find(
          (t) => tName(t).toLowerCase() === form.teacherName.trim().toLowerCase()
        );
        const res = await fetch(`/api/schedules/${encodeURIComponent(editingSlot.id)}/stage-update`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            subject: subjectName,
            teacherId: matchedTeacher ? matchedTeacher.id : undefined,
            teacherName: form.teacherName.trim(),
            dayOfWeek: Number(form.dayOfWeek),
            startTime: form.startTime,
            endTime: form.endTime,
            room: form.room.trim() || "209",
            effectiveFrom: effectiveFrom || todayStr,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(data.message || "Failed to stage update.");
          return;
        }
        setToast(`Staged change for ${subjectName} to Coming Schedule.`);
      }

      await loadVersionedSchedules();
      setScheduleView("coming");
      setDrawerOpen(false);
      setEditingSlot(null);
      setEditingCol(null);
    } finally {
      setSaving(false);
    }
  }

  async function handleStageDelete(id: string) {
    setError("");
    setSaving(true);
    try {
      const res = await fetch(`/api/schedules/${encodeURIComponent(id)}/stage-delete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ effectiveFrom: effectiveFrom || todayStr }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || "Failed to stage delete.");
        return;
      }
      await loadVersionedSchedules();
      setScheduleView("coming");
      setDrawerOpen(false);
      setEditingSlot(null);
      setToast("Staged removal in Coming Schedule (waiting for Confirm).");
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmPending(id: string) {
    setVersionBusyId(id);
    setError("");
    try {
      const res = await fetch(`/api/schedules/${encodeURIComponent(id)}/confirm`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || "Failed to confirm schedule.");
        return;
      }
      await Promise.all([ensureLoaded(true), loadVersionedSchedules()]);
      setToast("Confirmed! Coming schedule is now active and old version moved to History.");
    } finally {
      setVersionBusyId(null);
    }
  }

  async function handleDiscardPending(id: string) {
    setVersionBusyId(id);
    setError("");
    try {
      const res = await fetch(`/api/schedules/${encodeURIComponent(id)}/pending`, { method: "DELETE" });
      if (!res.ok) {
        setError("Failed to discard pending schedule.");
        return;
      }
      await loadVersionedSchedules();
      setToast("Discarded pending schedule change.");
    } finally {
      setVersionBusyId(null);
    }
  }

  async function handleRestoreArchived(id: string) {
    setVersionBusyId(id);
    setError("");
    try {
      const res = await fetch(`/api/schedules/${encodeURIComponent(id)}/restore`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.message || "Failed to restore archived schedule.");
        return;
      }
      await Promise.all([ensureLoaded(true), loadVersionedSchedules()]);
      setScheduleView("current");
      setToast("Restored archived schedule back to Current Schedule.");
    } finally {
      setVersionBusyId(null);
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

  function handleDeleteColumn(col: PeriodCol) {
    const affected = cohortSchedules.filter((s) => s.startTime === col.start);
    if (affected.length > 0) {
      setError(
        `Cannot delete ${col.top} - ${col.bottom}: ${affected.length} period(s) use this time. Edit or delete those periods first.`
      );
      return;
    }
    setPeriodCols((prev) => prev.filter((c) => !(c.start === col.start && c.end === col.end)));
    if (editingCol && editingCol.start === col.start && editingCol.end === col.end) {
      setDrawerOpen(false);
      setEditingCol(null);
    }
    setToast(`Removed empty column ${col.top} - ${col.bottom}.`);
  }

  async function handleDeleteSlot(id: string) {
    queueDelete(id);
    if (editingSlot?.id === id) {
      setDrawerOpen(false);
      setEditingSlot(null);
      setEditingCol(null);
    }
    setToast("Queued period removal in store (past attendance will be preserved).");
  }

  const cardBg = "bg-white border-zinc-200 text-zinc-900";


  return (
    <AdminShell title="Schedules">
      <div className={"space-y-4 text-zinc-900"}>

        {(error || syncError || toast) && (
          <div
            className={`p-3 rounded-none border text-xs flex justify-between items-center ${
              error || syncError ? "bg-red-50 border-red-200 text-red-700" : "bg-emerald-50 border-emerald-200 text-emerald-800"
            }`}
          >
            <span>{error || syncError || toast}</span>
            <button type="button" onClick={() => { setError(""); setToast(""); }} className="font-bold px-2">
              &times;
            </button>
          </div>
        )}

        <div className="space-y-3">
                    <div className="space-y-2.5">
            {/* Row 1: Academic Year + Level */}
            <div className="flex flex-wrap items-center gap-2">
              {selectedYear && !yearPickerOpen && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedYearId("");
                    setYearPickerOpen(true);
                  }}
                  aria-label="Back"
                  title="Back"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-none border border-zinc-300 bg-white text-sm font-semibold text-zinc-900 hover:border-black hover:bg-zinc-100 transition"
                >
                  &larr;
                </button>
              )}

              {selectedYear && !yearPickerOpen && (
                <>
                  <span className="text-zinc-400 text-xs">&rsaquo;</span>
                  {batchSeriesLabel && (
                    <span className="rounded-none bg-zinc-100 px-2.5 py-1.5 text-xs font-semibold text-zinc-700">
                      {batchSeriesLabel}
                    </span>
                  )}
                  {levelCohorts.length > 0 && (
                    <>
                      <select
                        aria-label="Select Class"
                        value={selectedCohortId}
                        onChange={(e) => setSelectedCohortId(e.target.value)}
                        className="border border-zinc-300 rounded-none px-3 py-2 text-xs font-semibold bg-white text-zinc-900"
                      >
                        {levelCohorts.map((coh) => (
                          <option key={coh.id} value={coh.id}>
                            {coh.title}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => openCreateForm({ cohort: activeCohort, lockTime: false })}
                        className="inline-flex items-center gap-1.5 rounded-none bg-zinc-900 px-3 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition"
                      >
                        <span>+ Add Slot</span>
                      </button>
                    </>
                  )}
                </>
              )}
            </div>

            {selectedYear && !yearPickerOpen && levelCohorts.length === 0 && (
              <div className="rounded-none border border-zinc-200 bg-white px-4 py-6 text-center text-xs text-zinc-500">
                No classes assigned to <strong>{selectedYear}</strong> yet. Assign classes in Academic Calendar first.
              </div>
            )}
          </div>

          {/* Year Selection Cards (from Academic Calendar) */}
          {yearPickerOpen && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 max-w-3xl mx-auto pt-2">
              {academicYears.length === 0 ? (
                <div className="col-span-full rounded-none border border-zinc-200 bg-white p-8 text-center text-xs text-zinc-500">
                  No Academic Calendar years found. Create one in Academic Calendar first.
                </div>
              ) : (
                academicYears.map((yr, idx) => {
                  const cohortCount = classes.filter(
                    (c) => (c.academicYearId ?? c.academicYear?.id) === yr.id
                  ).length;
                  const presets: CoverPresetId[] = [
                    "sky-plaid",
                    "slate-circles",
                    "cobalt-pixels",
                    "amber-hex",
                    "ochre-triangles",
                    "cool-facets",
                  ];
                  return (
                    <CoverCard
                      key={yr.id}
                      cardKey={`admin:schedule:year:${yr.id}`}
                      title={yr.label}
                      subtitle={`${yr.startDate.slice(0, 10)} → ${yr.endDate.slice(0, 10)}`}
                      footerText={`${yr.batchSeries ? `${yr.batchSeries} · ` : ""}${cohortCount} ${cohortCount === 1 ? "Class" : "Classes"}`}
                      defaultPreset={presets[idx % presets.length]}
                      onClick={() => {
                        setSelectedYearId(yr.id);
                        setYearPickerOpen(false);
                      }}
                    />
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* STEP 2: Toolbar & Timetable (shown once a Year is selected and has cohorts) */}
        {selectedYear && levelCohorts.length > 0 && (
          <div className="space-y-3.5">
            <div className={`border rounded-none p-2.5 flex flex-wrap items-center justify-between gap-2 ${cardBg}`}>
              <select
                value={filterTeacher}
                onChange={(e) => setFilterTeacher(e.target.value)}
                className="border border-zinc-300 rounded-none px-2.5 py-1.5 text-xs bg-white text-zinc-900"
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
              <div className={`border rounded-none p-3 flex flex-wrap items-center justify-between gap-2 ${cardBg}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-mono uppercase text-zinc-500">
                    Subject Rosters:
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
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-none border border-zinc-300 bg-zinc-50 hover:border-zinc-900 text-xs font-semibold text-zinc-900 transition"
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

            {/* SCHEDULE VERSIONING TABS */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-none border border-zinc-200 bg-white px-3 py-2 shadow-sm">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setScheduleView("current")}
                  className={`rounded-none px-3 py-1.5 text-xs font-semibold transition ${
                    scheduleView === "current"
                      ? "bg-zinc-900 text-white"
                      : "text-zinc-600 hover:bg-zinc-100"
                  }`}
                >
                  Current Schedule
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleView("coming")}
                  className={`rounded-none px-3 py-1.5 text-xs font-semibold transition ${
                    scheduleView === "coming"
                      ? "bg-amber-600 text-white"
                      : "text-zinc-600 hover:bg-zinc-100"
                  }`}
                >
                  Coming Schedule ({filteredPending.length})
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleView("history")}
                  className={`rounded-none px-3 py-1.5 text-xs font-semibold transition ${
                    scheduleView === "history"
                      ? "bg-zinc-900 text-white"
                      : "text-zinc-600 hover:bg-zinc-100"
                  }`}
                >
                  History &amp; Restore ({filteredArchived.length})
                </button>
              </div>
              <div className="text-[11px] text-zinc-500">
                {scheduleView === "current" && "Live timetable in use right now"}
                {scheduleView === "coming" && "Pending edits do not affect Current Schedule until confirmed"}
                {scheduleView === "history" && (isAdmin ? "Archived versions (Admin can restore)" : "Archived schedule history")}
              </div>
            </div>

            {scheduleView === "current" && (
              <>
            {/* 7-DAY DYNAMIC TIMETABLE GRID */}
            <div className="rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] text-zinc-900 shadow-sm overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-50/70 px-4 py-3">
                <div>
                  <div className="text-xs font-bold tracking-wide text-zinc-900 uppercase">
                    7-Day Timetable &middot; {activeCohort ? activeCohort.title : "All"} ({activeLevel ? displayLevelTitle(activeLevel) : "Level"}) &mdash; {selectedYear}
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">
                    Click any slot card to edit or reassign &middot; Room: {cohortRoom}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openCreateForm({ cohort: activeCohort, lockTime: false })}
                  className="inline-flex items-center gap-1 rounded-none border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-800 hover:border-zinc-900 transition"
                >
                  + Add Slot
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200">
                {DAYS.map((day) => {
                  const daySlots = cohortSchedules
                    .filter((s) => Number(s.dayOfWeek) === day.num)
                    .sort((a, b) => a.startTime.localeCompare(b.startTime));
                  const isWeekend = day.num === 6 || day.num === 7;
                  const shortDay = day.label.slice(0, 3).toUpperCase();

                  return (
                    <div key={day.num} className="flex flex-col min-h-[260px] bg-white">
                      <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50/50 px-3 py-2">
                        <span className="text-[11px] font-bold tracking-wider text-zinc-800">
                          {shortDay}
                          {isWeekend && (
                            <span className="ml-1 rounded bg-zinc-200 px-1 py-0.5 text-[9px] font-semibold text-zinc-600">
                              WKND
                            </span>
                          )}
                        </span>
                        <span className="text-[10px] font-mono text-zinc-500">
                          {daySlots.length} {daySlots.length === 1 ? "SLOT" : "SLOTS"}
                        </span>
                      </div>

                      <div className="flex-1 p-2 space-y-2">
                        {daySlots.length === 0 ? (
                          <div className="flex h-24 items-center justify-center text-center text-[11px] text-zinc-400">
                            No slots scheduled
                          </div>
                        ) : (
                          daySlots.map((slot) => {
                            const label = slot.subject || "Untitled Subject";
                            const colorCls = subjectColor(label);
                            const count = slot.classGroup?.enrollments?.length;
                            return (
                              <button
                                key={slot.id}
                                type="button"
                                onClick={() => void openEditForm(slot)}
                                className={`w-full text-left rounded-none border border-black/10 p-2 shadow-2xs cursor-pointer transition hover:opacity-90 ${colorCls}`}
                              >
                                <div className="text-[13px] font-bold leading-snug">
                                  {label}
                                </div>
                                <div className="mt-1 text-[10px] font-mono font-semibold tracking-tight whitespace-nowrap">
                                  {format12h(slot.startTime)} &ndash; {format12h(slot.endTime)}
                                </div>
                                <div className="mt-1.5 flex items-center justify-between gap-1 text-[11px] opacity-85">
                                  <span className="truncate">{tName(slot.teacher)}</span>
                                  {typeof count === "number" && (
                                    <span className="shrink-0 font-mono text-[10px]">({count})</span>
                                  )}
                                </div>
                                {slot.room && (
                                  <div className="mt-1 truncate text-[10px] font-mono opacity-75">
                                    Rm: {slot.room}
                                  </div>
                                )}
                              </button>
                            );
                          })
                        )}
                      </div>

                      <div className="p-2 pt-0">
                        <button
                          type="button"
                          onClick={() =>
                            openCreateForm({
                              cohort: activeCohort,
                              dayNum: day.num,
                              lockTime: false,
                            })
                          }
                          className="w-full rounded-none border border-dashed border-zinc-300 py-1.5 text-[11px] font-medium text-zinc-500 hover:border-zinc-900 hover:text-zinc-900 transition"
                        >
                          + Add
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
              </>
            )}

            {scheduleView === "coming" && (
              <div className="space-y-4">
                <div className="rounded-none border border-amber-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] shadow-sm overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50/70 px-4 py-3">
                    <div>
                      <div className="text-xs font-bold tracking-wide text-amber-900 uppercase">
                        Coming Schedule Queue &middot; {filteredPending.length} Pending
                      </div>
                      <div className="text-[11px] text-amber-700 mt-0.5">
                        Review pending changes below. Confirming moves the replaced slot to History &amp; activates the new version.
                      </div>
                    </div>
                  </div>
                  {filteredPending.length === 0 ? (
                    <div className="px-4 py-8 text-center text-xs text-zinc-400">
                      No pending schedule changes for this class. Use &ldquo;Save as Coming (Pending)&rdquo; or &ldquo;Stage Delete&rdquo; in the edit drawer.
                    </div>
                  ) : (
                    <div className="divide-y divide-zinc-100">
                      {filteredPending.map((item) => {
                        const subj = (item.subject || baseCohortTitle(item.classGroup?.title) || "General").trim();
                        const dayLabel = DAYS.find((d) => d.num === item.dayOfWeek)?.label || `Day ${item.dayOfWeek}`;
                        const actionBadge =
                          item.actionType === "DELETE"
                            ? { label: "REMOVE", cls: "bg-red-100 text-red-700 border-red-200" }
                            : item.actionType === "UPDATE"
                              ? { label: "CHANGE", cls: "bg-amber-100 text-amber-800 border-amber-200" }
                              : { label: "NEW", cls: "bg-emerald-100 text-emerald-700 border-emerald-200" };
                        const busy = versionBusyId === item.id;
                        return (
                          <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${actionBadge.cls}`}>
                                {actionBadge.label}
                              </span>
                              <span className="font-semibold text-zinc-900">{subj}</span>
                              <span className="text-zinc-500">
                                {dayLabel} &middot; {format12h(item.startTime)} - {format12h(item.endTime)}
                              </span>
                              <span className="text-zinc-500">&middot; {tName(item.teacher)}</span>
                              <span className="rounded bg-zinc-100 px-2 py-0.5 text-[10px] font-mono text-zinc-700">
                                Effective From: {item.effectiveFrom ? item.effectiveFrom.slice(0, 10) : "Immediate"}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleDiscardPending(item.id)}
                                className="rounded-none border border-zinc-300 px-3 py-1.5 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
                              >
                                Discard
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleConfirmPending(item.id)}
                                className="rounded-none bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                              >
                                {busy ? "Working..." : "Confirm"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* COMING SCHEDULE 7-DAY PREVIEW */}
                <div className="rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] text-zinc-900 shadow-sm overflow-hidden">
                  <div className="border-b border-zinc-200 bg-zinc-50/70 px-4 py-3">
                    <div className="text-xs font-bold tracking-wide text-zinc-900 uppercase">
                      Coming Schedule Preview &middot; {activeCohort ? activeCohort.title : "All"}
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      Preview of how the 7-day timetable will look once pending items are confirmed.
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 divide-y lg:divide-y-0 lg:divide-x divide-zinc-200">
                    {DAYS.map((day) => {
                      const daySlots = comingPreviewSchedules
                        .filter((s) => s.dayOfWeek === day.num)
                        .sort((a, b) => a.startTime.localeCompare(b.startTime));
                      return (
                        <div key={day.num} className="flex flex-col min-h-[220px]">
                          <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-3 py-2">
                            <span className="text-[11px] font-bold tracking-wider uppercase text-zinc-800">{day.label}</span>
                            <span className="text-[10px] font-mono text-zinc-400">{daySlots.length} SLOTS</span>
                          </div>
                          <div className="flex-1 p-2 space-y-2">
                            {daySlots.length === 0 ? (
                              <div className="py-6 text-center text-[11px] text-zinc-400">No slots</div>
                            ) : (
                              daySlots.map((slot) => {
                                const subj = (slot.subject || baseCohortTitle(slot.classGroup?.title) || "General").trim();
                                const isPendingItem = filteredPending.some((p) => p.id === slot.id);
                                return (
                                  <div
                                    key={slot.id}
                                    className={`w-full rounded-none border p-2.5 text-left ${subjectColor(subj)} ${
                                      isPendingItem ? "ring-2 ring-amber-500" : ""
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-1">
                                      <div className="text-xs font-bold leading-snug truncate">{subj}</div>
                                      {isPendingItem && (
                                        <span className="rounded bg-amber-600 px-1 py-0.5 text-[9px] font-bold text-white">
                                          COMING
                                        </span>
                                      )}
                                    </div>
                                    <div className="mt-1 text-[10px] font-mono font-semibold whitespace-nowrap">
                                      {format12h(slot.startTime)} - {format12h(slot.endTime)}
                                    </div>
                                    <div className="mt-1 text-[11px] truncate opacity-85">{tName(slot.teacher)}</div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {scheduleView === "history" && (
              <div className="rounded-none border border-zinc-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] text-zinc-900 shadow-sm overflow-hidden">
                <div className="border-b border-zinc-200 bg-zinc-50/70 px-4 py-3">
                  <div className="text-xs font-bold tracking-wide text-zinc-900 uppercase">
                    Archived Schedule History &middot; {filteredArchived.length} Versions
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">
                    Old versions are preserved here with Effective From / To dates. {isAdmin ? "Admins can restore an archived slot back to Current Schedule." : "Contact an Admin to restore an archived version."}
                  </div>
                </div>
                {filteredArchived.length === 0 ? (
                  <div className="px-4 py-10 text-center text-xs text-zinc-400">
                    No archived schedule history for this class yet.
                  </div>
                ) : (
                  <div className="divide-y divide-zinc-100">
                    {filteredArchived.map((item) => {
                      const subj = (item.subject || baseCohortTitle(item.classGroup?.title) || "General").trim();
                      const dayLabel = DAYS.find((d) => d.num === item.dayOfWeek)?.label || `Day ${item.dayOfWeek}`;
                      const busy = versionBusyId === item.id;
                      return (
                        <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
                          <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-zinc-900">{subj}</span>
                              <span className="text-zinc-600">
                                {dayLabel} &middot; {format12h(item.startTime)} - {format12h(item.endTime)}
                              </span>
                              <span className="text-zinc-500">&middot; {tName(item.teacher)}</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-500">
                              <span>
                                Effective: {item.effectiveFrom ? item.effectiveFrom.slice(0, 10) : "—"} &rarr;{" "}
                                {item.effectiveTo ? item.effectiveTo.slice(0, 10) : "—"}
                              </span>
                              {item.confirmedBy && <span>Confirmed by: {item.confirmedBy}</span>}
                            </div>
                          </div>
                          {isAdmin && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleRestoreArchived(item.id)}
                              className="rounded-none border border-zinc-900 bg-zinc-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
                            >
                              {busy ? "Restoring..." : "Restore"}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* SINGLE UNIFIED MODAL (Drives both Creation and Table Editing) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]" onClick={() => setDrawerOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-lg max-h-[90vh] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] text-zinc-900 rounded-none shadow-2xl border border-zinc-200 flex flex-col justify-between overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <form onSubmit={handleSaveForm} className="flex flex-col justify-between">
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
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1">Start *</label>
                        <input
                          type="time"
                          required
                          value={form.startTime}
                          onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                          className="w-full border border-zinc-300 rounded-none px-2.5 py-2 text-sm bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1">End *</label>
                        <input
                          type="time"
                          required
                          value={form.endTime}
                          onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                          className="w-full border border-zinc-300 rounded-none px-2.5 py-2 text-sm bg-white"
                        />
                      </div>
                    </div>
                    {(() => {
                      const count = cohortSchedules.filter((s) => s.startTime === editingCol.start).length;
                      return (
                        <p className={`text-xs ${count > 0 ? "text-amber-700" : "text-zinc-500"}`}>
                          {count > 0
                            ? `${count} period(s) currently use this column. Move or delete them before deleting this column.`
                            : "No periods use this column — you can delete it."}
                        </p>
                      );
                    })()}
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        Class *
                      </label>
                      
                      <input
                        required
                        list="drawer-cohort-options"
                        disabled={Boolean(editingSlot)}
                        value={form.cohortTitle}
                        onChange={(e) => setForm({ ...form, cohortTitle: e.target.value })}
                        className="w-full border border-zinc-300 rounded-none px-3 py-2 text-sm disabled:bg-zinc-100"
                      />
                      <datalist id="drawer-cohort-options">
                        {levelCohorts.map((c) => (
                          <option key={c.id} value={c.title} />
                        ))}
                      </datalist>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">Subject *</label>
                      <input
                        required
                        list="drawer-subject-options"
                        value={form.subject}
                        onChange={(e) => setForm({ ...form, subject: e.target.value })}
                        className="w-full border border-zinc-300 rounded-none px-3 py-2 text-sm"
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
                        value={form.teacherName}
                        onChange={(e) => setForm({ ...form, teacherName: e.target.value })}
                        className="w-full border border-zinc-300 rounded-none px-3 py-2 text-sm"
                      />
                      <datalist id="drawer-teacher-options">
                        {teachers.map((t) => (
                          <option key={t.id} value={tName(t)} />
                        ))}
                      </datalist>
                    </div>

                                        {lockedSlotTime ? (
                      <div className="px-3 py-2 rounded-none bg-zinc-100 border border-zinc-200 text-xs font-medium text-zinc-700">
                        Selected Slot: {DAYS.find((d) => d.num === form.dayOfWeek)?.label} · {format12h(form.startTime)} - {format12h(form.endTime)}
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-xs font-medium text-zinc-700 mb-1">Day</label>
                          <select
                            value={form.dayOfWeek}
                            onChange={(e) => setForm({ ...form, dayOfWeek: Number(e.target.value) })}
                            className="w-full border border-zinc-300 rounded-none px-2.5 py-2 text-sm bg-white"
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
                            className="w-full border border-zinc-300 rounded-none px-2 py-2 text-sm bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-zinc-700 mb-1">End *</label>
                          <input
                            type="time"
                            required
                            value={form.endTime}
                            onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                            className="w-full border border-zinc-300 rounded-none px-2 py-2 text-sm bg-white"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">Room</label>
                      <input
                        value={form.room}
                        onChange={(e) => setForm({ ...form, room: e.target.value })}
                        className="w-full border border-zinc-300 rounded-none px-3 py-2 text-sm"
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
                        className="w-full border border-zinc-300 rounded-none px-2.5 py-1.5 text-xs mb-1.5 bg-white"
                      />
                      <div className="max-h-36 overflow-y-auto border border-zinc-200 rounded-none p-2 space-y-1 bg-zinc-50">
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
                      className="w-full border border-zinc-300 rounded-none px-3 py-1.5 text-xs bg-white"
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
                        className="flex-1 border border-zinc-300 rounded-none px-2.5 py-1.5 text-xs bg-white"
                      >
                        <option value="NEXT_7">Next 7 days</option>
                        <option value="ALL_UPCOMING">All upcoming</option>
                        <option value="SINGLE">Specific date</option>
                      </select>

                      <button
                        type="button"
                        disabled={busySub || !subTeacherId || targetSessions.length === 0}
                        onClick={() => void handleApplySubstitute(false)}
                        className="px-3 py-1.5 rounded-none bg-amber-600 text-white text-xs font-semibold disabled:opacity-40"
                      >
                        Apply ({targetSessions.length})
                      </button>
                      <button
                        type="button"
                        disabled={busySub || targetSessions.length === 0}
                        onClick={() => void handleApplySubstitute(true)}
                        className="px-2.5 py-1.5 rounded-none border border-zinc-300 bg-white text-xs disabled:opacity-40"
                      >
                        Revert
                      </button>
                    </div>

                    {subScope === "SINGLE" && (
                      <select
                        value={singleSessionId}
                        onChange={(e) => setSingleSessionId(e.target.value)}
                        className="w-full border border-zinc-300 rounded-none px-2.5 py-1.5 text-xs bg-white"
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

              <div className="shrink-0 px-4 py-3 border-t border-black/[0.08] bg-[var(--hinthar-navy-light)]/80 flex items-center justify-between gap-2">
                {editingCol ? (
                  <button
                    type="button"
                    disabled={cohortSchedules.some((s) => s.startTime === editingCol.start)}
                    onClick={() => handleDeleteColumn(editingCol)}
                    className="h-9 px-3 rounded-none border border-red-200 bg-white text-red-600 text-xs font-semibold hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap transition"
                  >
                    Delete Column
                  </button>
                ) : editingSlot ? (
                  <div className="relative">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setFooterMenu((m) => (m === "delete" ? null : "delete"))}
                      className="inline-flex h-9 items-center gap-1.5 px-3 rounded-none border border-red-200 bg-white text-red-600 text-xs font-semibold hover:bg-red-50 disabled:opacity-50 whitespace-nowrap transition"
                    >
                      <span>Delete</span>
                      <span aria-hidden="true" className="text-[10px]">&#9662;</span>
                    </button>
                    {footerMenu === "delete" && (
                      <div className="absolute bottom-full left-0 mb-2 w-48 rounded-none border border-black/[0.08] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-1 shadow-lg z-20">
                        <button
                          type="button"
                          onClick={() => {
                            setFooterMenu(null);
                            void handleDeleteSlot(editingSlot.id);
                          }}
                          className="w-full text-left px-3 py-2 rounded-none text-xs font-semibold text-red-600 hover:bg-red-50 transition"
                        >
                          Delete now
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => {
                            setFooterMenu(null);
                            void handleStageDelete(editingSlot.id);
                          }}
                          className="w-full text-left px-3 py-2 rounded-none text-xs font-medium text-amber-800 hover:bg-amber-50 disabled:opacity-50 transition"
                        >
                          Stage delete (Coming)
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setFooterMenu(null);
                      setDrawerOpen(false);
                    }}
                    className="h-9 px-3.5 rounded-none border border-black/[0.1] bg-white text-[var(--hinthar-text)] text-xs font-medium hover:bg-black/[0.03] whitespace-nowrap transition"
                  >
                    Cancel
                  </button>

                  {editingCol ? (
                    <button
                      type="submit"
                      disabled={saving}
                      onClick={() => setFooterMenu(null)}
                      className="h-9 px-4 rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] text-white text-xs font-semibold hover:bg-[var(--hinthar-navy-hover)] disabled:opacity-50 whitespace-nowrap transition"
                    >
                      {saving ? "Saving..." : "Update Time"}
                    </button>
                  ) : (
                    <div className="relative inline-flex items-stretch">
                      <button
                        type="submit"
                        disabled={saving}
                        onClick={() => setFooterMenu(null)}
                        className="h-9 px-4 rounded-l-xl bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] text-white text-xs font-semibold hover:bg-[var(--hinthar-navy-hover)] disabled:opacity-50 whitespace-nowrap transition"
                      >
                        {saving ? "Saving..." : "Save"}
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        aria-label="More save options"
                        onClick={() => setFooterMenu((m) => (m === "save" ? null : "save"))}
                        className="h-9 px-2 rounded-r-xl bg-[var(--hinthar-navy)] text-white border-l border-white/25 hover:bg-[var(--hinthar-navy-hover)] disabled:opacity-50 transition"
                      >
                        <span aria-hidden="true" className="text-[10px]">&#9662;</span>
                      </button>
                      {footerMenu === "save" && (
                        <div className="absolute bottom-full right-0 mb-2 w-52 rounded-none border border-black/[0.08] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-1 shadow-lg z-20">
                          <button
                            type="submit"
                            disabled={saving}
                            onClick={() => setFooterMenu(null)}
                            className="w-full text-left px-3 py-2 rounded-none text-xs font-semibold text-[var(--hinthar-text)] hover:bg-[var(--hinthar-navy-light)] disabled:opacity-50 transition"
                          >
                            Apply now
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => {
                              setFooterMenu(null);
                              void handleStagePending();
                            }}
                            className="w-full text-left px-3 py-2 rounded-none text-xs font-medium text-amber-800 hover:bg-amber-50 disabled:opacity-50 transition"
                          >
                            Save as Coming (Pending)
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      <ImportDrawer
        open={importModalOpen}
        kind="TIMETABLE"
        endpoint={`/api/academics/years/${encodeURIComponent(selectedYearId || "current")}/import-timetable`}
        title="Import Timetable"
        academicYearId={selectedYearId || undefined}
        onClose={() => setImportModalOpen(false)}
        onImported={(_batchId, summary) => {
          setToast(`Imported ${summary.create} slot(s).`);
          window.location.reload();
        }}
      />
    </AdminShell>
  );
}