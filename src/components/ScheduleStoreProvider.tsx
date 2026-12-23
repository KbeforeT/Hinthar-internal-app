"use client";

import { schoolDate } from "@/lib/date-utils";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export type LevelOpt = { id: string; levelCode: string; title: string };
export type AcademicYearOpt = {
  id: string;
  label: string;
  startDate: string;
  endDate: string;
  batchSeries?: string | null;
  terms?: { id: string }[];
  classes?: { id: string; title: string }[];
};

export type ClassOpt = {
  id: string;
  classCode: string;
  title: string;
  room?: string | null;
  levelId?: string | null;
  academicYearId?: string | null;
  level?: LevelOpt | null;
  academicYear?: { id: string; label: string; batchSeries?: string | null } | null;
};
export type TeacherOpt = { id: string; teacherCode: string; fullName?: string; name?: string };
export type CourseOpt = { id: string; courseCode?: string; title: string; levelId?: string | null };
export type StudentOpt = {
  id: number;
  uniqueCode: string;
  name: string;
  className?: string | null;
  levelId?: string | null;
  academicYear?: string | null;
  major?: { id: string; title: string } | null;
};

export type ScheduleItem = {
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

export type PeriodCol = {
  start: string;
  end: string;
  top: string;
  bottom: string;
  isLunch?: boolean;
};

export type ScheduleMeta = {
  levels: LevelOpt[];
  classes: ClassOpt[];
  teachers: TeacherOpt[];
  students: StudentOpt[];
  courses: CourseOpt[];
  academicYears?: AcademicYearOpt[];
};

export type PendingCreate = {
  tempId: string;
  className: string;
  subject: string;
  teacherName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room: string;
  levelId?: string;
  studentIds: number[];
  cohortDisplayTitle?: string;
};

export type PendingUpdate = {
  id: string;
  subject?: string;
  teacherId?: string | null;
  teacherName?: string;
  dayOfWeek?: number;
  startTime?: string;
  endTime?: string;
  room?: string;
  studentIds?: number[];
};

export type PendingOps = {
  creates: PendingCreate[];
  updates: PendingUpdate[];
  deletes: string[];
};

export const DEFAULT_PERIODS: PeriodCol[] = [
  { start: "10:00", end: "10:50", top: "10:00 am", bottom: "10:50 am" },
  { start: "11:00", end: "11:50", top: "11:00 am", bottom: "11:50 am" },
  { start: "12:00", end: "12:50", top: "12:00 pm", bottom: "12:50 pm", isLunch: true },
  { start: "13:00", end: "13:50", top: "1:00 pm", bottom: "1:50 pm" },
  { start: "14:00", end: "14:50", top: "2:00 pm", bottom: "2:50 pm" },
  { start: "15:00", end: "15:50", top: "3:00 pm", bottom: "3:50 pm" },
];

const STORAGE_KEY = "hinthar_schedule_store_v2";
const EMPTY_OPS: PendingOps = { creates: [], updates: [], deletes: [] };
const EMPTY_META: ScheduleMeta = {
  levels: [],
  classes: [],
  teachers: [],
  students: [],
  courses: [],
  academicYears: [],
};

type PersistedState = {
  serverSchedules: ScheduleItem[];
  meta: ScheduleMeta;
  periodCols: PeriodCol[];
  pendingOps: PendingOps;
  effectiveFrom: string;
};

function todayIso() {
  return schoolDate();
}

function applyPendingOps(
  base: ScheduleItem[],
  ops: PendingOps,
  meta: ScheduleMeta
): ScheduleItem[] {
  const deletedSet = new Set(ops.deletes);
  const updateMap = new Map(ops.updates.map((u) => [u.id, u]));

  const merged = base
    .filter((s) => !deletedSet.has(s.id))
    .map((s) => {
      const upd = updateMap.get(s.id);
      if (!upd) return s;

      let nextTeacher = s.teacher ?? null;
      if (upd.teacherId !== undefined || upd.teacherName !== undefined) {
        const matched = meta.teachers.find(
          (t) =>
            (upd.teacherId && t.id === upd.teacherId) ||
            (upd.teacherName && (t.fullName || t.name || "").toLowerCase() === upd.teacherName.trim().toLowerCase())
        );
        if (matched) {
          nextTeacher = matched;
        } else if (upd.teacherName?.trim()) {
          nextTeacher = { id: upd.teacherId || "pending-teacher", teacherCode: "NEW", fullName: upd.teacherName.trim() };
        } else if (upd.teacherId === null) {
          nextTeacher = null;
        }
      }

      let nextClassGroup = s.classGroup ?? null;
      if (upd.studentIds && nextClassGroup) {
        const studentMap = new Map(meta.students.map((st) => [Number(st.id), st]));
        nextClassGroup = {
          ...nextClassGroup,
          enrollments: upd.studentIds
            .map((sid) => studentMap.get(Number(sid)))
            .filter((st): st is StudentOpt => Boolean(st))
            .map((student) => ({ student })),
        };
      }

      return {
        ...s,
        dayOfWeek: upd.dayOfWeek !== undefined ? Number(upd.dayOfWeek) : s.dayOfWeek,
        startTime: upd.startTime ?? s.startTime,
        endTime: upd.endTime ?? s.endTime,
        room: upd.room ?? s.room,
        subject: upd.subject !== undefined ? upd.subject : s.subject,
        teacher: nextTeacher,
        classGroup: nextClassGroup,
      };
    });

  const studentMap = new Map(meta.students.map((st) => [Number(st.id), st]));
  const optimisticCreates: ScheduleItem[] = ops.creates.map((c) => {
    const matchedTeacher = meta.teachers.find(
      (t) => (t.fullName || t.name || "").toLowerCase() === c.teacherName.trim().toLowerCase()
    );
    const matchedClass = meta.classes.find(
      (cl) => cl.title.toLowerCase() === c.className.trim().toLowerCase()
    );
    return {
      id: c.tempId,
      classId: matchedClass?.id || `pending-${c.tempId}`,
      dayOfWeek: Number(c.dayOfWeek),
      startTime: c.startTime,
      endTime: c.endTime,
      room: c.room || "209",
      subject: c.subject,
      teacher: matchedTeacher || (c.teacherName.trim() ? { id: "pending", teacherCode: "NEW", fullName: c.teacherName.trim() } : null),
      classGroup: {
        id: matchedClass?.id || `pending-${c.tempId}`,
        title: c.cohortDisplayTitle || c.className,
        room: c.room || "209",
        levelId: c.levelId ?? matchedClass?.levelId ?? null,
        level: matchedClass?.level ?? null,
        enrollments: c.studentIds
          .map((sid) => studentMap.get(Number(sid)))
          .filter((st): st is StudentOpt => Boolean(st))
          .map((student) => ({ student })),
      },
    };
  });

  return [...merged, ...optimisticCreates];
}

type ScheduleStoreContextValue = {
  schedules: ScheduleItem[];
  meta: ScheduleMeta;
  periodCols: PeriodCol[];
  pendingCount: number;
  effectiveFrom: string;
  setEffectiveFrom: (date: string) => void;
  setPeriodCols: React.Dispatch<React.SetStateAction<PeriodCol[]>>;
  syncing: boolean;
  loading: boolean;
  syncError: string;
  lastSyncedAt: string;
  ensureLoaded: (force?: boolean) => Promise<void>;
  queueCreate: (item: Omit<PendingCreate, "tempId">) => void;
  queueUpdate: (item: PendingUpdate) => void;
  queueDelete: (id: string) => void;
  flushToBackend: () => Promise<{ ok: boolean; message?: string }>;
  discardPending: () => void;
};

const ScheduleStoreContext = createContext<ScheduleStoreContextValue | null>(null);

export function ScheduleStoreProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const prevPathRef = useRef<string | null>(null);

  const [serverSchedules, setServerSchedules] = useState<ScheduleItem[]>([]);
  const [meta, setMeta] = useState<ScheduleMeta>(EMPTY_META);
  const [periodCols, setPeriodCols] = useState<PeriodCol[]>(DEFAULT_PERIODS);
  const [pendingOps, setPendingOps] = useState<PendingOps>(EMPTY_OPS);
  const [effectiveFrom, setEffectiveFrom] = useState<string>("");
  const [hydrated, setHydrated] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState("");
  const [lastSyncedAt, setLastSyncedAt] = useState("");

  // Hydrate from localStorage on mount so unsaved edits survive page refresh
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          if (Array.isArray(parsed.serverSchedules)) setServerSchedules(parsed.serverSchedules);
          if (parsed.meta) setMeta(parsed.meta);
          if (Array.isArray(parsed.periodCols) && parsed.periodCols.length > 0) setPeriodCols(parsed.periodCols);
          if (parsed.pendingOps) {
            setPendingOps({
              creates: Array.isArray(parsed.pendingOps.creates) ? parsed.pendingOps.creates : [],
              updates: Array.isArray(parsed.pendingOps.updates) ? parsed.pendingOps.updates : [],
              deletes: Array.isArray(parsed.pendingOps.deletes) ? parsed.pendingOps.deletes : [],
            });
          }
          const today = todayIso();
          setEffectiveFrom(parsed.effectiveFrom && parsed.effectiveFrom >= today ? parsed.effectiveFrom : today);
        } else {
          setEffectiveFrom(todayIso());
        }
      } catch {
        setEffectiveFrom(todayIso());
      }
      setHydrated(true);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  // Persist store to localStorage whenever state changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedState = {
        serverSchedules,
        meta,
        periodCols,
        pendingOps,
        effectiveFrom: effectiveFrom || todayIso(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [hydrated, serverSchedules, meta, periodCols, pendingOps, effectiveFrom]);

  const schedules = useMemo(
    () => applyPendingOps(serverSchedules, pendingOps, meta),
    [serverSchedules, pendingOps, meta]
  );

  const pendingCount =
    pendingOps.creates.length + pendingOps.updates.length + pendingOps.deletes.length;

  const pendingRef = useRef({ pendingOps, effectiveFrom, pendingCount });
  useEffect(() => {
    pendingRef.current = { pendingOps, effectiveFrom, pendingCount };
  }, [pendingOps, effectiveFrom, pendingCount]);

  const ensureLoaded = useCallback(async (force = false) => {
    if (loadedOnce && !force) return;
    setLoading(true);
    try {
      const res = await fetch("/api/schedules", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json().catch(() => ({}));
      if (Array.isArray(data.schedules)) setServerSchedules(data.schedules);
      if (data.meta) {
        setMeta({
          levels: Array.isArray(data.meta.levels) ? data.meta.levels : [],
          classes: Array.isArray(data.meta.classes) ? data.meta.classes : [],
          teachers: Array.isArray(data.meta.teachers) ? data.meta.teachers : [],
          students: Array.isArray(data.meta.students) ? data.meta.students : [],
          courses: Array.isArray(data.meta.courses) ? data.meta.courses : [],
          academicYears: Array.isArray(data.meta.academicYears) ? data.meta.academicYears : [],
        });
      }
      setLoadedOnce(true);
    } finally {
      setLoading(false);
    }
  }, [loadedOnce]);

  const queueCreate = useCallback((item: Omit<PendingCreate, "tempId">) => {
    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setSyncError("");
    setPendingOps((prev) => ({
      ...prev,
      creates: [...prev.creates, { ...item, tempId }],
    }));
  }, []);

  const queueUpdate = useCallback((item: PendingUpdate) => {
    setSyncError("");
    setPendingOps((prev) => {
      if (item.id.startsWith("temp-")) {
        return {
          ...prev,
          creates: prev.creates.map((c) =>
            c.tempId === item.id
              ? {
                  ...c,
                  subject: item.subject ?? c.subject,
                  teacherName: item.teacherName ?? c.teacherName,
                  dayOfWeek: item.dayOfWeek !== undefined ? Number(item.dayOfWeek) : c.dayOfWeek,
                  startTime: item.startTime ?? c.startTime,
                  endTime: item.endTime ?? c.endTime,
                  room: item.room ?? c.room,
                  studentIds: item.studentIds ?? c.studentIds,
                }
              : c
          ),
        };
      }
      const existingIdx = prev.updates.findIndex((u) => u.id === item.id);
      if (existingIdx >= 0) {
        const next = [...prev.updates];
        next[existingIdx] = { ...next[existingIdx], ...item };
        return { ...prev, updates: next };
      }
      return { ...prev, updates: [...prev.updates, item] };
    });
  }, []);

  const queueDelete = useCallback((id: string) => {
    setSyncError("");
    setPendingOps((prev) => {
      if (id.startsWith("temp-")) {
        return {
          ...prev,
          creates: prev.creates.filter((c) => c.tempId !== id),
        };
      }
      return {
        ...prev,
        updates: prev.updates.filter((u) => u.id !== id),
        deletes: prev.deletes.includes(id) ? prev.deletes : [...prev.deletes, id],
      };
    });
  }, []);

  const flushToBackend = useCallback(async (): Promise<{ ok: boolean; message?: string }> => {
    const { pendingOps: ops, effectiveFrom: eff, pendingCount: count } = pendingRef.current;
    if (count === 0) return { ok: true };

    setSyncing(true);
    setSyncError("");
    try {
      const res = await fetch("/api/schedules/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          effectiveFrom: eff || todayIso(),
          creates: ops.creates.map((c) => ({
            className: c.className,
            subject: c.subject,
            teacherName: c.teacherName,
            dayOfWeek: c.dayOfWeek,
            startTime: c.startTime,
            endTime: c.endTime,
            room: c.room,
            levelId: c.levelId,
            studentIds: c.studentIds,
          })),
          updates: ops.updates,
          deletes: ops.deletes,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message || "Failed to save schedule changes";
        setSyncError(msg);
        return { ok: false, message: msg };
      }
      if (Array.isArray(data.schedules)) {
        setServerSchedules(data.schedules);
      }
      setPendingOps(EMPTY_OPS);
      setLastSyncedAt(new Date().toLocaleTimeString());
      return { ok: true };
    } catch {
      const msg = "Network error while saving schedule changes. Drafts are preserved locally.";
      setSyncError(msg);
      return { ok: false, message: msg };
    } finally {
      setSyncing(false);
    }
  }, []);

  const discardPending = useCallback(() => {
    setPendingOps(EMPTY_OPS);
    setSyncError("");
  }, []);

  // Auto-flush any pending schedule drafts left over from a page refresh
  const autoFlushedOnMountRef = useRef(false);
  useEffect(() => {
    if (!hydrated || autoFlushedOnMountRef.current) return;
    autoFlushedOnMountRef.current = true;
    if (pendingRef.current.pendingCount > 0) {
      void flushToBackend();
    }
  }, [hydrated, flushToBackend]);

  // Auto-flush in a single batch when navigating away from /schedule
  useEffect(() => {
    const prev = prevPathRef.current;
    prevPathRef.current = pathname;
    if (prev === "/schedule" && pathname !== "/schedule" && pendingRef.current.pendingCount > 0) {
      void flushToBackend();
    }
  }, [pathname, flushToBackend]);

  // Best-effort keepalive flush on browser refresh/tab close (drafts also stay in localStorage)
  useEffect(() => {
    const onPageHide = () => {
      const { pendingOps: ops, effectiveFrom: eff, pendingCount: count } = pendingRef.current;
      if (count === 0) return;
      try {
        void fetch("/api/schedules/batch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          keepalive: true,
          body: JSON.stringify({
            effectiveFrom: eff || todayIso(),
            creates: ops.creates.map((c) => ({
              className: c.className,
              subject: c.subject,
              teacherName: c.teacherName,
              dayOfWeek: c.dayOfWeek,
              startTime: c.startTime,
              endTime: c.endTime,
              room: c.room,
              levelId: c.levelId,
              studentIds: c.studentIds,
            })),
            updates: ops.updates,
            deletes: ops.deletes,
          }),
        });
      } catch {
        // Drafts remain safely in localStorage
      }
    };
    window.addEventListener("pagehide", onPageHide);
    return () => window.removeEventListener("pagehide", onPageHide);
  }, []);

  const value = useMemo<ScheduleStoreContextValue>(
    () => ({
      schedules,
      meta,
      periodCols,
      pendingCount,
      effectiveFrom,
      setEffectiveFrom,
      setPeriodCols,
      syncing,
      loading,
      syncError,
      lastSyncedAt,
      ensureLoaded,
      queueCreate,
      queueUpdate,
      queueDelete,
      flushToBackend,
      discardPending,
    }),
    [
      schedules,
      meta,
      periodCols,
      pendingCount,
      effectiveFrom,
      syncing,
      loading,
      syncError,
      lastSyncedAt,
      ensureLoaded,
      queueCreate,
      queueUpdate,
      queueDelete,
      flushToBackend,
      discardPending,
    ]
  );

  return <ScheduleStoreContext.Provider value={value}>{children}</ScheduleStoreContext.Provider>;
}

export function useScheduleStore() {
  const ctx = useContext(ScheduleStoreContext);
  if (!ctx) throw new Error("useScheduleStore must be used inside ScheduleStoreProvider");
  return ctx;
}
