"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { apiFetch } from "@/core/transport/api-client";
import type {
  NoticeSeverity,
  StudentNoticeCategory,
  StudentNoticeItem,
  StudentNoticeStatus,
} from "@/lib/sdk";

const ALLOWED_ROLES = new Set(["SUPER_ADMIN", "ADMIN", "STUDENT_SERVICE_ADMIN"]);

const SEVERITY_BADGE: Record<NoticeSeverity, string> = {
  INFO: "bg-sky-50 text-sky-700 border-sky-200",
  WARNING: "bg-amber-50 text-amber-700 border-amber-200",
  URGENT: "bg-[var(--hinthar-red-light)] text-[var(--hinthar-red)] border-red-200",
};

const STATUS_BADGE: Record<StudentNoticeStatus, string> = {
  SENT: "bg-blue-50 text-blue-700 border-blue-200",
  ACKNOWLEDGED: "bg-amber-50 text-amber-700 border-amber-200",
  RESOLVED: "bg-[var(--hinthar-green-light)] text-[var(--hinthar-green)] border-emerald-200",
};

export function StudentNoticePanel({
  studentId,
  studentName,
  parentName,
}: {
  studentId: number;
  studentName: string;
  parentName?: string | null;
}) {
  const { user } = useAuth();
  const canManage = ALLOWED_ROLES.has((user?.role || "").toUpperCase());

  const [notices, setNotices] = useState<StudentNoticeItem[]>([]);
  const [openForm, setOpenForm] = useState(false);
  const [category, setCategory] = useState<StudentNoticeCategory>("ATTENDANCE_WARNING");
  const [severity, setSeverity] = useState<NoticeSeverity>("WARNING");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!canManage || !studentId) return;
    let active = true;
    (async () => {
      const res = await apiFetch(`/api/communications/student-notices?studentId=${studentId}`);
      if (!active || !res.ok) return;
      const data = await res.json().catch(() => []);
      if (active) setNotices(Array.isArray(data) ? data : []);
    })();
    return () => {
      active = false;
    };
  }, [canManage, studentId]);

  if (!canManage) return null;

  const reload = async () => {
    const res = await apiFetch(`/api/communications/student-notices?studentId=${studentId}`);
    if (res.ok) {
      const data = await res.json().catch(() => []);
      setNotices(Array.isArray(data) ? data : []);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const res = await apiFetch("/api/communications/student-notices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          category,
          severity,
          title: title.trim(),
          message: message.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || "Failed to send notice.");
        return;
      }
      setTitle("");
      setMessage("");
      setOpenForm(false);
      await reload();
      setFeedback(
        data?.notifiedParent
          ? `Notice saved for ${studentName} and parent.`
          : `Notice saved for ${studentName} (no linked parent found).`
      );
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (id: string, status: StudentNoticeStatus) => {
    const res = await apiFetch(`/api/communications/student-notices/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) await reload();
  };

  return (
    <section className="rounded-none border border-slate-200 bg-white border-t-[3px] border-t-[var(--hinthar-gold)] p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Student Notices ({notices.length})
          </h2>
          <p className="text-xs text-slate-500">
            Sent notices always notify both the student and{" "}
            {parentName ? `parent (${parentName})` : "their linked parent"}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpenForm((v) => !v)}
          className="rounded-none bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
        >
          {openForm ? "Cancel" : "+ Send Notice"}
        </button>
      </div>

      {feedback && (
        <div className="mt-3 rounded-none border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] px-3 py-2 text-xs text-emerald-700">
          {feedback}
        </div>
      )}
      {error && (
        <div className="mt-3 rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {openForm && (
        <form onSubmit={handleSubmit} className="mt-4 space-y-3 rounded-none border border-slate-200 bg-slate-50 p-4">
          <div className="grid grid-cols-2 gap-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as StudentNoticeCategory)}
              className="rounded-none border border-slate-200 bg-white px-3 py-2 text-xs"
            >
              <option value="ATTENDANCE_WARNING">Attendance Warning</option>
              <option value="BEHAVIOR">Behavior</option>
              <option value="ACADEMIC">Academic</option>
              <option value="GENERAL">General</option>
            </select>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as NoticeSeverity)}
              className="rounded-none border border-slate-200 bg-white px-3 py-2 text-xs"
            >
              <option value="INFO">Info</option>
              <option value="WARNING">Warning</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Notice title..."
            className="w-full rounded-none border border-slate-200 bg-white px-3 py-2 text-sm"
          />
          <textarea
            required
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write the warning or important information..."
            className="w-full rounded-none border border-slate-200 bg-white px-3 py-2 text-sm"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-none bg-blue-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Notice (Student + Parent)"}
            </button>
          </div>
        </form>
      )}

      <div className="mt-4 space-y-2.5">
        {notices.length === 0 ? (
          <p className="text-xs text-slate-500">No notices sent to this student yet.</p>
        ) : (
          notices.map((n) => (
            <div key={n.id} className="rounded-none border border-slate-200 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${SEVERITY_BADGE[n.severity]}`}>
                    {n.severity}
                  </span>
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${STATUS_BADGE[n.status]}`}>
                    {n.status}
                  </span>
                  <span className="text-sm font-medium text-slate-900">{n.title}</span>
                </div>
                {n.status !== "RESOLVED" && (
                  <button
                    type="button"
                    onClick={() => updateStatus(n.id, "RESOLVED")}
                    className="rounded-none border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] px-2 py-0.5 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                  >
                    Mark Resolved
                  </button>
                )}
              </div>
              <p className="mt-1.5 whitespace-pre-wrap text-xs text-slate-700">{n.message}</p>
              <p className="mt-1.5 text-[11px] text-slate-400">
                {new Date(n.createdAt).toLocaleString()}
                {n.createdByName ? ` · ${n.createdByName}` : ""}
              </p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
