"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { useBrowserSyncStore } from "@/components/BrowserSyncStoreProvider";

type StudentOption = {
  id: number;
  uniqueCode: string;
  name: string;
  className?: string | null;
  parentId?: string | null;
  parent?: {
    parentCode: string;
    name: string;
  } | null;
};

type ParentItem = {
  id: string;
  parentCode: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  accountStatus: string;
  students: {
    id: number;
    uniqueCode: string;
    name: string;
    className?: string | null;
  }[];
};

export default function ParentsPage() {
  const { enqueueRequest } = useBrowserSyncStore();
  const [createOpen, setCreateOpen] = useState(false);
  const [parents, setParents] = useState<ParentItem[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [search, setSearch] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    parentCode: "",
    name: "",
    phone: "",
    email: "",
    studentIds: [] as number[],
  });

  async function loadData() {
    const res = await fetch("/api/parents", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    setParents(Array.isArray(data.parents) ? data.parents : []);
    if (Array.isArray(data.meta?.students)) {
      setStudents(data.meta.students);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  function addSelectedStudent() {
    const numId = Number(selectedStudentId);
    if (!numId) return;
    setForm((prev) => ({
      ...prev,
      studentIds: prev.studentIds.includes(numId) ? prev.studentIds : [...prev.studentIds, numId],
    }));
    setSelectedStudentId("");
  }

  function removeStudent(id: number) {
    const numId = Number(id);
    setForm((prev) => ({
      ...prev,
      studentIds: prev.studentIds.filter((s) => s !== numId),
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload = {
        parentCode: form.parentCode || undefined,
        name: form.name,
        phone: form.phone || undefined,
        email: form.email || undefined,
        studentIds: form.studentIds.map(Number),
      };
      enqueueRequest({
        url: "/api/parents",
        method: "POST",
        body: JSON.stringify(payload),
      });
      setParents((prev) => [
        {
          id: `temp-${Date.now()}`,
          parentCode: payload.parentCode || "NEW",
          name: payload.name,
          phone: payload.phone ?? null,
          email: payload.email ?? null,
          accountStatus: "ACTIVE",
          students: students.filter((s) => payload.studentIds.includes(Number(s.id))),
        },
        ...prev,
      ]);
      setForm({ parentCode: "", name: "", phone: "", email: "", studentIds: [] });
      setSelectedStudentId("");
      setCreateOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this parent record? Linked students will remain intact.")) return;
    if (!id.startsWith("temp-")) {
      enqueueRequest({ url: `/api/parents/${encodeURIComponent(id)}`, method: "DELETE" });
    }
    setParents((prev) => prev.filter((p) => p.id !== id));
  }

  const filteredParents = parents.filter((p) => {
    const q = search.toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.parentCode.toLowerCase().includes(q) ||
      (p.phone || "").toLowerCase().includes(q) ||
      p.students.some(
        (s) => s.name.toLowerCase().includes(q) || s.uniqueCode.toLowerCase().includes(q)
      )
    );
  });

  const selectedStudentObjs = students.filter((st) => form.studentIds.includes(Number(st.id)));

  return (
    <AdminShell title="Parents Directory">
      <div className={"space-y-6 text-zinc-900"}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full md:w-96 border border-zinc-300 rounded-none px-3 py-2 text-sm bg-white text-zinc-900"
          />
          <button
            type="button"
            onClick={() => {
              setError("");
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-none bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800"
          >
            <span aria-hidden="true">+</span>
            <span>Create Parent</span>
          </button>
        </div>

        <div
          className={`border rounded-none overflow-x-auto ${
            "bg-white border-zinc-200"
          }`}
        >
          <table className="w-full text-sm text-left">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-mono uppercase text-zinc-500">
              <tr>
                <th className="px-4 py-3">Parent ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Linked Son / Daughter</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredParents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-zinc-400">
                    No parents found.
                  </td>
                </tr>
              ) : (
                filteredParents.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-50/50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold">
                      {p.parentCode}
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {p.name}
                      {p.email && (
                        <p className="text-xs text-zinc-500 font-normal">{p.email}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono">{p.phone || "-"}</td>
                    <td className="px-4 py-3">
                      {p.students.length === 0 ? (
                        <span className="text-xs text-zinc-400">None linked</span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {p.students.map((st) => (
                            <span
                              key={st.id}
                              className="px-2 py-0.5 rounded bg-zinc-100 text-zinc-800 border border-zinc-200 text-xs"
                            >
                              {st.name} ({st.uniqueCode})
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-zinc-100 text-zinc-700">
                        {p.accountStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDelete(p.id)}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {createOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
            onClick={() => setCreateOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-none p-6 shadow-2xl border flex flex-col justify-between bg-white text-zinc-900 border-zinc-200"
            >
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <h2 className="text-base font-semibold">Add Parent / Guardian</h2>
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    aria-label="Close creation box"
                    className="rounded-none px-2.5 py-1 text-sm border border-zinc-300 hover:bg-zinc-100 text-zinc-900 bg-white"
                  >
                    &times;
                  </button>
                </div>

                {error && (
                  <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-sm">
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">
                    Parent ID
                  </label>
                  <input
                    value={form.parentCode}
                    onChange={(e) => setForm({ ...form, parentCode: e.target.value })}
                    className="w-full border border-zinc-300 rounded-none px-3 py-2 text-sm text-zinc-900 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">
                    Parent Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full border border-zinc-300 rounded-none px-3 py-2 text-sm text-zinc-900 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">
                    Phone
                  </label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full border border-zinc-300 rounded-none px-3 py-2 text-sm text-zinc-900 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full border border-zinc-300 rounded-none px-3 py-2 text-sm text-zinc-900 bg-white"
                  />
                </div>

                <div className="pt-2 border-t border-zinc-100 space-y-2.5">
                  <label className="block text-xs font-mono uppercase text-zinc-500">
                    Link Son / Daughter ({form.studentIds.length} Selected)
                  </label>

                  <div className="flex items-center gap-2">
                    <select
                      value={selectedStudentId}
                      onChange={(e) => setSelectedStudentId(e.target.value)}
                      className="flex-1 border border-zinc-300 rounded-none px-3 py-2 text-sm text-zinc-900 bg-white"
                    >
                      <option value="">-- Choose a student --</option>
                      {students.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name} ({st.uniqueCode})
                          {st.parent ? ` [Linked: ${st.parent.parentCode}]` : ""}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={addSelectedStudent}
                      disabled={!selectedStudentId}
                      className="px-3.5 py-2 rounded-none border border-zinc-300 bg-white text-zinc-900 text-xs font-semibold hover:bg-zinc-100 disabled:opacity-40"
                    >
                      + Add
                    </button>
                  </div>

                  {selectedStudentObjs.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {selectedStudentObjs.map((st) => (
                        <span
                          key={st.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-none bg-zinc-900 text-white text-xs"
                        >
                          <span>
                            {st.name} ({st.uniqueCode})
                          </span>
                          <button
                            type="button"
                            onClick={() => removeStudent(st.id)}
                            aria-label={`Remove ${st.name}`}
                            className="text-zinc-300 hover:text-white leading-none"
                          >
                            &times;
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-zinc-200">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="px-4 py-2 rounded-none border border-zinc-300 bg-white text-zinc-900 text-sm font-medium hover:bg-zinc-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-none bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "+ Add Parent & Link Student"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}