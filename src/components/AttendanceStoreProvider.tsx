"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export type TeacherMarkStatus = "PRESENT" | "LEAVE" | "ABSENT";
export type StudentMarkStatus = "PRESENT" | "LEAVE" | "ABSENT";

export type PendingTeacherMark = {
  sessionId: string;
  teacherId: string;
  status: TeacherMarkStatus;
};

type PersistedAttendanceState = {
  pendingTeacherMarks: Record<string, PendingTeacherMark>;
  pendingStudentMarks: Record<string, Record<number, StudentMarkStatus>>;
};

const STORAGE_KEY = "hinthar_attendance_store_v1";

type AttendanceStoreContextValue = {
  pendingTeacherMarks: Record<string, PendingTeacherMark>;
  pendingStudentMarks: Record<string, Record<number, StudentMarkStatus>>;
  pendingCount: number;
  syncing: boolean;
  syncError: string;
  lastSyncedAt: string;
  stageTeacherMark: (sessionId: string, teacherId: string, status: TeacherMarkStatus) => void;
  stageStudentMark: (sessionId: string, studentId: number, status: StudentMarkStatus) => void;
  stageStudentMarksBulk: (sessionId: string, marks: Record<number, StudentMarkStatus>) => void;
  flushAttendance: (scope?: "all" | "teacher" | "student") => Promise<{ ok: boolean; message?: string }>;
  discardAttendance: (scope?: "all" | "teacher" | "student") => void;
};

const AttendanceStoreContext = createContext<AttendanceStoreContextValue | null>(null);

