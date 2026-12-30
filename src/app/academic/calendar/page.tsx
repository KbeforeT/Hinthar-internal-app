"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import { Drawer } from "@/components/Drawer";
import { ImportDrawer, type ImportDrawerKind } from "@/components/ImportDrawer";
import { ConfirmModal } from "@/components/confirm-modal";
import { useAuth } from "@/components/AuthProvider";
import { getStatusChipClass } from "@/constant/resources/status-badge";
import { schoolDate } from "@/lib/date-utils";

interface AcademicYearOpt {
  id: string;
  label: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  isClosed?: boolean;
}

interface CampusOpt {
  id: string;
  name: string;
}

interface CalendarEventItem {
  id: string;
  academicYearId: string;
  campusId: string | null;
  type: string;
  title: string;
  startDate: string;
  endDate: string;
  allDay: boolean;
  startTime: string | null;
  endTime: string | null;
  notes: string | null;
  sourceImportBatchId: string | null;
  sourceRow: number | null;
  academicYear?: { id: string; label: string; isClosed?: boolean };
  campus?: { id: string; name: string } | null;
  sourceImportBatch?: { id: string; fileName: string | null; kind: string } | null;
}

const EVENT_TYPES = ["HOLIDAY", "EXAM_PERIOD", "TERM_BREAK", "SCHOOL_EVENT", "MEETING", "OTHER"] as const;

const TYPE_CHIP_COLOR: Record<string, string> = {
  HOLIDAY: "bg-[var(--hinthar-red-light)] text-[var(--hinthar-red)] border-red-200",
  EXAM_PERIOD: "bg-amber-50 text-amber-800 border-amber-200",
  TERM_BREAK: "bg-sky-50 text-sky-700 border-sky-200",
  SCHOOL_EVENT: "bg-[var(--hinthar-green-light)] text-[var(--hinthar-green)] border-emerald-200",
  MEETING: "bg-zinc-100 text-zinc-700 border-zinc-200",
  OTHER: "bg-zinc-100 text-zinc-600 border-zinc-200",
};

