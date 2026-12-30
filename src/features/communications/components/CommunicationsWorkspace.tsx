"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { ConfirmModal } from "@/components/confirm-modal";
import { apiFetch } from "@/core/transport/api-client";
import type {
  AnnouncementAudience,
  AnnouncementCategory,
  AnnouncementItem,
  NoticeSeverity,
  StudentNoticeCategory,
  StudentNoticeItem,
  StudentNoticeStatus,
} from "@/lib/sdk";

type OptionItem = { id: string; title: string; classCode?: string };
type StudentOption = { id: number; uniqueCode: string; name: string; className?: string | null; isFrozen?: boolean };

const SEVERITY_BADGE: Record<NoticeSeverity, string> = {
  INFO: "bg-sky-50 text-sky-700 border-sky-200",
  WARNING: "bg-amber-50 text-amber-700 border-amber-200",
  URGENT: "bg-[var(--hinthar-red-light)] text-[var(--hinthar-red)] border-red-200",
};

const NOTICE_STATUS_BADGE: Record<StudentNoticeStatus, string> = {
  SENT: "bg-blue-50 text-blue-700 border-blue-200",
  ACKNOWLEDGED: "bg-amber-50 text-amber-700 border-amber-200",
  RESOLVED: "bg-[var(--hinthar-green-light)] text-[var(--hinthar-green)] border-emerald-200",
};

const CATEGORY_LABEL: Record<string, string> = {
  EVENT: "Event",
  EXAM: "Exam",
  HOLIDAY: "Holiday",
  GENERAL: "General",
  ATTENDANCE_WARNING: "Attendance Warning",
  BEHAVIOR: "Behavior",
  ACADEMIC: "Academic",
};

const ALLOWED_ROLES = new Set(["SUPER_ADMIN", "ADMIN", "STUDENT_SERVICE_ADMIN"]);

