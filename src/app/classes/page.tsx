"use client";
import React, { useState, useEffect } from "react";
import { AdminShell } from "@/components/AdminShell";
type LevelOption = {
  id: string;
  levelCode: string;
  title: string;
  };
  type MajorOption = {
  id: string;
  majorCode: string;
  title: string;
  };
  type StudentSummary = {
  id: number;
  uniqueCode: string;
  name: string;
  academicYear?: string;
  | null;
  majorId?: string;
  | null;
  major?: MajorOption;
  | null;
  level?: LevelOption;
  | null;
  enrollments?: {
  classGroup: {
  id: string;
  title: string;
  }
  }[]
}
type ClassItem = {
  id: string;
  classCode: string;
  title: string;
  room?: string;
  | null;
  level?: LevelOption;
  | null;
  enrollments?: {
  student: StudentSummary;
  }[];
  _count?: {
  enrollments: number;
  schedules: number;
  }
}
export default function ClassesPage() {

const [darkMode, setDarkMode] = useState(false);
const [classes, setClasses] = useState<ClassItem[]>([]);
const [levels, setLevels] = useState<LevelOption[]>([]);
const [majors, setMajors] = useState<MajorOption[]>([]);
const [students, setStudents] = useState<StudentSummary[]>([]);
const [error, setError] = useState("");
const [banner, setBanner] = useState("");
const [saving, setSaving] = useState(false);
const [form, setForm] = useState({ levelId: "", classCode: "", title: "", room: "" }) // Student Placement state (supports both Bulk-by-Major and One-by-One selection);
const [targetClassId, setTargetClassId] = useState("");
const [filterMajorId, setFilterMajorId] = useState("");
const [filterYear, setFilterYear] = useState("");
const [studentSearch, setStudentSearch] = useState("");
const [selectedStudentIds, setSelectedStudentIds] = useState<number[]>([]);
const [placing, setPlacing] = useState(false);
const [expandedClassId, setExpandedClassId] = useState<string | null>(null);
async function loadData() {

const res = await fetch("/api/classes");
const data = await res.json().catch(() => ({ classes: [], meta: {} }));
  setClasses(Array.isArray(data.classes) ? data.classes : []);
setLevels(data.meta?.levels || []);
setMajors(data.meta?.majors || []);
setStudents(data.meta?.students || []) }
useEffect(() => { loadData() }, []);
async function handleCreateClass(e: React.FormEvent) { e.preventDefault();
setError("");
setSaving(true);
try {

const res = await fetch("/api/classes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ levelId: form.levelId || undefined, classCode: form.classCode || undefined, title: form.title, room: form.room || undefined, }), });
const data = await res.json().catch(() => ({}));
if (!res.ok) { setError(Array.isArray(data.message) ? data.message.join(", ") : data.message || "Error creating class");
return } setForm({ levelId: "", classCode: "", title: "", room: "" });
await loadData() }
finally { setSaving(false) } }
async function assignIdsToTargetClass(ids: number[], label: string) {

if (!targetClassId || ids.length === 0)
return setPlacing(true);
setBanner("");
try {

await fetch(`/api/classes/${targetClassId}/assign-students`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ studentIds: ids }), });
setSelectedStudentIds((prev) => prev.filter((id) => !ids.includes(id)));
setExpandedClassId(targetClassId);
setBanner(label);
await loadData() }
finally { setPlacing(false) } }
async function handleRemoveStudentFromClass(classId: string, studentId: number) {

await fetch(`/api/classes/${classId}/students/${studentId}`, { method: "DELETE" });
await loadData() }
async function handleDeleteClass(id: string) {

if (!confirm("Delete this class?"));
return await fetch(`/api/classes/${id}`, { method: "DELETE" });
await loadData() } // Students eligible for the selected Major + Year (excluding those already in targetClassId);
const majorYearMatchedStudents = students.filter((s) => {

if (filterMajorId && s.majorId !== filterMajorId)
return false;
if (filterYear && !(s.academicYear || "").toLowerCase().includes(filterYear.toLowerCase()));
return false;
if (targetClassId && s.enrollments?.some((e) => e.classGroup.id === targetClassId));
return false;
return true;
}) // Further narrowed by optional name/ID search box for one-by-one picking;
const visibleCandidates = majorYearMatchedStudents.filter((s) => {

const q = studentSearch.trim().toLowerCase();
if (!q)
return true;
return s.name.toLowerCase().includes(q) || s.uniqueCode.toLowerCase().includes(q);
});
function toggleStudentSelection(id: number) { setSelectedStudentIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id] ) }
const selectedMajorObj = majors.find((m) => m.id === filterMajorId);
const targetClassObj = classes.find((c) => c.id === targetClassId);
return ( <AdminShell title="Step 4: Classes & Student Placement (By Major & One-by-One)"> {/* A. Create Class */} <form onSubmit={handleCreateClass} className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4"> <h2 className={`text-sm font-semibold uppercase tracking-wider text-zinc-600 ${darkMode ? "text-white" : ""}`}> Create Class (K3, K4, L1, L2, L2A, L2B...) </h2> {error && <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>} <div className="grid grid-cols-1 md:grid-cols-4 gap-3"> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Level / Year</label> <select value={form.levelId} onChange={(e) => setForm({ ...form, levelId: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm bg-white" > <option value="">-- Choose Level --</option> {levels.map((lvl) => ( <option key={lvl.id} value={lvl.id}> {lvl.title} </option> ))} </select> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Class Name *</label> <input required placeholder="e.g. K3, K4, L2A, L2B" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Class Code (Optional)</label> <input placeholder="Auto-generated if empty" value={form.classCode} onChange={(e) => setForm({ ...form, classCode: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Room (Optional)</label> <input placeholder="e.g. Room 201" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> </div> <div className="flex justify-end"> <button type="submit" disabled={saving} className="px-5 py-2 rounded-md bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50" > {saving ? "Saving..." : "+ Create Class"} </button> </div> </form> {/* B. Place Students into Class: Both Bulk-by-Major AND One-by-One */} <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4"> <div className="flex flex-wrap items-center justify-between gap-2"> <h2 className={`text-sm font-semibold uppercase tracking-wider text-zinc-600 ${darkMode ? "text-white" : ""}`}> Place Students into Class (By Major or One-by-One) </h2> {banner && ( <span className="px-3 py-1 rounded bg-purple-950/60 border border-purple-700/60 text-purple-200 text-xs font-medium"> {banner} </span> )} </div> <div className="grid grid-cols-1 md:grid-cols-4 gap-3"> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">1. Target Class *</label> <select value={targetClassId} onChange={(e) => { setTargetClassId(e.target.value);
setSelectedStudentIds([]) }} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm bg-white" > <option value="">-- Choose Target Class --</option> {classes.map((cls) => ( <option key={cls.id} value={cls.id}> {cls.level ? `${cls.level.title} - ` : ""}{cls.title} </option> ))} </select> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">2. Select Major (e.g. Law)</label> <select value={filterMajorId} onChange={(e) => { setFilterMajorId(e.target.value);
setSelectedStudentIds([]) }} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm bg-white" > <option value="">All Majors</option> {majors.map((m) => ( <option key={m.id} value={m.id}> {m.title} </option> ))} </select> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">3. Filter by Attend Year</label> <input placeholder="e.g. 2026" value={filterYear} onChange={(e) => setFilterYear(e.target.value)} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">4. Search Individual Student</label> <input placeholder="Name or ID..." value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> </div> {/* One-Click Placement for Everyone Taking the Selected Major */} {filterMajorId && ( <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-200 bg-sky-50/70 px-4 py-3"> <div className={`text-xs text-sky-950 ${darkMode ? "text-white" : ""}`}> <span className="font-semibold"> {majorYearMatchedStudents.length} student(s) </span>{" "} taking <span className="font-semibold">{selectedMajorObj?.title}</span> {filterYear ? ` (${filterYear})` : ""} available to place {targetClassObj ? ` into ${targetClassObj.title}` : ""}. </div> <button type="button" disabled={!targetClassId || majorYearMatchedStudents.length === 0 || placing} onClick={() => assignIdsToTargetClass( majorYearMatchedStudents.map((s) => s.id), `Placed all ${majorYearMatchedStudents.length} ${selectedMajorObj?.title || ""} student(s) into ${targetClassObj?.title || "class"}.` ) } className="px-4 py-1.5 rounded-md bg-sky-700 text-xs font-semibold hover:bg-sky-600 disabled:opacity-40" > {placing ? "Placing..." : `+ Place All ${selectedMajorObj?.title || ""} Students (${majorYearMatchedStudents.length})`} </button> </div> )} {/* Individual / One-by-One Student Selection List */} <div className="border border-zinc-200 rounded-lg max-h-64 overflow-y-auto divide-y divide-zinc-100"> {visibleCandidates.length === 0 ? ( <p className="p-4 text-xs text-zinc-400 text-center">No matching students available to place.</p> ) : ( visibleCandidates.map((s) => {

const checked = selectedStudentIds.includes(s.id);
return ( <div key={s.id} className="flex items-center justify-between px-3.5 py-2.5 text-sm hover:bg-zinc-50" > <label className="flex items-center gap-3 cursor-pointer flex-1"> <input type="checkbox" checked={checked} onChange={() => toggleStudentSelection(s.id)} /> <span className="font-mono text-xs text-zinc-500">{s.uniqueCode}</span> <span className="font-medium">{s.name}</span> </label> <div className="flex items-center gap-2 text-xs"> {s.academicYear && ( <span className="px-2 py-0.5 rounded bg-zinc-100 font-mono">{s.academicYear}</span> )} {s.major && ( <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-800"> {s.major.title} </span> )} {s.enrollments && s.enrollments.length > 0 && ( <span className="text-zinc-400"> Current: {s.enrollments.map((e) => e.classGroup.title).join(", ")} </span> )} <button type="button" disabled={!targetClassId || placing} onClick={() => assignIdsToTargetClass( [s.id], `Placed ${s.name} (${s.uniqueCode}) into ${targetClassObj?.title || "class"}.` ) } className="ml-2 px-2.5 py-1 rounded border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-900 hover: disabled:opacity-40" > + Add </button> </div> </div> ) }) )} </div> <div className="flex items-center justify-between"> <span className={`text-xs font-mono text-zinc-500 ${darkMode ? "text-white" : ""}`}> Checked: {selectedStudentIds.length} student(s) </span> <button type="button" disabled={!targetClassId || selectedStudentIds.length === 0 || placing} onClick={() => assignIdsToTargetClass( selectedStudentIds, `Placed ${selectedStudentIds.length} selected student(s) into ${targetClassObj?.title || "class"}.` ) } className="px-5 py-2 rounded-md bg-purple-700 text-sm font-medium hover:bg-purple-600 disabled:opacity-40" > {placing ? "Placing..." : `+ Place Checked Students (${selectedStudentIds.length})`} </button> </div> </div> {/* C. Class List & Roster */} <div className="bg-white border border-zinc-200 rounded-xl overflow-x-auto"> <table className="w-full text-sm text-left"> <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-mono uppercase text-zinc-500"> <tr> <th className="px-4 py-3">Level</th> <th className="px-4 py-3">Class</th> <th className="px-4 py-3">Code</th> <th className="px-4 py-3">Room</th> <th className="px-4 py-3">Placed Students</th> <th className="px-4 py-3 text-right">Actions</th> </tr> </thead> <tbody className="divide-y divide-zinc-100"> {classes.length === 0 ? ( <tr> <td colSpan={6} className="px-4 py-8 text-center text-zinc-400">No classes created yet.</td> </tr> ) : ( classes.map((cls) => {

const isExpanded = expandedClassId === cls.id;
const roster = cls.enrollments || [];
return ( <React.Fragment key={cls.id}> <tr className="hover:bg-zinc-50"> <td className="px-4 py-3 text-xs text-zinc-600">{cls.level?.title || "-"}</td> <td className="px-4 py-3 font-bold">{cls.title}</td> <td className="px-4 py-3 font-mono text-xs">{cls.classCode}</td> <td className="px-4 py-3 font-mono text-xs">{cls.room || "-"}</td> <td className="px-4 py-3"> <button type="button" onClick={() => setExpandedClassId(isExpanded ? null : cls.id)} className="px-2.5 py-1 rounded bg-purple-950/60 border border-purple-700/60 text-purple-200 text-xs font-medium hover:bg-purple-100" > {roster.length} Student(s) {isExpanded ? "▲" : "▼"} </button> </td> <td className="px-4 py-3 text-right"> <button onClick={() => handleDeleteClass(cls.id)} className={`text-xs text-red-600 hover:underline ${darkMode ? "text-white" : ""}`}> Delete </button> </td> </tr> {isExpanded && ( <tr> <td colSpan={6} className="bg-zinc-50 px-6 py-3"> {roster.length === 0 ? ( <p className={`text-xs text-zinc-400 ${darkMode ? "text-white" : ""}`}>No students placed in {cls.title} yet.</p> ) : ( <div className="flex flex-wrap gap-2"> {roster.map(({ student }) => ( <span key={student.id} className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white border border-zinc-200 text-xs" > <span className="font-mono text-zinc-500">{student.uniqueCode}</span> <span className="font-medium">{student.name}</span> {student.major && ( <span className="text-sky-700">({student.major.title})</span> )} <button type="button" onClick={() => handleRemoveStudentFromClass(cls.id, student.id)} className="text-red-500 hover:text-red-700 font-bold ml-1" title="Remove from class" > x </button> </span> ))} </div> )} </td> </tr> )} </React.Fragment> ) }) )} </tbody> </table> </div> </AdminShell> )
}