export default function AcademicCalendarPage() {
  const { user } = useAuth();
  const role = (user?.role || "").toUpperCase();
  const canWrite = role === "SUPER_ADMIN" || role === "ADMIN" || role === "ACADEMIC_ADMIN";

  const [years, setYears] = useState<AcademicYearOpt[]>([]);
  const [campuses, setCampuses] = useState<CampusOpt[]>([]);
  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [loading, setLoading] = useState(false);

  const [yearId, setYearId] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [campusFilter, setCampusFilter] = useState("");
  const [viewMode, setViewMode] = useState<"month" | "agenda">("month");
  const [monthStr, setMonthStr] = useState(() => schoolDate().slice(0, 7));

  const [detailEvent, setDetailEvent] = useState<CalendarEventItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CalendarEventItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [banner, setBanner] = useState("");

  const [quickDate, setQuickDate] = useState(() => schoolDate());
  const [quickType, setQuickType] = useState("SCHOOL_EVENT");
  const [quickTitle, setQuickTitle] = useState("");

  const [form, setForm] = useState({
    academicYearId: "",
    campusId: "",
    type: "SCHOOL_EVENT",
    title: "",
    startDate: schoolDate(),
    endDate: schoolDate(),
    allDay: true,
    startTime: "09:00",
    endTime: "10:00",
    notes: "",
  });

  const [importTarget, setImportTarget] = useState<{
    kind: ImportDrawerKind;
    endpoint: string;
    title: string;
  } | null>(null);

  const loadMeta = useCallback(async () => {
    const [yRes, cRes] = await Promise.all([
      fetch("/api/academics/years", { cache: "no-store" }),
      fetch("/api/campuses", { cache: "no-store" }),
    ]);
    if (yRes.ok) {
      const yd = await yRes.json().catch(() => []);
      const yList: AcademicYearOpt[] = Array.isArray(yd) ? yd : [];
      setYears(yList);
      setYearId((prev) => prev || yList.find((y) => y.isCurrent)?.id || yList[0]?.id || "");
    }
    if (cRes.ok) {
      const cd = await cRes.json().catch(() => ({}));
      const cList: CampusOpt[] = Array.isArray(cd?.campuses) ? cd.campuses : Array.isArray(cd) ? cd : [];
      setCampuses(cList);
    }
  }, []);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (yearId) qs.set("academicYearId", yearId);
      if (typeFilter) qs.set("type", typeFilter);
      if (campusFilter) qs.set("campusId", campusFilter);
      const res = await fetch(`/api/academics/calendar/events?${qs.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json().catch(() => []);
        setEvents(Array.isArray(data) ? data : []);
      }
    } finally {
      setLoading(false);
    }
  }, [yearId, typeFilter, campusFilter]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadMeta();
    }, 0);
    return () => clearTimeout(t);
  }, [loadMeta]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadEvents();
    }, 0);
    return () => clearTimeout(t);
  }, [loadEvents]);

  const selectedYear = useMemo(() => years.find((y) => y.id === yearId) ?? null, [years, yearId]);
  const isYearClosed = Boolean(selectedYear?.isClosed);

  const monthDays = useMemo(() => {
    const [y, m] = monthStr.split("-").map(Number);
    if (!y || !m) return [];
    const first = new Date(Date.UTC(y, m - 1, 1));
    const startPad = (first.getUTCDay() + 6) % 7; // Mon=0..Sun=6
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const cells: Array<{ date: string | null; day: number | null }> = [];
    for (let i = 0; i < startPad; i++) cells.push({ date: null, day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ date: dateStr, day: d });
    }
    while (cells.length % 7 !== 0) cells.push({ date: null, day: null });
    return cells;
  }, [monthStr]);

  function openCreateDrawer(defaultDate?: string) {
    setEditingId(null);
    setErrorMsg("");
    setForm({
      academicYearId: yearId || years[0]?.id || "",
      campusId: campusFilter || "",
      type: "SCHOOL_EVENT",
      title: "",
      startDate: defaultDate || schoolDate(),
      endDate: defaultDate || schoolDate(),
      allDay: true,
      startTime: "09:00",
      endTime: "10:00",
      notes: "",
    });
    setFormOpen(true);
  }

  function openEditDrawer(ev: CalendarEventItem) {
    setDetailEvent(null);
    setEditingId(ev.id);
    setErrorMsg("");
    setForm({
      academicYearId: ev.academicYearId,
      campusId: ev.campusId || "",
      type: ev.type,
      title: ev.title,
      startDate: ev.startDate,
      endDate: ev.endDate,
      allDay: ev.allDay,
      startTime: ev.startTime || "09:00",
      endTime: ev.endTime || "10:00",
      notes: ev.notes || "",
    });
    setFormOpen(true);
  }

  async function handleQuickAdd(e: React.FormEvent) {
    e.preventDefault();
    const targetYearId = yearId || years[0]?.id || "";
    if (!targetYearId || !quickTitle.trim() || !quickDate) return;
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/academics/calendar/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          academicYearId: targetYearId,
          campusId: campusFilter || null,
          type: quickType,
          title: quickTitle.trim(),
          startDate: quickDate,
          endDate: quickDate,
          allDay: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.message || "Failed to add event.");
        return;
      }
      setQuickTitle("");
      setBanner("Event added.");
      await loadEvents();
    } finally {
      setSaving(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");
    try {
      const url = editingId
        ? `/api/academics/calendar/events/${encodeURIComponent(editingId)}`
        : "/api/academics/calendar/events";
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          campusId: form.campusId || null,
          startTime: form.allDay ? null : form.startTime,
          endTime: form.allDay ? null : form.endTime,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.message || "Failed to save event.");
        return;
      }
      setFormOpen(false);
      setBanner(editingId ? "Event updated." : "Event created.");
      await loadEvents();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/academics/calendar/events/${encodeURIComponent(deleteTarget.id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setDeleteTarget(null);
        setDetailEvent(null);
        setBanner("Event deleted.");
        await loadEvents();
      }
    } finally {
      setSaving(false);
    }
  }

  function shiftMonth(delta: number) {
    const [y, m] = monthStr.split("-").map(Number);
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    setMonthStr(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }

  return (
    <AdminShell title="Academic Calendar">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={yearId}
              onChange={(e) => setYearId(e.target.value)}
              aria-label="Academic Year"
              className="h-9 rounded-none border border-black/[0.1] bg-white px-3 text-xs font-medium"
            >
              <option value="">All Years</option>
              {years.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.label}
                </option>
              ))}
            </select>
            {selectedYear?.isClosed && (
              <span
                title="Academic year is closed; edits are disabled"
                className={getStatusChipClass("CLOSED")}
              >
                Closed
              </span>
            )}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Event Type"
              className="h-9 rounded-none border border-black/[0.1] bg-white px-3 text-xs font-medium"
            >
              <option value="">All Types</option>
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t.replace(/_/g, " ")}
                </option>
              ))}
            </select>
            <select
              value={campusFilter}
              onChange={(e) => setCampusFilter(e.target.value)}
              aria-label="Campus"
              className="h-9 rounded-none border border-black/[0.1] bg-white px-3 text-xs font-medium"
            >
              <option value="">All Campuses</option>
              {campuses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-none border border-black/[0.08] bg-zinc-100 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("month")}
                className={`h-8 rounded-none px-3 text-xs font-semibold ${viewMode === "month" ? "bg-white text-[var(--hinthar-text)] shadow-2xs" : "text-[var(--hinthar-muted)]"}`}
              >
                Month
              </button>
              <button
                type="button"
                onClick={() => setViewMode("agenda")}
                className={`h-8 rounded-none px-3 text-xs font-semibold ${viewMode === "agenda" ? "bg-white text-[var(--hinthar-text)] shadow-2xs" : "text-[var(--hinthar-muted)]"}`}
              >
                Agenda
              </button>
            </div>
            {canWrite && (
              <button
                type="button"
                disabled={isYearClosed}
                title={isYearClosed ? "Academic year is closed" : "Add Calendar Event"}
                onClick={() => openCreateDrawer()}
                className="h-9 rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--hinthar-navy-hover)] disabled:opacity-40"
              >
                + Event
              </button>
            )}
          </div>
        </div>

        {banner && (
          <div className="rounded-none border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] px-4 py-2 text-xs font-medium text-emerald-800">
            {banner}
          </div>
        )}
        {errorMsg && !formOpen && (
          <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-4 py-2 text-xs font-medium text-red-700">
            {errorMsg}
          </div>
        )}

        {canWrite && !isYearClosed && (
          <form
            onSubmit={(e) => void handleQuickAdd(e)}
            className="flex flex-wrap items-center gap-2 rounded-none border border-black/[0.08] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-3 shadow-2xs"
          >
            <input
              type="date"
              required
              value={quickDate}
              onChange={(e) => setQuickDate(e.target.value)}
              aria-label="Event date"
              className="h-9 rounded-none border border-black/[0.1] bg-[var(--hinthar-navy-light)]/60 px-3 text-xs font-medium text-[var(--hinthar-text)]"
            />
            <select
              value={quickType}
              onChange={(e) => setQuickType(e.target.value)}
              aria-label="Quick event type"
              className="h-9 rounded-none border border-black/[0.1] bg-[var(--hinthar-navy-light)]/60 px-3 text-xs font-medium text-[var(--hinthar-text)]"
            >
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t.replace(/_/g, " ")}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="Event title for date"
              aria-label="Event title"
              className="h-9 min-w-[200px] flex-1 rounded-none border border-black/[0.1] bg-white px-3 text-xs text-[var(--hinthar-text)] outline-none"
            />
            <button
              type="submit"
              disabled={saving || !quickTitle.trim()}
              className="h-9 rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-4 text-xs font-semibold text-white hover:bg-[var(--hinthar-navy-hover)] disabled:opacity-40"
            >
              Add
            </button>
          </form>
        )}

        {viewMode === "month" ? (
          <div className="rounded-none border border-black/[0.08] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="h-8 rounded-none border border-black/[0.1] px-3 text-xs font-semibold"
              >
                &larr;
              </button>
              <span className="text-sm font-semibold text-[var(--hinthar-text)]">{monthStr}</span>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="h-8 rounded-none border border-black/[0.1] px-3 text-xs font-semibold"
              >
                &rarr;
              </button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[var(--hinthar-muted)]">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {monthDays.map((cell, idx) => {
                if (!cell.date) {
                  return <div key={idx} className="min-h-[84px] rounded-none bg-[var(--hinthar-navy-light)]/50" />;
                }
                const dayEvents = events.filter(
                  (ev) => ev.startDate <= cell.date! && ev.endDate >= cell.date!,
                );
                return (
                  <div
                    key={cell.date}
                    onClick={() => {
                      if (canWrite && !isYearClosed) {
                        setQuickDate(cell.date!);
                        if (dayEvents.length === 0) {
                          openCreateDrawer(cell.date!);
                        }
                      }
                    }}
                    className="min-h-[84px] rounded-none border border-black/[0.06] bg-white p-1.5 text-left hover:border-[var(--hinthar-navy)]/30 transition"
                  >
                    <div className="text-[11px] font-semibold text-[var(--hinthar-muted)]">{cell.day}</div>
                    <div className="mt-1 space-y-1">
                      {dayEvents.slice(0, 3).map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDetailEvent(ev);
                          }}
                          className={`block w-full truncate rounded-none border px-1.5 py-0.5 text-left text-[10px] font-semibold ${TYPE_CHIP_COLOR[ev.type] || TYPE_CHIP_COLOR.OTHER}`}
                        >
                          {ev.title}
                        </button>
                      ))}
                      {dayEvents.length > 3 && (
                        <div className="text-[10px] text-[var(--hinthar-muted)]">+{dayEvents.length - 3}</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-none border border-black/[0.08] bg-white border-t-[3px] border-t-[var(--hinthar-gold)] shadow-2xs">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-black/[0.06] bg-[var(--hinthar-navy-light)] text-[11px] font-semibold text-[var(--hinthar-muted)]">
                <tr>
                  <th className="px-4 py-3">Dates</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Campus</th>
                  <th className="px-4 py-3">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[var(--hinthar-muted)]">
                      Loading calendar events...
                    </td>
                  </tr>
                ) : events.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[var(--hinthar-muted)]">
                      No calendar events in this view.
                    </td>
                  </tr>
                ) : (
                  events.map((ev) => (
                    <tr
                      key={ev.id}
                      onClick={() => setDetailEvent(ev)}
                      className="cursor-pointer hover:bg-black/[0.015]"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px]">
                        {ev.startDate === ev.endDate ? ev.startDate : `${ev.startDate} -> ${ev.endDate}`}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${TYPE_CHIP_COLOR[ev.type] || TYPE_CHIP_COLOR.OTHER}`}>
                          {ev.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-[var(--hinthar-text)]">{ev.title}</td>
                      <td className="px-4 py-3 text-[var(--hinthar-muted)]">{ev.campus?.name || "All"}</td>
                      <td className="px-4 py-3 text-[var(--hinthar-muted)]">
                        {ev.sourceImportBatch ? `Import #${ev.sourceRow ?? "?"}` : "Manual"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Drawer
        open={Boolean(detailEvent)}
        onClose={() => setDetailEvent(null)}
        title={detailEvent?.title || "Event Detail"}
        badge={detailEvent ? <span className={getStatusChipClass(detailEvent.type)}>{detailEvent.type}</span> : undefined}
        footer={
          detailEvent ? (
            <>
              {canWrite && !detailEvent.academicYear?.isClosed && (
                <>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(detailEvent)}
                    className="h-9 rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-3 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditDrawer(detailEvent)}
                    className="h-9 rounded-none border border-black/[0.1] bg-white px-3.5 text-xs font-semibold text-[var(--hinthar-text)]"
                  >
                    Edit
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setDetailEvent(null)}
                className="h-9 rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-4 text-xs font-semibold text-white"
              >
                Close
              </button>
            </>
          ) : undefined
        }
      >
        {detailEvent && (
          <div className="space-y-3 text-xs">
            <div>
              <span className="font-semibold text-[var(--hinthar-muted)]">Dates: </span>
              <span>{detailEvent.startDate} to {detailEvent.endDate}</span>
            </div>
            <div>
              <span className="font-semibold text-[var(--hinthar-muted)]">Time: </span>
              <span>{detailEvent.allDay ? "All day" : `${detailEvent.startTime || ""} - ${detailEvent.endTime || ""}`}</span>
            </div>
            <div>
              <span className="font-semibold text-[var(--hinthar-muted)]">Academic Year: </span>
              <span>{detailEvent.academicYear?.label || "-"}</span>
            </div>
            <div>
              <span className="font-semibold text-[var(--hinthar-muted)]">Campus: </span>
              <span>{detailEvent.campus?.name || "All Campuses"}</span>
            </div>
            {detailEvent.notes && (
              <div>
                <span className="font-semibold text-[var(--hinthar-muted)]">Notes: </span>
                <span>{detailEvent.notes}</span>
              </div>
            )}
            {detailEvent.sourceImportBatch && (
              <div>
                <span className="font-semibold text-[var(--hinthar-muted)]">Source: </span>
                <span className="text-[var(--hinthar-muted)]">
                  {detailEvent.sourceImportBatch.fileName || detailEvent.sourceImportBatch.id} (Row {detailEvent.sourceRow ?? "?"}) · Data Imports (Planned)
                </span>
              </div>
            )}
          </div>
        )}
      </Drawer>

      <Drawer
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? "Edit Calendar Event" : "Add Calendar Event"}
        dirty={Boolean(form.title)}
        footer={
          <>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="h-9 rounded-none border border-black/[0.08] bg-white px-4 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="cal-event-form"
              disabled={saving}
              className="h-9 rounded-none bg-[var(--hinthar-navy)] border border-[var(--hinthar-gold)] px-4 text-xs font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </>
        }
      >
        <form id="cal-event-form" onSubmit={(e) => void handleSave(e)} className="space-y-3 text-xs">
          {errorMsg && (
            <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-3 py-2 text-red-700">{errorMsg}</div>
          )}
          <div>
            <label className="mb-1 block font-semibold">Academic Year</label>
            <select
              required
              disabled={Boolean(editingId)}
              value={form.academicYearId}
              onChange={(e) => setForm({ ...form, academicYearId: e.target.value })}
              className="h-9 w-full rounded-none border border-black/[0.1] bg-white px-3"
            >
              {years.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Title</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="h-9 w-full rounded-none border border-black/[0.1] px-3"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Type</label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="h-9 w-full rounded-none border border-black/[0.1] bg-white px-3"
            >
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block font-semibold">Start Date</label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="h-9 w-full rounded-none border border-black/[0.1] px-3"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">End Date</label>
              <input
                type="date"
                required
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="h-9 w-full rounded-none border border-black/[0.1] px-3"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={form.allDay}
              onChange={(e) => setForm({ ...form, allDay: e.target.checked })}
            />
            All day
          </label>
          {!form.allDay && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block font-semibold">Start Time</label>
                <input
                  type="time"
                  value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                  className="h-9 w-full rounded-none border border-black/[0.1] px-3"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">End Time</label>
                <input
                  type="time"
                  value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                  className="h-9 w-full rounded-none border border-black/[0.1] px-3"
                />
              </div>
            </div>
          )}
          <div>
            <label className="mb-1 block font-semibold">Notes</label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full rounded-none border border-black/[0.1] p-2.5"
            />
          </div>
        </form>
      </Drawer>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Calendar Event?"
        description={deleteTarget ? `Soft-delete "${deleteTarget.title}" (${deleteTarget.startDate})?` : ""}
        confirmLabel="Delete"
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />

      {importTarget && (
        <ImportDrawer
          open={Boolean(importTarget)}
          kind={importTarget.kind}
          endpoint={importTarget.endpoint}
          title={importTarget.title}
          academicYearId={yearId || undefined}
          onClose={() => setImportTarget(null)}
          onImported={() => {
            void loadEvents();
          }}
        />
      )}
    </AdminShell>
  );
}