export function CommunicationsWorkspace() {
  const { user } = useAuth();
  const role = (user?.role || "").toUpperCase();
  const canManage = ALLOWED_ROLES.has(role);

  const [tab, setTab] = useState<"announcements" | "notices">("announcements");
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [notices, setNotices] = useState<StudentNoticeItem[]>([]);
  const [levels, setLevels] = useState<OptionItem[]>([]);
  const [classes, setClasses] = useState<OptionItem[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Announcement form
  const [aTitle, setATitle] = useState("");
  const [aBody, setABody] = useState("");
  const [aCategory, setACategory] = useState<AnnouncementCategory>("EVENT");
  const [aAudience, setAAudience] = useState<AnnouncementAudience>("ALL_CAMPUS");
  const [aLevelId, setALevelId] = useState("");
  const [aClassId, setAClassId] = useState("");
  const [aEventDate, setAEventDate] = useState("");
  const [aRoles, setARoles] = useState<string[]>(["STUDENT", "PARENT"]);
  const [aSubmitting, setASubmitting] = useState(false);

  // Student notice form
  const [nStudentId, setNStudentId] = useState("");
  const [nStudentQuery, setNStudentQuery] = useState("");
  const [nStudentMenuOpen, setNStudentMenuOpen] = useState(false);
  const [nCategory, setNCategory] = useState<StudentNoticeCategory>("ATTENDANCE_WARNING");
  const [nSeverity, setNSeverity] = useState<NoticeSeverity>("WARNING");
  const [nTitle, setNTitle] = useState("");
  const [nMessage, setNMessage] = useState("");
  const [nSubmitting, setNSubmitting] = useState(false);
  const [nFilterStatus, setNFilterStatus] = useState<"ALL" | StudentNoticeStatus>("ALL");

  // Confirm dialogs
  const [publishTarget, setPublishTarget] = useState<AnnouncementItem | null>(null);
  const [deleteAnnouncementTarget, setDeleteAnnouncementTarget] = useState<AnnouncementItem | null>(null);
  const [deleteNoticeTarget, setDeleteNoticeTarget] = useState<StudentNoticeItem | null>(null);

  useEffect(() => {
    if (!canManage) {
      return;
    }
    let active = true;
    (async () => {
      try {
        const [aRes, nRes, lRes, cRes, sRes] = await Promise.all([
          apiFetch("/api/communications/announcements"),
          apiFetch("/api/communications/student-notices"),
          apiFetch("/api/levels"),
          apiFetch("/api/classes"),
          apiFetch("/api/students"),
        ]);
        if (!active) return;
        const [aData, nData, lData, cData, sData] = await Promise.all([
          aRes.json().catch(() => []),
          nRes.json().catch(() => []),
          lRes.json().catch(() => []),
          cRes.json().catch(() => []),
          sRes.json().catch(() => []),
        ]);
        if (!active) return;
        if (!aRes.ok) {
          setError(aData?.message || "Failed to load announcements.");
        } else {
          setAnnouncements(Array.isArray(aData) ? aData : []);
        }
        if (nRes.ok) setNotices(Array.isArray(nData) ? nData : []);
        if (lRes.ok) {
          const levelRows = Array.isArray(lData) ? lData : Array.isArray(lData?.levels) ? lData.levels : [];
          setLevels(levelRows);
        }
        if (cRes.ok) {
          const classRows = Array.isArray(cData) ? cData : Array.isArray(cData?.classes) ? cData.classes : [];
          setClasses(classRows);
        }
        if (sRes.ok) {
          const rows = Array.isArray(sData)
            ? sData
            : Array.isArray(sData?.students)
              ? sData.students
              : Array.isArray(sData?.results)
                ? sData.results
                : [];
          const activeStudents = (rows as StudentOption[])
            .filter((s) => !s.isFrozen)
            .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
          setStudents(activeStudents);
        }
      } catch {
        if (active) setError("Could not connect to server.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [canManage]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const refreshAnnouncements = async () => {
    const res = await apiFetch("/api/communications/announcements");
    if (res.ok) {
      const data = await res.json().catch(() => []);
      setAnnouncements(Array.isArray(data) ? data : []);
    }
  };

  const refreshNotices = async () => {
    const res = await apiFetch("/api/communications/student-notices");
    if (res.ok) {
      const data = await res.json().catch(() => []);
      setNotices(Array.isArray(data) ? data : []);
    }
  };

  const toggleRole = (target: string) => {
    setARoles((prev) => {
      if (prev.includes(target)) {
        return prev.length > 1 ? prev.filter((r) => r !== target) : prev;
      }
      return [...prev, target];
    });
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aTitle.trim() || !aBody.trim()) return;
    setASubmitting(true);
    setError(null);
    try {
      const res = await apiFetch("/api/communications/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: aTitle.trim(),
          body: aBody.trim(),
          category: aCategory,
          audienceType: aAudience,
          levelId: aAudience === "LEVEL" ? aLevelId || undefined : undefined,
          classId: aAudience === "CLASS" ? aClassId || undefined : undefined,
          targetRoles: aRoles,
          eventDate: aEventDate.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || "Failed to save draft.");
        return;
      }
      setATitle("");
      setABody("");
      setAEventDate("");
      setALevelId("");
      setAClassId("");
      await refreshAnnouncements();
      showToast("Draft announcement saved. Click Publish when ready.");
    } finally {
      setASubmitting(false);
    }
  };

  const handlePublish = async () => {
    if (!publishTarget) return;
    const id = publishTarget.id;
    setPublishTarget(null);
    setError(null);
    const res = await apiFetch(`/api/communications/announcements/${encodeURIComponent(id)}/publish`, {
      method: "POST",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data?.message || "Failed to publish announcement.");
      return;
    }
    await refreshAnnouncements();
    showToast(`Published! Saved ${data?.notifiedCount ?? 0} in-app notification(s).`);
  };

  const handleDeleteAnnouncement = async () => {
    if (!deleteAnnouncementTarget) return;
    const id = deleteAnnouncementTarget.id;
    setDeleteAnnouncementTarget(null);
    const res = await apiFetch(`/api/communications/announcements/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      setError("Failed to archive announcement.");
      return;
    }
    await refreshAnnouncements();
    showToast("Announcement archived.");
  };

  const handleCreateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nStudentId || !nTitle.trim() || !nMessage.trim()) return;
    setNSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch("/api/communications/student-notices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: Number(nStudentId),
          category: nCategory,
          severity: nSeverity,
          title: nTitle.trim(),
          message: nMessage.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || "Failed to send notice.");
        return;
      }
      setNTitle("");
      setNMessage("");
      setNStudentId("");
      setNStudentQuery("");
      setNStudentMenuOpen(false);
      await refreshNotices();
      showToast(
        data?.notifiedParent
          ? "Notice saved for BOTH Student and linked Parent."
          : "Notice saved for Student (no linked Parent found yet)."
      );
    } finally {
      setNSubmitting(false);
    }
  };

  const handleNoticeStatus = async (id: string, status: StudentNoticeStatus) => {
    const res = await apiFetch(`/api/communications/student-notices/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      setError("Failed to update notice status.");
      return;
    }
    await refreshNotices();
    showToast(`Notice marked as ${status}.`);
  };

  const handleDeleteNotice = async () => {
    if (!deleteNoticeTarget) return;
    const id = deleteNoticeTarget.id;
    setDeleteNoticeTarget(null);
    const res = await apiFetch(`/api/communications/student-notices/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      setError("Failed to archive notice.");
      return;
    }
    await refreshNotices();
    showToast("Notice archived.");
  };

  const filteredStudents = useMemo(() => {
    const q = nStudentQuery.trim().toLowerCase();
    if (!q) return students.slice(0, 30);
    return students
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.uniqueCode.toLowerCase().includes(q) ||
          (s.className || "").toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [students, nStudentQuery]);

  const filteredNotices = useMemo(() => {
    if (nFilterStatus === "ALL") return notices;
    return notices.filter((n) => n.status === nFilterStatus);
  }, [notices, nFilterStatus]);

  if (!canManage) {
    return (
      <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] p-6 text-sm text-red-700">
        Only <strong>Student Service Admin</strong>, <strong>Admin</strong>, and <strong>Super Admin</strong> can manage announcements and student notices.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Notices &amp; Events
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Broadcast school announcements or send direct notices to a student and their parent. Saved in the system until mobile push is active.
          </p>
        </div>
        <div className="inline-flex rounded-none border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setTab("announcements")}
            className={`rounded-none px-4 py-1.5 text-sm font-medium transition ${
              tab === "announcements"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Announcements &amp; Events ({announcements.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("notices")}
            className={`rounded-none px-4 py-1.5 text-sm font-medium transition ${
              tab === "notices"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Student Notices ({notices.length})
          </button>
        </div>
      </div>

      {toast && (
        <div className="rounded-none border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] px-4 py-3 text-sm text-emerald-800">
          {toast}
        </div>
      )}
      {error && (
        <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {tab === "announcements" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Create Draft Form */}
          <form
            onSubmit={handleCreateAnnouncement}
            className="space-y-4 rounded-none border border-slate-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-sm lg:col-span-5"
          >
            <h2 className="text-base font-semibold text-slate-900">New Announcement / Event</h2>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Title</label>
              <input
                type="text"
                required
                value={aTitle}
                onChange={(e) => setATitle(e.target.value)}
                placeholder="e.g. Term 2 Exam Timetable Released"
                className="w-full rounded-none border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Category</label>
                <select
                  value={aCategory}
                  onChange={(e) => setACategory(e.target.value as AnnouncementCategory)}
                  className="w-full rounded-none border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="EVENT">Event</option>
                  <option value="EXAM">Exam</option>
                  <option value="HOLIDAY">Holiday</option>
                  <option value="GENERAL">General</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Event Date (optional)
                </label>
                <input
                  type="date"
                  value={aEventDate}
                  onChange={(e) => setAEventDate(e.target.value)}
                  className="w-full rounded-none border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Audience</label>
              <select
                value={aAudience}
                onChange={(e) => setAAudience(e.target.value as AnnouncementAudience)}
                className="w-full rounded-none border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="ALL_CAMPUS">All Campuses / Whole School</option>
                <option value="LEVEL">Specific Level</option>
                <option value="CLASS">Specific Class</option>
              </select>
            </div>

            {aAudience === "LEVEL" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Select Level</label>
                <select
                  required
                  value={aLevelId}
                  onChange={(e) => setALevelId(e.target.value)}
                  className="w-full rounded-none border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="">-- Choose level --</option>
                  {levels.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {aAudience === "CLASS" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Select Class</label>
                <select
                  required
                  value={aClassId}
                  onChange={(e) => setAClassId(e.target.value)}
                  className="w-full rounded-none border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="">-- Choose class --</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} {c.classCode ? `(${c.classCode})` : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <span className="mb-1.5 block text-xs font-medium text-slate-600">Notify Roles</span>
              <div className="flex flex-wrap gap-2">
                {["STUDENT", "PARENT", "TEACHER"].map((target) => (
                  <button
                    key={target}
                    type="button"
                    onClick={() => toggleRole(target)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                      aRoles.includes(target)
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {target.charAt(0) + target.slice(1).toLowerCase()}s
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Message</label>
              <textarea
                required
                rows={4}
                value={aBody}
                onChange={(e) => setABody(e.target.value)}
                placeholder="Write the announcement details..."
                className="w-full rounded-none border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={aSubmitting}
              className="w-full rounded-none bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              {aSubmitting ? "Saving..." : "Save as Draft"}
            </button>
          </form>

          {/* List */}
          <div className="space-y-3 lg:col-span-7">
            {loading ? (
              <div className="rounded-none border border-slate-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-6 text-sm text-slate-500">
                Loading announcements...
              </div>
            ) : announcements.length === 0 ? (
              <div className="rounded-none border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                No announcements yet. Create your first draft on the left.
              </div>
            ) : (
              announcements.map((item) => (
                <div
                  key={item.id}
                  className="rounded-none border border-slate-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                            item.status === "PUBLISHED"
                              ? "border-emerald-200 bg-[var(--hinthar-green-light)] text-[var(--hinthar-green)]"
                              : "border-amber-200 bg-amber-50 text-amber-700"
                          }`}
                        >
                          {item.status}
                        </span>
                        <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {CATEGORY_LABEL[item.category] || item.category}
                        </span>
                        <span className="text-xs text-slate-500">
                          {item.audienceType === "ALL_CAMPUS"
                            ? "All Campus"
                            : item.audienceType === "LEVEL"
                            ? item.level?.title || "Level"
                            : item.classGroup?.title || "Class"}
                        </span>
                      </div>
                      <h3 className="mt-2 text-base font-semibold text-slate-900">{item.title}</h3>
                    </div>

                    <div className="flex items-center gap-2">
                      {item.status === "DRAFT" && (
                        <button
                          type="button"
                          onClick={() => setPublishTarget(item)}
                          className="rounded-none bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                        >
                          Publish
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleteAnnouncementTarget(item)}
                        className="rounded-none border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        Archive
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{item.body}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span>To: {item.targetRoles.join(", ")}</span>
                    {item.eventDate && <span>Event Date: {item.eventDate}</span>}
                    {item.publishedAt && (
                      <span>Published: {new Date(item.publishedAt).toLocaleString()}</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Send Student Notice Form */}
          <form
            onSubmit={handleCreateNotice}
            className="space-y-4 rounded-none border border-slate-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-sm lg:col-span-5"
          >
            <div>
              <h2 className="text-base font-semibold text-slate-900">Send Student Notice</h2>
              <p className="mt-1 rounded-none border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-800">
                Always notifies <strong>both the Student and their linked Parent</strong>.
              </p>
            </div>

            <div className="relative">
              <label className="mb-1 block text-xs font-medium text-slate-600">Student</label>
              <div className="relative">
                <input
                  type="text"
                  required={!nStudentId}
                  value={nStudentQuery}
                  onFocus={() => setNStudentMenuOpen(true)}
                  onBlur={() => setTimeout(() => setNStudentMenuOpen(false), 150)}
                  onChange={(e) => {
                    setNStudentQuery(e.target.value);
                    setNStudentId("");
                    setNStudentMenuOpen(true);
                  }}
                  placeholder="Type name, ID (e.g. HTL-003), or class..."
                  className="w-full rounded-none border border-slate-200 px-3 py-2 pr-8 text-sm focus:border-blue-500 focus:outline-none"
                />
                {nStudentQuery && (
                  <button
                    type="button"
                    aria-label="Clear selected student"
                    onClick={() => {
                      setNStudentId("");
                      setNStudentQuery("");
                      setNStudentMenuOpen(true);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-700"
                  >
                    ✕
                  </button>
                )}
              </div>
              {nStudentId && (
                <p className="mt-1 text-[11px] text-emerald-700">Selected ✓</p>
              )}
              {nStudentMenuOpen && (
                <div className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-none border border-slate-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] py-1 shadow-lg">
                  {filteredStudents.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-slate-500">
                      No matching student found.
                    </div>
                  ) : (
                    filteredStudents.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setNStudentId(String(s.id));
                          setNStudentQuery(
                            `${s.name} (${s.uniqueCode})${s.className ? ` · ${s.className}` : ""}`
                          );
                          setNStudentMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-blue-50 ${
                          nStudentId === String(s.id) ? "bg-blue-50 font-medium text-blue-700" : "text-slate-800"
                        }`}
                      >
                        <span className="truncate">{s.name}</span>
                        <span className="ml-2 shrink-0 text-xs text-slate-500">
                          {s.uniqueCode}
                          {s.className ? ` · ${s.className}` : ""}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Category</label>
                <select
                  value={nCategory}
                  onChange={(e) => setNCategory(e.target.value as StudentNoticeCategory)}
                  className="w-full rounded-none border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="ATTENDANCE_WARNING">Attendance Warning</option>
                  <option value="BEHAVIOR">Behavior</option>
                  <option value="ACADEMIC">Academic</option>
                  <option value="GENERAL">General</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Severity</label>
                <select
                  value={nSeverity}
                  onChange={(e) => setNSeverity(e.target.value as NoticeSeverity)}
                  className="w-full rounded-none border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="INFO">Info</option>
                  <option value="WARNING">Warning</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Subject / Title</label>
              <input
                type="text"
                required
                value={nTitle}
                onChange={(e) => setNTitle(e.target.value)}
                placeholder="e.g. Repeated Absenteeism Warning"
                className="w-full rounded-none border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Message</label>
              <textarea
                required
                rows={4}
                value={nMessage}
                onChange={(e) => setNMessage(e.target.value)}
                placeholder="Explain the issue or what the student & parent need to know..."
                className="w-full rounded-none border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={nSubmitting}
              className="w-full rounded-none bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              {nSubmitting ? "Sending..." : "Save Notice (Student + Parent)"}
            </button>
          </form>

          {/* Notices List */}
          <div className="space-y-3 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              {(["ALL", "SENT", "ACKNOWLEDGED", "RESOLVED"] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setNFilterStatus(status)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    nFilterStatus === status
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="rounded-none border border-slate-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-6 text-sm text-slate-500">
                Loading notices...
              </div>
            ) : filteredNotices.length === 0 ? (
              <div className="rounded-none border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                No student notices found.
              </div>
            ) : (
              filteredNotices.map((n) => (
                <div
                  key={n.id}
                  className="rounded-none border border-slate-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${SEVERITY_BADGE[n.severity]}`}
                        >
                          {n.severity}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${NOTICE_STATUS_BADGE[n.status]}`}
                        >
                          {n.status}
                        </span>
                        <span className="text-xs text-slate-500">
                          {CATEGORY_LABEL[n.category] || n.category}
                        </span>
                      </div>
                      <h3 className="mt-2 text-base font-semibold text-slate-900">{n.title}</h3>
                      {n.student && (
                        <div className="mt-0.5 text-xs text-slate-600">
                          Student:{" "}
                          <Link
                            href={`/students/${n.student.id}`}
                            className="font-medium text-blue-600 hover:underline"
                          >
                            {n.student.name} ({n.student.uniqueCode})
                          </Link>
                          {n.student.parent ? (
                            <span className="ml-2 text-slate-500">
                              · Parent: {n.student.parent.name}
                            </span>
                          ) : (
                            <span className="ml-2 text-amber-600">· No linked parent</span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {n.status === "SENT" && (
                        <button
                          type="button"
                          onClick={() => handleNoticeStatus(n.id, "ACKNOWLEDGED")}
                          className="rounded-none border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 hover:bg-amber-100"
                        >
                          Acknowledge
                        </button>
                      )}
                      {n.status !== "RESOLVED" && (
                        <button
                          type="button"
                          onClick={() => handleNoticeStatus(n.id, "RESOLVED")}
                          className="rounded-none border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                        >
                          Resolve
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setDeleteNoticeTarget(n)}
                        className="rounded-none border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        Archive
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{n.message}</p>
                  <div className="mt-3 text-xs text-slate-400">
                    Sent {new Date(n.createdAt).toLocaleString()}
                    {n.createdByName ? ` by ${n.createdByName}` : ""}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(publishTarget)}
        title="Publish Announcement?"
        description={
          publishTarget
            ? `Publish "${publishTarget.title}" and create in-app notifications for matching recipients?`
            : ""
        }
        confirmLabel="Publish Now"
        onConfirm={handlePublish}
        onCancel={() => setPublishTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deleteAnnouncementTarget)}
        title="Archive Announcement?"
        description="This hides the announcement from the active list while keeping its record safely in the database."
        confirmLabel="Archive"
        onConfirm={handleDeleteAnnouncement}
        onCancel={() => setDeleteAnnouncementTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deleteNoticeTarget)}
        title="Archive Student Notice?"
        description="This hides the notice from the active list while keeping its record safely in the database."
        confirmLabel="Archive"
        onConfirm={handleDeleteNotice}
        onCancel={() => setDeleteNoticeTarget(null)}
      />
    </div>
  );
}