export function AttendanceStoreProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const prevPathRef = useRef<string | null>(null);

  const [pendingTeacherMarks, setPendingTeacherMarks] = useState<Record<string, PendingTeacherMark>>({});
  const [pendingStudentMarks, setPendingStudentMarks] = useState<
    Record<string, Record<number, StudentMarkStatus>>
  >({});
  const [hydrated, setHydrated] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState("");
  const [lastSyncedAt, setLastSyncedAt] = useState("");

  const stateRef = useRef({ pendingTeacherMarks, pendingStudentMarks });
  useEffect(() => {
    stateRef.current = { pendingTeacherMarks, pendingStudentMarks };
  }, [pendingTeacherMarks, pendingStudentMarks]);

  const flushAttendance = useCallback(
    async (scope: "all" | "teacher" | "student" = "all"): Promise<{ ok: boolean; message?: string }> => {
      const { pendingTeacherMarks: tMarks, pendingStudentMarks: sMarks } = stateRef.current;
      const teacherList = scope === "student" ? [] : Object.values(tMarks);
      const studentEntries = scope === "teacher" ? [] : Object.entries(sMarks);

      if (teacherList.length === 0 && studentEntries.length === 0) {
        return { ok: true };
      }

      setSyncing(true);
      setSyncError("");
      try {
        if (teacherList.length > 0) {
          const res = await fetch("/api/academics/attendance/teachers/batch", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              records: teacherList.map((r) => ({
                sessionId: r.sessionId,
                teacherId: r.teacherId,
                status: r.status,
                source: "MANUAL",
              })),
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            const msg = Array.isArray(data.message)
              ? data.message.join(", ")
              : data.message || "Failed to save teacher attendance";
            if (res.status === 404 && String(msg).toLowerCase().includes("session not found")) {
              setPendingTeacherMarks({});
            }
            setSyncError(msg);
            return { ok: false, message: msg };
          }
          setPendingTeacherMarks({});
        }

        if (studentEntries.length > 0) {
          for (const [sessionId, marksMap] of studentEntries) {
            const records = Object.entries(marksMap).map(([sid, status]) => ({
              studentId: Number(sid),
              status,
            }));
            if (records.length === 0) continue;
            const res = await fetch("/api/academics/attendance/students", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ sessionId, source: "MANUAL", records }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
              const msg = Array.isArray(data.message)
                ? data.message.join(", ")
                : data.message || "Failed to save student attendance";
              setSyncError(msg);
              return { ok: false, message: msg };
            }
          }
          setPendingStudentMarks({});
        }

        setLastSyncedAt(new Date().toLocaleTimeString());
        return { ok: true };
      } catch {
        const msg = "Network error while saving attendance. Changes remain stored in browser.";
        setSyncError(msg);
        return { ok: false, message: msg };
      } finally {
        setSyncing(false);
      }
    },
    []
  );

  // Hydrate from localStorage on mount and flush any pending marks left over from a page refresh
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      let hasLeftover = false;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedAttendanceState>;
          const tMarks = parsed.pendingTeacherMarks || {};
          const sMarks = parsed.pendingStudentMarks || {};
          setPendingTeacherMarks(tMarks);
          setPendingStudentMarks(sMarks);
          stateRef.current = { pendingTeacherMarks: tMarks, pendingStudentMarks: sMarks };
          hasLeftover = Object.keys(tMarks).length > 0 || Object.keys(sMarks).length > 0;
        }
      } catch {
        // Ignore corrupt storage
      }
      setHydrated(true);
      if (hasLeftover) {
        void flushAttendance("all");
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [flushAttendance]);

  // Persist to localStorage synchronously on every change
  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: PersistedAttendanceState = {
        pendingTeacherMarks,
        pendingStudentMarks,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [hydrated, pendingTeacherMarks, pendingStudentMarks]);

  // Auto-flush when switching away from /teacher-attendance or /attendance
  useEffect(() => {
    const prev = prevPathRef.current;
    prevPathRef.current = pathname;
    if (prev && prev !== pathname) {
      if (prev === "/teacher-attendance" && Object.keys(stateRef.current.pendingTeacherMarks).length > 0) {
        void flushAttendance("teacher");
      } else if (prev === "/attendance" && Object.keys(stateRef.current.pendingStudentMarks).length > 0) {
        void flushAttendance("student");
      }
    }
  }, [pathname, flushAttendance]);

  // Keepalive flush on browser refresh / tab close (drafts also stay in localStorage until confirmed)
  useEffect(() => {
    const onPageHide = () => {
      const { pendingTeacherMarks: tMarks, pendingStudentMarks: sMarks } = stateRef.current;
      const teacherList = Object.values(tMarks);
      if (teacherList.length > 0) {
        try {
          void fetch("/api/academics/attendance/teachers/batch", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            keepalive: true,
            body: JSON.stringify({
              records: teacherList.map((r) => ({
                sessionId: r.sessionId,
                teacherId: r.teacherId,
                status: r.status,
                source: "MANUAL",
              })),
            }),
          });
        } catch {
          // Remains in localStorage
        }
      }
      for (const [sessionId, marksMap] of Object.entries(sMarks)) {
        const records = Object.entries(marksMap).map(([sid, status]) => ({
          studentId: Number(sid),
          status,
        }));
        if (records.length === 0) continue;
        try {
          void fetch("/api/academics/attendance/students", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            keepalive: true,
            body: JSON.stringify({ sessionId, source: "MANUAL", records }),
          });
        } catch {
          // Remains in localStorage
        }
      }
    };
    window.addEventListener("pagehide", onPageHide);
    return () => window.removeEventListener("pagehide", onPageHide);
  }, []);

  const stageTeacherMark = useCallback(
    (sessionId: string, teacherId: string, status: TeacherMarkStatus) => {
      setSyncError("");
      setPendingTeacherMarks((prev) => ({
        ...prev,
        [sessionId]: { sessionId, teacherId, status },
      }));
    },
    []
  );

  const stageStudentMark = useCallback(
    (sessionId: string, studentId: number, status: StudentMarkStatus) => {
      setSyncError("");
      setPendingStudentMarks((prev) => ({
        ...prev,
        [sessionId]: {
          ...(prev[sessionId] || {}),
          [studentId]: status,
        },
      }));
    },
    []
  );

  const stageStudentMarksBulk = useCallback(
    (sessionId: string, marks: Record<number, StudentMarkStatus>) => {
      setSyncError("");
      setPendingStudentMarks((prev) => ({
        ...prev,
        [sessionId]: {
          ...(prev[sessionId] || {}),
          ...marks,
        },
      }));
    },
    []
  );

  const discardAttendance = useCallback((scope: "all" | "teacher" | "student" = "all") => {
    setSyncError("");
    if (scope === "all" || scope === "teacher") setPendingTeacherMarks({});
    if (scope === "all" || scope === "student") setPendingStudentMarks({});
  }, []);

  const pendingCount = useMemo(() => {
    const tCount = Object.keys(pendingTeacherMarks).length;
    const sCount = Object.values(pendingStudentMarks).reduce(
      (sum, map) => sum + Object.keys(map).length,
      0
    );
    return tCount + sCount;
  }, [pendingTeacherMarks, pendingStudentMarks]);

  const value = useMemo<AttendanceStoreContextValue>(
    () => ({
      pendingTeacherMarks,
      pendingStudentMarks,
      pendingCount,
      syncing,
      syncError,
      lastSyncedAt,
      stageTeacherMark,
      stageStudentMark,
      stageStudentMarksBulk,
      flushAttendance,
      discardAttendance,
    }),
    [
      pendingTeacherMarks,
      pendingStudentMarks,
      pendingCount,
      syncing,
      syncError,
      lastSyncedAt,
      stageTeacherMark,
      stageStudentMark,
      stageStudentMarksBulk,
      flushAttendance,
      discardAttendance,
    ]
  );

  return <AttendanceStoreContext.Provider value={value}>{children}</AttendanceStoreContext.Provider>;
}

export function useAttendanceStore() {
  const ctx = useContext(AttendanceStoreContext);
  if (!ctx) throw new Error("useAttendanceStore must be used inside AttendanceStoreProvider");
  return ctx;
}
