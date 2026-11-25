"use client";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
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

const [darkMode, setDarkMode] = useState(false);
const [courses, setCourses] = useState<Course[]>([]);
const [form, setForm] = useState({ courseCode: "", title: "", description: "" });
const [showOptional, setShowOptional] = useState(false);
const [error, setError] = useState("");
const [saving, setSaving] = useState(false);
async function loadCourses() {

const res = await fetch("/api/courses");
const data = await res.json().catch(() => []);
setCourses(Array.isArray(data) ? data : []) }
useEffect(() => { loadCourses() }, []);
async function handleSubmit(e: React.FormEvent) { e.preventDefault();
setError("");
setSaving(true);
try {

const res = await fetch("/api/courses", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ courseCode: form.courseCode || undefined, title: form.title, description: form.description || undefined, }), });
const data = await res.json().catch(() => ({}));
if (!res.ok) { setError(Array.isArray(data.message) ? data.message.join(", ") : data.message || "Could not create course");
return } setForm({ courseCode: "", title: "", description: "" });
await loadCourses() }
finally { setSaving(false) } }
async function handleDelete(id: string) {

if (!confirm("Delete this course?"));
return await fetch(`/api/courses/${id}`, { method: "DELETE" });
await loadCourses() }
return ( <AdminShell title="Step 1: Courses / Subjects"> <form onSubmit={handleSubmit} className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4"> <div className="flex items-center justify-between"> <h2 className={`text-sm font-semibold uppercase tracking-wider text-zinc-600 ${darkMode ? "text-white" : ""}`}> Create Course (Subject) </h2> <button type="button" onClick={() => setShowOptional(!showOptional)} className={`text-xs font-mono text-zinc-600 underline hover:text-zinc-900 ${darkMode ? "text-white" : ""}`} > {showOptional ? "- Hide Optional Fields" : "+ Optional Code & Notes"} </button> </div> {error && <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>} <div className="grid grid-cols-1 md:grid-cols-3 gap-3"> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Course / Subject Name *</label> <input required placeholder="e.g. Biology, Chemistry, Constitutional Law" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> {showOptional && ( <> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Course Code (Optional)</label> <input placeholder="Auto-generated if empty" value={form.courseCode} onChange={(e) => setForm({ ...form, courseCode: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Optional Description / Notes</label> <input placeholder="Syllabus, credits, or remarks" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> </> )} </div> <div className="flex justify-end"> <button type="submit" disabled={saving} className="px-5 py-2 rounded-md bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50" > {saving ? "Saving..." : "+ Add Course"} </button> </div> </form> <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden"> <table className="w-full text-sm text-left"> <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-mono uppercase text-zinc-500"> <tr> <th className="px-4 py-3">Code</th> <th className="px-4 py-3">Course / Subject</th> <th className="px-4 py-3">Included In Majors</th> <th className="px-4 py-3">Students</th> <th className="px-4 py-3 text-right">Action</th> </tr> </thead> <tbody className="divide-y divide-zinc-100"> {courses.length === 0 ? ( <tr> <td colSpan={5} className="px-4 py-8 text-center text-zinc-400">No courses created yet.</td> </tr> ) : ( courses.map((c) => ( <tr key={c.id} className="hover:bg-zinc-50"> <td className="px-4 py-3 font-mono text-xs">{c.courseCode}</td> <td className="px-4 py-3 font-medium"> {c.title} {c.description && <p className={`text-xs text-zinc-500 font-normal ${darkMode ? "text-white" : ""}`}>{c.description}</p>} </td> <td className="px-4 py-3"> {c.majors && c.majors.length > 0 ? ( <div className="flex flex-wrap gap-1"> {c.majors.map((m) => ( <span key={m.id} className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-800 text-xs"> {m.title} </span> ))} </div> ) : ( <span className={`text-xs text-zinc-400 ${darkMode ? "text-white" : ""}`}>-</span> )} </td> <td className="px-4 py-3 font-mono">{c._count?.students ?? 0}</td> <td className="px-4 py-3 text-right"> <button onClick={() => handleDelete(c.id)} className={`text-xs text-red-600 hover:underline ${darkMode ? "text-white" : ""}`}> Delete </button> </td> </tr> )) )} </tbody> </table> </div> </AdminShell> )
} 