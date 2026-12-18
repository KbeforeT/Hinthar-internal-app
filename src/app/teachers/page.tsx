"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { ImportDrawer } from "@/components/ImportDrawer";
import { useBrowserSyncStore } from "@/components/BrowserSyncStoreProvider";

type TeacherLevelRateItem = {
  levelId: string;
  hourlyRate: number;
  level?: { id: string; levelCode?: string | null; title: string };
};

type TeacherItem = {
  id: string;
  teacherCode: string;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  specialty?: string | null;
  hourlyRate?: number | null;
  levelRates?: TeacherLevelRateItem[];
  status?: string;
};

const EMPTY_FORM = {
  teacherCode: "",
  fullName: "",
  email: "",
  phone: "",
  specialty: "",
  hourlyRate: "",
};

export default function TeachersPage() {
  const { enqueueRequest } = useBrowserSyncStore();
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  const fetchTeachers = useCallback(async () => {
    const res = await fetch("/api/teachers", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    return Array.isArray(data)
      ? data
      : Array.isArray(data?.teachers)
        ? data.teachers
        : Array.isArray(data?.results)
          ? data.results
          : [];
  }, []);

  const loadTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchTeachers();
      setTeachers(list);
    } finally {
      setLoading(false);
    }
  }, [fetchTeachers]);

  useEffect(() => {
    let active = true;
    void fetchTeachers().then((list) => {
      if (!active) return;
      setTeachers(list);
      setLoading(false);
    });
    const onSync = (e: Event) => {
      const entity = (e as CustomEvent<{ entity?: string }>).detail?.entity || "";
      if (entity === "teachers") {
        void loadTeachers();
      }
    };
    window.addEventListener("hinthar:sync", onSync);
    return () => {
      active = false;
      window.removeEventListener("hinthar:sync", onSync);
    };
  }, [fetchTeachers, loadTeachers]);

  const filteredTeachers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter((t) =>
      [t.teacherCode, t.fullName, t.specialty, t.phone, t.email]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [teachers, search]);

  function openCreateModal() {
    setError("");
    setBanner("");
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function startEdit(t: TeacherItem) {
    setError("");
    setBanner("");
    setEditingId(t.id);
    setForm({
      teacherCode: t.teacherCode || "",
      fullName: t.fullName || "",
      email: t.email || "",
      phone: t.phone || "",
      specialty: t.specialty || "",
      hourlyRate: t.hourlyRate != null ? String(t.hourlyRate) : "",
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBanner("");
    if (!form.fullName.trim()) {
      setError("Teacher full name is required.");
      return;
    }

    setSaving(true);
    try {
      const isEdit = editingId !== null;
      const url = isEdit
        ? `/api/teachers/${encodeURIComponent(editingId)}`
        : "/api/teachers";
      const payload = {
        teacherCode: form.teacherCode.trim() || undefined,
        fullName: form.fullName.trim(),
        name: form.fullName.trim(),
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        specialty: form.specialty.trim() || undefined,
        hourlyRate:
          form.hourlyRate.trim() !== ""
            ? Number(form.hourlyRate)
            : isEdit
              ? null
              : undefined,
      };
      enqueueRequest({
        url,
        method: isEdit ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });

      if (isEdit && editingId) {
        setTeachers((prev) =>
          prev.map((t) =>
            t.id === editingId
              ? {
                  ...t,
                  teacherCode: payload.teacherCode || t.teacherCode,
                  fullName: payload.fullName,
                  email: payload.email ?? null,
                  phone: payload.phone ?? null,
                  specialty: payload.specialty ?? null,
                  hourlyRate: payload.hourlyRate ?? null,
                }
              : t
          )
        );
      } else {
        setTeachers((prev) => [
          {
            id: `temp-${Date.now()}`,
            teacherCode: payload.teacherCode || "NEW",
            fullName: payload.fullName,
            email: payload.email ?? null,
            phone: payload.phone ?? null,
            specialty: payload.specialty ?? null,
            hourlyRate: payload.hourlyRate ?? null,
          },
          ...prev,
        ]);
      }

      setForm(EMPTY_FORM);
      setEditingId(null);
      setModalOpen(false);
      setBanner(
        `Teacher "${form.fullName.trim()}" ${isEdit ? "updated" : "created"} in browser (auto-saves on screen switch or refresh).`,
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete teacher "${name}"?`)) return;
    setError("");
    setBanner("");
    if (!id.startsWith("temp-")) {
      enqueueRequest({
        url: `/api/teachers/${encodeURIComponent(id)}`,
        method: "DELETE",
      });
    }
    setTeachers((prev) => prev.filter((t) => t.id !== id));
    setBanner(`Teacher "${name}" removed in browser (auto-saves on screen switch or refresh).`);
  }

  const inputClass =
    "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-zinc-900";

  return (
    <AdminShell title="Teachers">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search teachers..."
            aria-label="Search teachers"
            className="h-9 w-64 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-zinc-900"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="rounded-lg border border-[#2E4777] bg-white px-3.5 py-2 text-xs font-semibold text-[#2E4777] hover:bg-[#2E4777]/5 transition"
            >
              Import Excel / CSV
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-lg bg-[#2E4777] px-4 py-2 text-xs font-semibold text-white hover:bg-[#243960] transition"
            >
              + Create Teacher
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {banner && (
          <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {banner}
          </div>
        )}

        <div className="rounded-xl border border-zinc-200 bg-white text-zinc-900 overflow-x-auto">
          <table className="w-full text-left text-[13px] font-sans tabular-nums">
            <thead className="border-b border-zinc-200 text-[11px] font-medium tracking-[0.06em] uppercase text-zinc-600">
              <tr>
                <th className="px-4 py-3.5">Code</th>
                <th className="px-4 py-3.5">Name</th>
                <th className="px-4 py-3.5">Specialty</th>
                <th className="px-4 py-3.5">Hourly Rate</th>
                <th className="px-4 py-3.5">Phone</th>
                <th className="px-4 py-3.5">Email</th>
                <th className="px-4 py-3.5 text-right text-xs font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center font-mono text-zinc-500">
                    Loading teachers...
                  </td>
                </tr>
              ) : filteredTeachers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center font-mono text-zinc-500">
                    No teacher records found.
                  </td>
                </tr>
              ) : (
                filteredTeachers.map((t) => (
                  <tr
                    key={t.id}
                    className="border-b last:border-b-0 border-zinc-200/60 hover:bg-zinc-50/80 transition-colors"
                  >
                    <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">
                      {t.teacherCode || "-"}
                    </td>
                    <td className="px-4 py-3.5 font-medium">{t.fullName}</td>
                    <td className="px-4 py-3.5">{t.specialty || "-"}</td>
                    <td className="px-4 py-3.5 font-mono text-xs">
                      <div>{t.hourlyRate != null ? t.hourlyRate.toLocaleString() : "-"}</div>
                      {(t.levelRates?.length ?? 0) > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1 font-sans text-[11px] text-zinc-600">
                          {t.levelRates!.map((lr) => (
                            <span key={lr.levelId} className="rounded bg-zinc-100 px-1.5 py-0.5">
                              {lr.level?.title ?? lr.levelId}: {lr.hourlyRate.toLocaleString()}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">
                      {t.phone || "-"}
                    </td>
                    <td className="px-4 py-3.5">{t.email || "-"}</td>
                    <td className="px-4 py-3.5 text-right text-xs font-medium">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => startEdit(t)}
                          className="inline-flex items-center rounded border border-zinc-300 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(t.id, t.fullName)}
                          className="inline-flex items-center rounded border border-red-200 px-2.5 py-1 text-[11px] font-mono font-medium text-red-600 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
              onClick={() => setModalOpen(false)}
            />
            <div
              role="dialog"
              aria-modal="true"
              className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-zinc-200 bg-white p-6 text-zinc-900 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-zinc-200/60 pb-3">
                <div>
                  <h2 className="text-base font-bold">
                    {editingId !== null ? "Edit Teacher" : "Create Teacher"}
                  </h2>
                  <p className="text-xs font-mono uppercase text-zinc-500">Teachers</p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close modal"
                  className="h-8 w-8 flex items-center justify-center rounded-md border border-zinc-300 bg-white text-sm font-medium text-zinc-700 hover:bg-zinc-100"
                >
                  &times;
                </button>
              </div>

              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono mb-1 text-zinc-600">
                    Full Name *
                  </label>
                  <input
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono mb-1 text-zinc-600">
                    Teacher Code
                  </label>
                  <input
                    value={form.teacherCode}
                    onChange={(e) => setForm({ ...form, teacherCode: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono mb-1 text-zinc-600">
                    Email
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono mb-1 text-zinc-600">
                    Phone
                  </label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono mb-1 text-zinc-600">
                    Specialty / Subject Focus
                  </label>
                  <input
                    value={form.specialty}
                    onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono mb-1 text-zinc-600">
                    Hourly Rate
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    placeholder="e.g. 25000"
                    value={form.hourlyRate}
                    onChange={(e) => setForm({ ...form, hourlyRate: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-zinc-200">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm text-zinc-900 hover:bg-zinc-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-md bg-zinc-900 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white hover:bg-zinc-800 disabled:opacity-50"
                  >
                    {saving ? "Saving..." : editingId !== null ? "Save Teacher" : "+ Create Teacher"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <ImportDrawer
          open={importOpen}
          kind="TEACHERS"
          endpoint="/api/academics/import/teachers"
          title="Import Teachers"
          onClose={() => setImportOpen(false)}
          onImported={(_batchId, summary) => {
            setBanner(`Imported ${summary.create} created, ${summary.update} updated.`);
            void loadTeachers();
          }}
        />
      </div>
    </AdminShell>
  );
}
