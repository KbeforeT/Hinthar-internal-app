"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import {
  InactiveStudentModal,
  type InactiveFormPayload,
} from "@/features/academic-setup/components/InactiveStudentModal";
import { CloseYearConfirmModal } from "./CloseYearConfirmModal";
import { ImportSheetModal } from "./ImportSheetModal";
import { SubjectChipsEditorModal } from "./SubjectChipsEditorModal";
import type { SheetEnrollmentRow, YearSheetPayload } from "./types";

interface Props {
  academicYearId: string;
  onYearChanged?: () => void;
}

type ActiveTab = "STUDENTS" | "DASHBOARD" | "SUBJECTS_LOOKUP" | "CLASS_LOOKUP" | string;

export function AcademicYearSheetWorkspace({ academicYearId, onYearChanged }: Props) {
  const { user } = useAuth();
  const role = (user?.role || "").toUpperCase();

  const isAcademicAdmin = role === "ACADEMIC_ADMIN";
  const isAdminOrSuper = role === "ADMIN" || role === "SUPER_ADMIN";

  const [sheet, setSheet] = useState<YearSheetPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  const [activeTab, setActiveTab] = useState<ActiveTab>("STUDENTS");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE" | "FROZEN">("ALL");

  const [subjectModalRow, setSubjectModalRow] = useState<SheetEnrollmentRow | null>(null);
  const [editingRow, setEditingRow] = useState<{
    row: SheetEnrollmentRow;
    classId: string;
    address: string;
    remark: string;
    seatNo: string;
  } | null>(null);
  const [savingRow, setSavingRow] = useState(false);

  const [inactiveTarget, setInactiveTarget] = useState<{
    row: SheetEnrollmentRow;
    mode: "deactivate" | "reactivate";
  } | null>(null);
  const [savingInactive, setSavingInactive] = useState(false);

  const [showCloseModal, setShowCloseModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [downloading, setDownloading] = useState<string>("");

  const loadSheet = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/academics/years/${encodeURIComponent(academicYearId)}/sheet`,
        { cache: "no-store" },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || `Failed to load sheet (${res.status})`);
        return;
      }
      const payload = data as YearSheetPayload;
      setSheet(payload);
      // For closed years, default to first class tab (e.g. L1) like opening the Google Sheet, while keeping Students tab right beside it
      setActiveTab((prev) => {
        if (
          prev !== "STUDENTS" &&
          prev !== "DASHBOARD" &&
          prev !== "SUBJECTS_LOOKUP" &&
          prev !== "CLASS_LOOKUP" &&
          !payload.classes.some((c) => c.id === prev)
        ) {
          return "STUDENTS";
        }
        return prev;
      });
    } catch {
      setError("Could not reach server to load student sheet.");
    } finally {
      setLoading(false);
    }
  }, [academicYearId]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(
          `/api/academics/years/${encodeURIComponent(academicYearId)}/sheet`,
          { cache: "no-store" },
        );
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) {
          setError(data?.message || `Failed to load sheet (${res.status})`);
          return;
        }
        setSheet(data as YearSheetPayload);
        setActiveTab("STUDENTS");
      } catch {
        if (active) setError("Could not reach server to load student sheet.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [academicYearId]);

  const isClosed = Boolean(sheet?.academicYear.isClosed);
  const canEditOpenSheet = !isClosed && isAcademicAdmin;
  const canManageInactiveOrImport = !isClosed && isAdminOrSuper;

  const selectedClassObj = useMemo(() => {
    if (!sheet) return null;
    return sheet.classes.find((c) => c.id === activeTab) ?? null;
  }, [sheet, activeTab]);

  const visibleRows = useMemo(() => {
    if (!sheet) return [];
    const q = search.trim().toLowerCase();
    return sheet.rows.filter((r) => {
      if (selectedClassObj) {
        const rowClassKey = r.classId || `unassigned:${r.classTitle}`;
        if (rowClassKey !== selectedClassObj.id) return false;
      }
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      if (!q) return true;
      const hay = [
        r.studentCode,
        r.studentName,
        r.classTitle,
        r.address,
        r.remark,
        r.guardianName,
        r.status,
        ...r.subjects.map((s) => `${s.courseCode} ${s.title}`),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [sheet, selectedClassObj, statusFilter, search]);

  async function triggerDownload(url: string, fallbackName: string, key: string) {
    setDownloading(key);
    setError("");
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.message || `Export failed (${res.status})`);
      }
      const blob = await res.blob();
      const cd = res.headers.get("content-disposition") || "";
      const m = cd.match(/filename="?([^"]+)"?/i);
      const filename = m?.[1] || fallbackName;
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed.");
    } finally {
      setDownloading("");
    }
  }

  async function handleSaveRowEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingRow || !sheet) return;
    setSavingRow(true);
    setError("");
    try {
      const seatNum = editingRow.seatNo.trim() ? Number(editingRow.seatNo.trim()) : null;
      const res = await fetch(
        `/api/academics/years/${encodeURIComponent(academicYearId)}/enrollments/${encodeURIComponent(editingRow.row.enrollmentId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            classId: editingRow.classId || null,
            address: editingRow.address,
            remark: editingRow.remark,
            seatNo: seatNum && Number.isFinite(seatNum) && seatNum > 0 ? seatNum : null,
          }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || "Failed to update student row.");
        return;
      }
      setEditingRow(null);
      setBanner(`Updated ${editingRow.row.studentName} (${editingRow.row.studentCode}).`);
      await loadSheet();
    } catch {
      setError("Network error while saving row.");
    } finally {
      setSavingRow(false);
    }
  }

  async function handleInactiveSubmit(payload: InactiveFormPayload) {
    if (!inactiveTarget) return;
    setSavingInactive(true);
    setError("");
    try {
      const res = await fetch(
        `/api/students/${encodeURIComponent(String(inactiveTarget.row.studentId))}/inactive`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || "Failed to update student Inactive status.");
        return;
      }
      setBanner(
        payload.isInactive
          ? `${inactiveTarget.row.studentName} marked as Inactive (left school on ${payload.date}).`
          : `${inactiveTarget.row.studentName} reactivated to Active.`,
      );
      setInactiveTarget(null);
      await loadSheet();
    } catch {
      setError("Network error while updating Inactive status.");
    } finally {
      setSavingInactive(false);
    }
  }

  if (loading && !sheet) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center text-xs text-zinc-500">
        Loading Student Database Sheet...
      </div>
    );
  }

  if (!sheet) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-xs text-red-700">
        {error || "Could not load academic year sheet."}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Status / Read-Only Archive Banner */}
      {isClosed ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-950">
          <div>
            <strong>Closed Academic Year Snapshot (Strictly Read-Only)</strong>
            {sheet.academicYear.closedAt && (
              <span className="ml-1.5 text-amber-800">
                · Closed on {sheet.academicYear.closedAt.slice(0, 10)}
                {sheet.academicYear.closedBy ? ` by ${sheet.academicYear.closedBy}` : ""}
                {sheet.academicYear.closeReason ? ` (${sheet.academicYear.closeReason})` : ""}
              </span>
            )}
          </div>
          <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-950">
            Immutable Archive
          </span>
        </div>
      ) : (
        sheet.academicYear.dateWarnings.length > 0 && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <strong>Date Check Warning:</strong> {sheet.academicYear.dateWarnings.join(" ")}
          </div>
        )
      )}

      {banner && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {banner}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Compact Counts Summary Strip (Dashboard KPIs) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <KpiBox label="Total Enrolled" value={sheet.dashboard.totalStudents} />
        <KpiBox label="Active" value={sheet.dashboard.activeStudents} tone="emerald" />
        <KpiBox label="Frozen" value={sheet.dashboard.frozenStudents} tone="amber" />
        <KpiBox label="Inactive (Left)" value={sheet.dashboard.inactiveStudents} tone="zinc" />
        <KpiBox label="Classes / Subjects" value={`${sheet.classes.length} / ${sheet.subjectsCatalog.length}`} />
      </div>

      {/* Action Toolbar: Search, Status Filter, Import, Export, Close Year */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, HTL code, subject, address, remark..."
            className="h-9 w-72 rounded-xl border border-zinc-300 bg-white px-3 text-xs text-zinc-900 outline-none focus:border-[#1B365D]"
          />
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "ALL" | "ACTIVE" | "INACTIVE" | "FROZEN")
            }
            className="h-9 rounded-xl border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-800 outline-none focus:border-[#1B365D]"
          >
            <option value="ALL">All Statuses ({sheet.dashboard.totalStudents})</option>
            <option value="ACTIVE">Active Only ({sheet.dashboard.activeStudents})</option>
            <option value="INACTIVE">Inactive Only ({sheet.dashboard.inactiveStudents})</option>
            <option value="FROZEN">Frozen Only ({sheet.dashboard.frozenStudents})</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedClassObj && (
            <>
              <button
                type="button"
                disabled={Boolean(downloading)}
                onClick={() =>
                  void triggerDownload(
                    `/api/academics/years/${encodeURIComponent(academicYearId)}/classes/${encodeURIComponent(selectedClassObj.id)}/export?format=xlsx`,
                    `${selectedClassObj.title}.xlsx`,
                    "class-xlsx",
                  )
                }
                className="rounded-xl border border-[#1B365D]/30 bg-[#1B365D]/5 px-3 py-2 text-xs font-semibold text-[#1B365D] hover:bg-[#1B365D]/10 disabled:opacity-50"
              >
                {downloading === "class-xlsx"
                  ? "Exporting..."
                  : `Export ${selectedClassObj.title} (.xlsx)`}
              </button>
              <button
                type="button"
                disabled={Boolean(downloading)}
                onClick={() =>
                  void triggerDownload(
                    `/api/academics/years/${encodeURIComponent(academicYearId)}/classes/${encodeURIComponent(selectedClassObj.id)}/export?format=csv`,
                    `${selectedClassObj.title}.csv`,
                    "class-csv",
                  )
                }
                className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
              >
                {downloading === "class-csv" ? "..." : `${selectedClassObj.title} CSV`}
              </button>
            </>
          )}

          <button
            type="button"
            disabled={Boolean(downloading)}
            onClick={() =>
              void triggerDownload(
                `/api/academics/years/${encodeURIComponent(academicYearId)}/export`,
                `Student_Database_${sheet.academicYear.label}.xlsx`,
                "year-xlsx",
              )
            }
            className="rounded-xl bg-[#1B365D] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#152a4a] disabled:opacity-50"
          >
            {downloading === "year-xlsx" ? "Generating .xlsx..." : "Export to Excel (.xlsx)"}
          </button>

          {canManageInactiveOrImport && (
            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className="rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              Import Sheet
            </button>
          )}

          {!isClosed && isAcademicAdmin && (
            <button
              type="button"
              onClick={() => setShowCloseModal(true)}
              className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
            >
              Close Year
            </button>
          )}
        </div>
      </div>

      {/* Google-Sheet Tab Bar */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-zinc-200 pb-2">
        <TabPill
          active={activeTab === "STUDENTS"}
          onClick={() => setActiveTab("STUDENTS")}
          label={`Students (${sheet.dashboard.totalStudents})`}
        />
        {sheet.classes.map((cls) => (
          <TabPill
            key={cls.id}
            active={activeTab === cls.id}
            onClick={() => setActiveTab(cls.id)}
            label={`${cls.title} (${cls.total})`}
          />
        ))}
        <div className="mx-1 h-4 w-px bg-zinc-200" />
        <TabPill
          active={activeTab === "DASHBOARD"}
          onClick={() => setActiveTab("DASHBOARD")}
          label="Dashboard"
        />
        <TabPill
          active={activeTab === "SUBJECTS_LOOKUP"}
          onClick={() => setActiveTab("SUBJECTS_LOOKUP")}
          label={`Subjects (${sheet.subjectsCatalog.length})`}
        />
        <TabPill
          active={activeTab === "CLASS_LOOKUP"}
          onClick={() => setActiveTab("CLASS_LOOKUP")}
          label={`Class (${sheet.classes.length})`}
        />
      </div>

      {/* Active Worksheet Content */}
      {activeTab === "DASHBOARD" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs">
            <div className="bg-[#1B365D] px-4 py-2.5 text-xs font-bold text-white">
              Counts by Class — {sheet.academicYear.label}
            </div>
            <table className="min-w-full divide-y divide-zinc-200 text-left text-xs">
              <thead className="bg-zinc-50 text-zinc-600">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Class</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Active</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Frozen</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Inactive</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {sheet.dashboard.byClass.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setActiveTab(c.id)}
                    className="cursor-pointer hover:bg-zinc-50"
                  >
                    <td className="px-4 py-2.5 font-semibold text-[#1B365D] hover:underline">
                      {c.title}
                    </td>
                    <td className="px-4 py-2.5 text-right text-emerald-700 font-medium">
                      {c.active}
                    </td>
                    <td className="px-4 py-2.5 text-right text-amber-700">{c.frozen}</td>
                    <td className="px-4 py-2.5 text-right text-zinc-500">{c.inactive}</td>
                    <td className="px-4 py-2.5 text-right font-bold text-zinc-900">{c.total}</td>
                  </tr>
                ))}
                <tr className="bg-zinc-50 font-bold text-zinc-900">
                  <td className="px-4 py-2.5">TOTAL</td>
                  <td className="px-4 py-2.5 text-right text-emerald-800">
                    {sheet.dashboard.activeStudents}
                  </td>
                  <td className="px-4 py-2.5 text-right text-amber-800">
                    {sheet.dashboard.frozenStudents}
                  </td>
                  <td className="px-4 py-2.5 text-right text-zinc-600">
                    {sheet.dashboard.inactiveStudents}
                  </td>
                  <td className="px-4 py-2.5 text-right">{sheet.dashboard.totalStudents}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs">
            <div className="bg-[#1B365D] px-4 py-2.5 text-xs font-bold text-white">
              Enrollment Counts by Subject
            </div>
            <div className="max-h-96 overflow-y-auto">
              <table className="min-w-full divide-y divide-zinc-200 text-left text-xs">
                <thead className="sticky top-0 bg-zinc-50 text-zinc-600">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Subject</th>
                    <th className="px-4 py-2.5 font-semibold">Code</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Active Students</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Total (incl. Left)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {sheet.dashboard.bySubject.map((s) => (
                    <tr key={s.courseId}>
                      <td className="px-4 py-2 font-medium text-zinc-900">{s.title}</td>
                      <td className="px-4 py-2 font-mono text-[11px] text-zinc-500">
                        {s.courseCode}
                      </td>
                      <td className="px-4 py-2 text-right font-semibold text-emerald-700">
                        {s.activeCount}
                      </td>
                      <td className="px-4 py-2 text-right text-zinc-700">{s.totalCount}</td>
                    </tr>
                  ))}
                  {sheet.dashboard.bySubject.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-zinc-500">
                        No subject enrollments recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : activeTab === "SUBJECTS_LOOKUP" ? (
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-zinc-200 text-left text-xs">
            <thead className="bg-[#1B365D] text-white">
              <tr>
                <th className="px-4 py-2.5 font-bold w-14 text-center">No</th>
                <th className="px-4 py-2.5 font-bold">Subject Code</th>
                <th className="px-4 py-2.5 font-bold">Subject Name</th>
                <th className="px-4 py-2.5 font-bold">Academic Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {sheet.subjectsCatalog.map((s, idx) => (
                <tr key={s.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-2 text-center font-mono text-[11px] text-zinc-500">
                    {idx + 1}
                  </td>
                  <td className="px-4 py-2 font-mono font-medium text-zinc-700">{s.courseCode}</td>
                  <td className="px-4 py-2 font-medium text-zinc-900">{s.title}</td>
                  <td className="px-4 py-2 text-zinc-600">{s.levelTitle || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : activeTab === "CLASS_LOOKUP" ? (
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-zinc-200 text-left text-xs">
            <thead className="bg-[#1B365D] text-white">
              <tr>
                <th className="px-4 py-2.5 font-bold w-14 text-center">No</th>
                <th className="px-4 py-2.5 font-bold">Class Code</th>
                <th className="px-4 py-2.5 font-bold">Class Name</th>
                <th className="px-4 py-2.5 font-bold">Mode</th>
                <th className="px-4 py-2.5 font-bold text-right">Active</th>
                <th className="px-4 py-2.5 font-bold text-right">Frozen</th>
                <th className="px-4 py-2.5 font-bold text-right">Inactive</th>
                <th className="px-4 py-2.5 font-bold text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {sheet.classes.map((c, idx) => (
                <tr
                  key={c.id}
                  onClick={() => setActiveTab(c.id)}
                  className="cursor-pointer hover:bg-zinc-50"
                >
                  <td className="px-4 py-2 text-center font-mono text-[11px] text-zinc-500">
                    {idx + 1}
                  </td>
                  <td className="px-4 py-2 font-mono text-zinc-700">{c.classCode}</td>
                  <td className="px-4 py-2 font-semibold text-[#1B365D]">{c.title}</td>
                  <td className="px-4 py-2 text-zinc-600">{c.deliveryMode}</td>
                  <td className="px-4 py-2 text-right text-emerald-700 font-medium">{c.active}</td>
                  <td className="px-4 py-2 text-right text-amber-700">{c.frozen}</td>
                  <td className="px-4 py-2 text-right text-zinc-500">{c.inactive}</td>
                  <td className="px-4 py-2 text-right font-bold">{c.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        /* Master "Students" Tab OR Per-Class Tab (L1, L2A, L2B, L3, L4, L Online) */
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-zinc-200 text-left text-xs">
            <thead className="bg-[#1B365D] text-white">
              <tr>
                <th className="px-3 py-3 font-bold text-center w-12">No</th>
                <th className="px-3 py-3 font-bold w-24">Code</th>
                {!selectedClassObj && <th className="px-3 py-3 font-bold w-24">Class</th>}
                <th className="px-3 py-3 font-bold min-w-[180px]">Student Name</th>
                <th className="px-3 py-3 font-bold min-w-[260px]">Subjects</th>
                <th className="px-3 py-3 font-bold min-w-[160px]">Address</th>
                <th className="px-3 py-3 font-bold min-w-[160px]">Remark</th>
                <th className="px-3 py-3 font-bold w-28">Status</th>
                {(canEditOpenSheet || canManageInactiveOrImport) && (
                  <th className="px-3 py-3 font-bold text-right w-44">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/80">
              {visibleRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={
                      8 +
                      (!selectedClassObj ? 1 : 0) +
                      (canEditOpenSheet || canManageInactiveOrImport ? 1 : 0)
                    }
                    className="px-4 py-8 text-center text-zinc-500"
                  >
                    No student records match the current tab/search.
                  </td>
                </tr>
              ) : (
                visibleRows.map((r, idx) => {
                  const isInactive = r.status === "INACTIVE";
                  const isFrozen = r.status === "FROZEN";
                  const displayNo = selectedClassObj ? r.classNo || idx + 1 : idx + 1;

                  return (
                    <tr
                      key={r.enrollmentId}
                      className={
                        isInactive
                          ? "bg-zinc-100/90 text-zinc-400"
                          : isFrozen
                            ? "bg-amber-50/40 text-zinc-800"
                            : "bg-white text-zinc-900 hover:bg-blue-50/30"
                      }
                    >
                      <td className="px-3 py-2.5 text-center font-mono text-[11px]">
                        {displayNo}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px] font-semibold">
                        {r.studentCode}
                      </td>
                      {!selectedClassObj && (
                        <td className="px-3 py-2.5 font-semibold">{r.classTitle}</td>
                      )}
                      <td className="px-3 py-2.5">
                        <Link
                          href={`/students/${r.studentId}`}
                          className={`font-semibold hover:underline ${
                            isInactive ? "text-zinc-500" : "text-zinc-900 hover:text-[#1B365D]"
                          }`}
                        >
                          {r.studentName}
                        </Link>
                        {r.guardianName && (
                          <div className="text-[10px] text-zinc-400">
                            Guardian: {r.guardianName}
                            {r.guardianPhone ? ` (${r.guardianPhone})` : ""}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap items-center gap-1">
                          {r.subjects.length === 0 ? (
                            <span className="text-zinc-400">—</span>
                          ) : (
                            r.subjects.map((subj) => (
                              <span
                                key={subj.courseId}
                                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                                  isInactive
                                    ? "border-zinc-200 bg-zinc-200/60 text-zinc-500"
                                    : "border-[#1B365D]/20 bg-[#1B365D]/8 text-[#1B365D]"
                                }`}
                              >
                                {subj.title}
                              </span>
                            ))
                          )}
                          <button
                            type="button"
                            onClick={() => setSubjectModalRow(r)}
                            className="ml-1 rounded border border-zinc-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 hover:border-zinc-400 hover:text-zinc-900"
                            title="View or edit subjects & subject change history"
                          >
                            {canEditOpenSheet ? "Edit / History" : "History"}
                          </button>
                        </div>
                      </td>
                      <td className="px-3 py-2.5">{r.address || "—"}</td>
                      <td className="px-3 py-2.5">
                        <div>{r.remark || "—"}</div>
                        {isInactive && r.statusReason && (
                          <div className="mt-0.5 text-[10px] italic text-zinc-500">
                            Left{r.inactiveAt ? ` ${r.inactiveAt}` : ""}: {r.statusReason}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        {isInactive ? (
                          <span className="inline-flex items-center rounded-full bg-zinc-200 px-2.5 py-0.5 text-[10px] font-bold uppercase text-zinc-700">
                            Inactive
                          </span>
                        ) : isFrozen ? (
                          <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                            Frozen
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                            Active
                          </span>
                        )}
                      </td>
                      {(canEditOpenSheet || canManageInactiveOrImport) && (
                        <td className="px-3 py-2.5 text-right">
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            {canEditOpenSheet && (
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingRow({
                                    row: r,
                                    classId: r.classId || "",
                                    address: r.address || "",
                                    remark: r.remark || "",
                                    seatNo: r.seatNo != null ? String(r.seatNo) : "",
                                  })
                                }
                                className="rounded-lg border border-zinc-300 bg-white px-2 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50"
                              >
                                Edit Row
                              </button>
                            )}
                            {canManageInactiveOrImport && !isFrozen && (
                              <button
                                type="button"
                                onClick={() =>
                                  setInactiveTarget({
                                    row: r,
                                    mode: isInactive ? "reactivate" : "deactivate",
                                  })
                                }
                                className={`rounded-lg border px-2 py-1 text-[11px] font-medium ${
                                  isInactive
                                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                    : "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                                }`}
                              >
                                {isInactive ? "Reactivate" : "Mark Inactive"}
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Subject Chips & History Modal */}
      {subjectModalRow && (
        <SubjectChipsEditorModal
          academicYearId={academicYearId}
          row={subjectModalRow}
          catalog={sheet.subjectsCatalog}
          readOnly={!canEditOpenSheet}
          onClose={() => setSubjectModalRow(null)}
          onSaved={async () => {
            const targetName = subjectModalRow.studentName;
            setSubjectModalRow(null);
            setBanner(`Updated subjects & recorded history for ${targetName}.`);
            await loadSheet();
          }}
        />
      )}

      {/* Edit Row (Class, Address, Remark, Row No) Modal */}
      {editingRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveRowEdit}
            className="w-full max-w-md space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-zinc-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-zinc-900">Edit Sheet Row</h3>
                <p className="text-xs text-zinc-500">
                  {editingRow.row.studentName} ({editingRow.row.studentCode})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingRow(null)}
                className="rounded-lg border border-zinc-300 px-2.5 py-1 text-xs text-zinc-700 hover:bg-zinc-100"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="mb-1 block text-xs font-medium text-zinc-600">Class</label>
                <select
                  value={editingRow.classId}
                  onChange={(e) =>
                    setEditingRow((prev) =>
                      prev ? { ...prev, classId: e.target.value } : null,
                    )
                  }
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900"
                >
                  <option value="">Unassigned</option>
                  {sheet.classes
                    .filter((c) => !c.id.startsWith("unassigned:"))
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-600">
                  Row No (opt)
                </label>
                <input
                  type="number"
                  min={1}
                  value={editingRow.seatNo}
                  onChange={(e) =>
                    setEditingRow((prev) =>
                      prev ? { ...prev, seatNo: e.target.value } : null,
                    )
                  }
                  placeholder="Auto"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">Address</label>
              <input
                type="text"
                value={editingRow.address}
                onChange={(e) =>
                  setEditingRow((prev) =>
                    prev ? { ...prev, address: e.target.value } : null,
                  )
                }
                placeholder="e.g. Kamayut Township, Yangon"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">Remark</label>
              <textarea
                rows={2}
                value={editingRow.remark}
                onChange={(e) =>
                  setEditingRow((prev) =>
                    prev ? { ...prev, remark: e.target.value } : null,
                  )
                }
                placeholder="Sheet remark / note..."
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-zinc-200 pt-3">
              <button
                type="button"
                onClick={() => setEditingRow(null)}
                className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingRow}
                className="rounded-lg bg-[#1B365D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#152a4a] disabled:opacity-50"
              >
                {savingRow ? "Saving..." : "Save Row"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Mark Inactive / Reactivate Modal */}
      {inactiveTarget && (
        <InactiveStudentModal
          student={{
            id: inactiveTarget.row.studentId,
            uniqueCode: inactiveTarget.row.studentCode,
            name: inactiveTarget.row.studentName,
            accountStatus: inactiveTarget.row.status,
          }}
          mode={inactiveTarget.mode}
          saving={savingInactive}
          onClose={() => setInactiveTarget(null)}
          onSubmit={handleInactiveSubmit}
        />
      )}

      {/* Close Academic Year Confirm Modal (ACADEMIC_ADMIN only) */}
      {showCloseModal && (
        <CloseYearConfirmModal
          academicYearId={academicYearId}
          academicYearLabel={sheet.academicYear.label}
          onClose={() => setShowCloseModal(false)}
          onClosed={async () => {
            setShowCloseModal(false);
            setBanner(
              `Academic year "${sheet.academicYear.label}" closed and snapshotted (read-only).`,
            );
            await loadSheet();
            onYearChanged?.();
          }}
        />
      )}

      {/* Google Sheet Import Modal (ADMIN / SUPER_ADMIN only) */}
      {showImportModal && (
        <ImportSheetModal
          academicYearId={academicYearId}
          academicYearLabel={sheet.academicYear.label}
          classNames={sheet.classes
            .filter((c) => !c.id.startsWith("unassigned:"))
            .map((c) => c.title)}
          onClose={() => setShowImportModal(false)}
          onImported={async (msg) => {
            setShowImportModal(false);
            setBanner(msg);
            await loadSheet();
            onYearChanged?.();
          }}
        />
      )}
    </div>
  );
}

function TabPill({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-t-lg border px-3 py-1.5 text-xs font-semibold transition ${
        active
          ? "border-[#1B365D] bg-[#1B365D] text-white shadow-xs"
          : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100"
      }`}
    >
      {label}
    </button>
  );
}

function KpiBox({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: number | string;
  tone?: "default" | "emerald" | "amber" | "zinc";
}) {
  const cls =
    tone === "emerald"
      ? "border-emerald-200 bg-emerald-50/60 text-emerald-900"
      : tone === "amber"
        ? "border-amber-200 bg-amber-50/60 text-amber-900"
        : tone === "zinc"
          ? "border-zinc-200 bg-zinc-100/70 text-zinc-700"
          : "border-zinc-200 bg-white text-zinc-900";
  return (
    <div className={`rounded-xl border px-3.5 py-2.5 shadow-2xs ${cls}`}>
      <div className="text-[11px] font-medium opacity-75">{label}</div>
      <div className="mt-0.5 text-lg font-bold">{value}</div>
    </div>
  );
}
