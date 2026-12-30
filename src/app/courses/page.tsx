"use client";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { useBrowserSyncStore } from "@/components/BrowserSyncStoreProvider";
type Course = {
  id:
  string;
  courseCode:
  string;
  title:
  string;
  description?:
  string
  |
  null;
  majors?:
  {
  id:
  string;
  title:
  string
  }[];
  _count?:
  {
  students:
  number;
  majors:
  number
  }
}
export default function CoursesPage() {
const { enqueueRequest } = useBrowserSyncStore();
const [courses, setCourses] = useState<Course[]>([]);
const [form, setForm] = useState({ courseCode: "", title: "", description: "" });
const [showOptional, setShowOptional] = useState(false);
const [error, setError] = useState("");
const [saving, setSaving] = useState(false);
async function loadCourses() {

const res = await fetch("/api/courses");
const data = await res.json().catch(() => []);
setCourses(Array.isArray(data) ? data : []) }
useEffect(() => {
  const timer = setTimeout(() => { void loadCourses(); }, 0);
  return () => clearTimeout(timer);
}, []);
async function handleSubmit(e: React.FormEvent) { e.preventDefault();
setError("");
setSaving(true);
try {
const payload = { courseCode: form.courseCode || undefined, title: form.title, description: form.description || undefined };
enqueueRequest({ url: "/api/courses", method: "POST", body: JSON.stringify(payload) });
setCourses((prev) => [{ id: `temp-${Date.now()}`, courseCode: payload.courseCode || "NEW", title: payload.title, description: payload.description ?? null }, ...prev]);
setForm({ courseCode: "", title: "", description: "" });
} finally { setSaving(false) } }
async function handleDelete(id: string) {
if (!confirm("Delete this course?")) return;
if (!id.startsWith("temp-")) enqueueRequest({ url: `/api/courses/${id}`, method: "DELETE" });
setCourses((prev) => prev.filter((c) => c.id !== id));
}
return ( <AdminShell title="Courses / Subjects"><form onSubmit={handleSubmit} className="hinthar-card p-5 space-y-4"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className={`text-sm font-bold uppercase tracking-wider text-[var(--hinthar-navy)]`}> Create Course </h2><button type="button" onClick={() => setShowOptional(!showOptional)} className="hinthar-btn-secondary px-3 text-xs" > {showOptional ? "- Hide Additional Fields" : "+ Code & Description"} </button></div> {error && <div className="p-3 border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] text-[var(--hinthar-red)] text-sm">{error}</div>} <div className="grid grid-cols-1 md:grid-cols-3 gap-3"><div><label className="block text-xs font-bold uppercase text-[var(--hinthar-navy)] mb-1">Course / Subject Name *</label><input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full border border-[var(--hinthar-border)] px-3 py-2 text-base" /></div> {showOptional && ( <><div><label className="block text-xs font-bold uppercase text-[var(--hinthar-navy)] mb-1">Course Code</label><input value={form.courseCode} onChange={(e) => setForm({ ...form, courseCode: e.target.value })} className="w-full border border-[var(--hinthar-border)] px-3 py-2 text-base" /></div><div><label className="block text-xs font-bold uppercase text-[var(--hinthar-navy)] mb-1">Description</label><input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border border-[var(--hinthar-border)] px-3 py-2 text-base" /></div></> )} </div><div className="flex justify-end"><button type="submit" disabled={saving} className="hinthar-btn-primary px-5 py-2 text-sm disabled:opacity-50" > {saving ? "Saving..." : "+ Add Course"} </button></div></form><div className="hinthar-card hinthar-table-scroll"><table className="w-full text-sm text-left"><thead className="bg-[var(--hinthar-navy-light)] border-b border-[var(--hinthar-border)] text-xs font-bold uppercase text-[var(--hinthar-navy)]"><tr><th className="px-4 py-3">Code</th><th className="px-4 py-3">Course / Subject</th><th className="px-4 py-3">Included In Majors</th><th className="px-4 py-3">Students</th><th className="px-4 py-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-[var(--hinthar-border)]"> {courses.length === 0 ? ( <tr><td colSpan={5} className="px-4 py-8 text-center text-[var(--hinthar-muted)]">No courses created yet.</td></tr> ) : ( courses.map((c) => ( <tr key={c.id} className="hover:bg-[var(--hinthar-gold-light)]/40"><td className="px-4 py-3 text-xs">{c.courseCode}</td><td className="px-4 py-3 font-medium"> {c.title} {c.description && <p className="text-xs text-[var(--hinthar-muted)] font-normal">{c.description}</p>} </td><td className="px-4 py-3"> {c.majors && c.majors.length > 0 ? ( <div className="flex flex-wrap gap-1"> {c.majors.map((m) => ( <span key={m.id} className="px-2 py-0.5 bg-[var(--hinthar-navy-light)] border border-[var(--hinthar-border)] text-[var(--hinthar-navy)] text-xs"> {m.title} </span> ))} </div> ) : ( <span className="text-xs text-[var(--hinthar-muted)]">-</span> )} </td><td className="px-4 py-3">{c._count?.students ?? 0}</td><td className="px-4 py-3 text-right"><button type="button" onClick={() => handleDelete(c.id)} className="hinthar-btn-danger px-3 text-xs"> Delete </button></td></tr> )) )} </tbody></table></div></AdminShell> )
} 