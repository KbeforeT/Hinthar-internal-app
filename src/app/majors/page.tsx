"use client";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { useBrowserSyncStore } from "@/components/BrowserSyncStoreProvider";
type CourseOption = {
  id: string;
  courseCode: string;
  title: string;
  };
  type MajorItem = {
  id: string;
  majorCode: string;
  title: string;
  description?: string | null;
  courses?: CourseOption[];
  _count?: {
  courses: number;
  students: number;
  }
}
export default function MajorsPage() {
const { enqueueRequest } = useBrowserSyncStore();
const [majors, setMajors] = useState<MajorItem[]>([]);
const [courses, setCourses] = useState<CourseOption[]>([]);
const [selectedCourseToAdd, setSelectedCourseToAdd] = useState("");
const [showOptional, setShowOptional] = useState(false);
const [error, setError] = useState("");
const [saving, setSaving] = useState(false);
const [form, setForm] = useState({ majorCode: "", title: "", description: "", courseIds: [] as string[], });
async function loadData() {

const res = await fetch("/api/majors");
const data = await res.json().catch(() => ({ majors: [], meta: { courses: [] } }));
  setMajors(Array.isArray(data.majors) ? data.majors : []);
if (data.meta?.courses)
setCourses(data.meta.courses) }
useEffect(() => {
  const timer = setTimeout(() => { void loadData(); }, 0);
  return () => clearTimeout(timer);
}, []);
function addCourseFromDropdown(courseId: string) {

if (!courseId)
return setForm((prev) => ({ ...prev, courseIds: prev.courseIds.includes(courseId) ? prev.courseIds : [...prev.courseIds, courseId], }));
setSelectedCourseToAdd("") }
function removeCourse(courseId: string) { setForm((prev) => ({ ...prev, courseIds: prev.courseIds.filter((id) => id !== courseId), })) }
async function handleSubmit(e: React.FormEvent) { e.preventDefault();
setError("");
setSaving(true);
try {
const payload = { majorCode: form.majorCode || undefined, title: form.title, description: form.description || undefined, courseIds: form.courseIds };
enqueueRequest({ url: "/api/majors", method: "POST", body: JSON.stringify(payload) });
setMajors((prev) => [{ id: `temp-${Date.now()}`, majorCode: payload.majorCode || "NEW", title: payload.title, description: payload.description ?? null, courses: courses.filter((c) => payload.courseIds.includes(c.id)) }, ...prev]);
setForm({ majorCode: "", title: "", description: "", courseIds: [] });
setSelectedCourseToAdd("");
} finally { setSaving(false) } }
async function handleDelete(id: string) {
if (!confirm("Delete this major?")) return;
if (!id.startsWith("temp-")) enqueueRequest({ url: `/api/majors/${id}`, method: "DELETE" });
setMajors((prev) => prev.filter((m) => m.id !== id));
}
const availableCourses = courses.filter((c) => !form.courseIds.includes(c.id));
return ( <AdminShell title="Majors"><form onSubmit={handleSubmit} className="hinthar-card p-5 space-y-4"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-bold uppercase tracking-wider text-[var(--hinthar-navy)]"> Create Major </h2><button type="button" onClick={() => setShowOptional(!showOptional)} className="hinthar-btn-secondary px-3 text-xs" > {showOptional ? "- Hide Additional Fields" : "+ Code & Description"} </button></div> {error && <div className="p-3 border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] text-[var(--hinthar-red)] text-sm">{error}</div>} <div className="grid grid-cols-1 md:grid-cols-2 gap-4"><div><label className="block text-xs font-bold uppercase text-[var(--hinthar-navy)] mb-1">Major Title *</label><input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full border border-[var(--hinthar-border)] px-3 py-2 text-base" /></div><div className="space-y-2"><label className="block text-xs font-bold uppercase text-[var(--hinthar-navy)]"> Courses </label><select value={selectedCourseToAdd} onChange={(e) => addCourseFromDropdown(e.target.value)} className="w-full border border-[var(--hinthar-border)] px-3 py-2 text-base bg-white" ><option value="">-- Choose a Course --</option> {availableCourses.map((c) => ( <option key={c.id} value={c.id}> {c.title} ({c.courseCode}) </option> ))} </select> {form.courseIds.length > 0 && ( <div className="flex flex-wrap gap-1.5 pt-1"> {form.courseIds.map((id) => {

const c = courses.find((item) => item.id === id);
return ( <span key={id} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[var(--hinthar-navy)] text-white text-xs" > {c ? c.title : id} <button type="button" data-compact="true" onClick={() => removeCourse(id)} className="text-[var(--hinthar-gold)] font-bold" > x </button></span> ) })} </div> )} </div></div> {showOptional && ( <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[var(--hinthar-border)]"><div><label className="block text-xs font-bold uppercase text-[var(--hinthar-navy)] mb-1">Major Code</label><input value={form.majorCode} onChange={(e) => setForm({ ...form, majorCode: e.target.value })} className="w-full border border-[var(--hinthar-border)] px-3 py-2 text-base" /></div><div><label className="block text-xs font-bold uppercase text-[var(--hinthar-navy)] mb-1">Description</label><input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border border-[var(--hinthar-border)] px-3 py-2 text-base" /></div></div> )} <div className="flex justify-end"><button type="submit" disabled={saving} className="hinthar-btn-primary px-5 py-2 text-sm disabled:opacity-50" > {saving ? "Saving..." : "+ Create Major"} </button></div></form><div className="hinthar-card hinthar-table-scroll"><table className="w-full text-sm text-left"><thead className="bg-[var(--hinthar-navy-light)] border-b border-[var(--hinthar-border)] text-xs font-bold uppercase text-[var(--hinthar-navy)]"><tr><th className="px-4 py-3">Code</th><th className="px-4 py-3">Major</th><th className="px-4 py-3">Courses Included</th><th className="px-4 py-3">Students</th><th className="px-4 py-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-[var(--hinthar-border)]"> {majors.length === 0 ? ( <tr><td colSpan={5} className="px-4 py-8 text-center text-[var(--hinthar-muted)]">No majors created yet.</td></tr> ) : ( majors.map((m) => ( <tr key={m.id} className="hover:bg-[var(--hinthar-gold-light)]/40"><td className="px-4 py-3 text-xs">{m.majorCode}</td><td className="px-4 py-3 font-semibold"> {m.title} {m.description && <p className="text-xs text-[var(--hinthar-muted)] font-normal">{m.description}</p>} </td><td className="px-4 py-3"> {m.courses && m.courses.length > 0 ? ( <div className="flex flex-wrap gap-1"> {m.courses.map((c) => ( <span key={c.id} className="px-2 py-0.5 bg-[var(--hinthar-navy-light)] border border-[var(--hinthar-border)] text-xs"> {c.title} </span> ))} </div> ) : ( <span className="text-xs text-[var(--hinthar-muted)]">-</span> )} </td><td className="px-4 py-3">{m._count?.students ?? 0}</td><td className="px-4 py-3 text-right"><button type="button" onClick={() => handleDelete(m.id)} className="hinthar-btn-danger px-3 text-xs"> Delete </button></td></tr> )) )} </tbody></table></div></AdminShell> )
} 