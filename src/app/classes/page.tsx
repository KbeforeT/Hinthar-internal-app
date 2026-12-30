"use client";
import React, { useState, useEffect } from "react";
import { AdminShell } from "@/components/AdminShell";
import { useBrowserSyncStore } from "@/components/BrowserSyncStoreProvider";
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
  academicYear?: string | null;
  majorId?: string | null;
  major?: MajorOption | null
  level?: LevelOption | null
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
  room?: string | null;
  level?: LevelOption | null
  enrollments?: {
  student: StudentSummary;
  }[];
  _count?: {
  enrollments: number;
  schedules: number;
  }
}
export default function ClassesPage() {
const { enqueueRequest } = useBrowserSyncStore();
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
useEffect(() => {
  const timer = setTimeout(() => { void loadData(); }, 0);
  return () => clearTimeout(timer);
}, []);
async function handleCreateClass(e: React.FormEvent) { e.preventDefault();
setError("");
setSaving(true);
try {
const payload = { levelId: form.levelId || undefined, classCode: form.classCode || undefined, title: form.title, room: form.room || undefined };
enqueueRequest({ url: "/api/classes", method: "POST", body: JSON.stringify(payload) });
setClasses((prev) => [{ id: `temp-${Date.now()}`, classCode: payload.classCode || "NEW", title: payload.title, room: payload.room ?? null, level: levels.find((l) => l.id === payload.levelId) ?? null }, ...prev]);
setForm({ levelId: "", classCode: "", title: "", room: "" });
} finally { setSaving(false) } }
async function assignIdsToTargetClass(ids: number[], label: string) {
if (!targetClassId || ids.length === 0) return;
setPlacing(true);
setBanner("");
try {
enqueueRequest({ url: `/api/classes/${targetClassId}/assign-students`, method: "POST", body: JSON.stringify({ studentIds: ids }) });
setSelectedStudentIds((prev) => prev.filter((id) => !ids.includes(id)));
setExpandedClassId(targetClassId);
setBanner(`${label} (staged in browser, auto-saves on screen switch or refresh)`);
} finally { setPlacing(false) } }
async function handleRemoveStudentFromClass(classId: string, studentId: number) {
enqueueRequest({ url: `/api/classes/${classId}/students/${studentId}`, method: "DELETE" });
setClasses((prev) => prev.map((c) => c.id === classId && c.enrollments ? { ...c, enrollments: c.enrollments.filter((en) => en.student.id !== studentId) } : c));
}
async function handleDeleteClass(id: string) {
if (!confirm("Delete this class?")) return;
if (!id.startsWith("temp-")) enqueueRequest({ url: `/api/classes/${id}`, method: "DELETE" });
setClasses((prev) => prev.filter((c) => c.id !== id));
} // Students eligible for the selected Major + Year (excluding those already in targetClassId);
const majorYearMatchedStudents = students.filter((s) => {

if (filterMajorId && s.majorId !== filterMajorId)
return false;
if (filterYear && !(s.academicYear || "").toLowerCase().includes(filterYear.toLowerCase()))
return false;
if (targetClassId && s.enrollments?.some((e) => e.classGroup.id === targetClassId))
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
return ( <AdminShell title="Classes & Placement"> {/* A. Create Class */} <form onSubmit={handleCreateClass} className="hinthar-card p-5 space-y-4"><h2 className="text-sm font-bold uppercase tracking-wider text-[var(--hinthar-navy)]"> Create Class </h2> {error && <div className="p-3 border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] text-[var(--hinthar-red)] text-sm">{error}</div>} <div className="grid grid-cols-1 md:grid-cols-4 gap-3"><div><label className="block text-xs font-bold uppercase text-[var(--hinthar-navy)] mb-1">Level / Year</label><select value={form.levelId} onChange={(e) => setForm({ ...form, levelId: e.target.value })} className="w-full border border-[var(--hinthar-border)] px-3 py-2 text-base bg-white" ><option value="">-- Choose Level --</option> {levels.map((lvl) => ( <option key={lvl.id} value={lvl.id}> {lvl.title} </option> ))} </select></div><div><label className="block text-xs font-bold uppercase text-[var(--hinthar-navy)] mb-1">Class Name *</label><input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full border border-[var(--hinthar-border)] px-3 py-2 text-base" /></div><div><label className="block text-xs font-bold uppercase text-[var(--hinthar-navy)] mb-1">Class Code</label><input value={form.classCode} onChange={(e) => setForm({ ...form, classCode: e.target.value })} className="w-full border border-[var(--hinthar-border)] px-3 py-2 text-base" /></div><div><label className="block text-xs font-bold uppercase text-[var(--hinthar-navy)] mb-1">Room</label><input value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} className="w-full border border-[var(--hinthar-border)] px-3 py-2 text-base" /></div></div><div className="flex justify-end"><button type="submit" disabled={saving} className="hinthar-btn-primary px-5 py-2 text-sm disabled:opacity-50" > {saving ? "Saving..." : "+ Create Class"} </button></div></form> {/* B. Place Students into Class */} <div className="hinthar-card p-5 space-y-4"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-bold uppercase tracking-wider text-[var(--hinthar-navy)]"> Place Students into Class </h2> {banner && ( <span className="px-3 py-1 bg-[var(--hinthar-green-light)] border border-[var(--hinthar-green)] text-[var(--hinthar-green)] text-xs font-bold"> {banner} </span> )} </div><div className="grid grid-cols-1 md:grid-cols-4 gap-3"><div><label className="block text-xs font-bold uppercase text-[var(--hinthar-navy)] mb-1">Target Class *</label><select value={targetClassId} onChange={(e) => { setTargetClassId(e.target.value);
setSelectedStudentIds([]) }} className="w-full border border-[var(--hinthar-border)] px-3 py-2 text-base bg-white" ><option value="">-- Choose Target Class --</option> {classes.map((cls) => ( <option key={cls.id} value={cls.id}> {cls.level ? `${cls.level.title} - ` : ""}{cls.title} </option> ))} </select></div><div><label className="block text-xs font-bold uppercase text-[var(--hinthar-navy)] mb-1">Major</label><select value={filterMajorId} onChange={(e) => { setFilterMajorId(e.target.value);
setSelectedStudentIds([]) }} className="w-full border border-[var(--hinthar-border)] px-3 py-2 text-base bg-white" ><option value="">All Majors</option> {majors.map((m) => ( <option key={m.id} value={m.id}> {m.title} </option> ))} </select></div><div><label className="block text-xs font-bold uppercase text-[var(--hinthar-navy)] mb-1">Academic Year</label><input value={filterYear} onChange={(e) => setFilterYear(e.target.value)} className="w-full border border-[var(--hinthar-border)] px-3 py-2 text-base" /></div><div><label className="block text-xs font-bold uppercase text-[var(--hinthar-navy)] mb-1">Search Student</label><input value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} className="w-full border border-[var(--hinthar-border)] px-3 py-2 text-base" /></div></div> {/* One-Click Placement for Everyone Taking the Selected Major */} {filterMajorId && ( <div className="flex flex-wrap items-center justify-between gap-3 border border-[var(--hinthar-gold)] bg-[var(--hinthar-gold-light)] px-4 py-3"><div className="text-xs text-[var(--hinthar-navy)]"><span className="font-semibold"> {majorYearMatchedStudents.length} student(s) </span>{" "} taking <span className="font-semibold">{selectedMajorObj?.title}</span> {filterYear ? ` (${filterYear})` : ""} available to place {targetClassObj ? ` into ${targetClassObj.title}` : ""}. </div><button type="button" disabled={!targetClassId || majorYearMatchedStudents.length === 0 || placing} onClick={() => assignIdsToTargetClass( majorYearMatchedStudents.map((s) => s.id), `Placed all ${majorYearMatchedStudents.length} ${selectedMajorObj?.title || ""} student(s) into ${targetClassObj?.title || "class"}.` ) } className="hinthar-btn-primary px-4 py-2 text-xs disabled:opacity-40" > {placing ? "Placing..." : `+ Place All ${selectedMajorObj?.title || ""} Students (${majorYearMatchedStudents.length})`} </button></div> )} {/* Individual / One-by-One Student Selection List */} <div className="border border-[var(--hinthar-border)] max-h-64 overflow-y-auto divide-y divide-[var(--hinthar-border)]"> {visibleCandidates.length === 0 ? ( <p className="p-4 text-xs text-[var(--hinthar-muted)] text-center">No matching students available to place.</p> ) : ( visibleCandidates.map((s) => {

const checked = selectedStudentIds.includes(s.id);
return ( <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm hover:bg-[var(--hinthar-gold-light)]/40" ><label className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"><input type="checkbox" checked={checked} onChange={() => toggleStudentSelection(s.id)} /><span className="text-xs text-[var(--hinthar-muted)]">{s.uniqueCode}</span><span className="font-medium truncate">{s.name}</span></label><div className="flex flex-wrap items-center gap-2 text-xs"> {s.academicYear && ( <span className="px-2 py-0.5 bg-[var(--hinthar-navy-light)]">{s.academicYear}</span> )} {s.major && ( <span className="px-2 py-0.5 bg-[var(--hinthar-navy-light)] border border-[var(--hinthar-border)] text-[var(--hinthar-navy)]"> {s.major.title} </span> )} {s.enrollments && s.enrollments.length > 0 && ( <span className="text-[var(--hinthar-muted)]"> Current: {s.enrollments.map((e) => e.classGroup.title).join(", ")} </span> )} <button type="button" disabled={!targetClassId || placing} onClick={() => assignIdsToTargetClass( [s.id], `Placed ${s.name} (${s.uniqueCode}) into ${targetClassObj?.title || "class"}.` ) } className="hinthar-btn-secondary px-3 text-xs disabled:opacity-40" > + Add </button></div></div> ) }) )} </div><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-[var(--hinthar-muted)]"> Checked: {selectedStudentIds.length} student(s) </span><button type="button" disabled={!targetClassId || selectedStudentIds.length === 0 || placing} onClick={() => assignIdsToTargetClass( selectedStudentIds, `Placed ${selectedStudentIds.length} selected student(s) into ${targetClassObj?.title || "class"}.` ) } className="hinthar-btn-primary px-5 py-2 text-sm disabled:opacity-40" > {placing ? "Placing..." : `+ Place Checked Students (${selectedStudentIds.length})`} </button></div></div> {/* C. Class List & Roster */} <div className="hinthar-card hinthar-table-scroll"><table className="w-full text-sm text-left"><thead className="bg-[var(--hinthar-navy-light)] border-b border-[var(--hinthar-border)] text-xs font-bold uppercase text-[var(--hinthar-navy)]"><tr><th className="px-4 py-3">Level</th><th className="px-4 py-3">Class</th><th className="px-4 py-3">Code</th><th className="px-4 py-3">Room</th><th className="px-4 py-3">Placed Students</th><th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y divide-[var(--hinthar-border)]"> {classes.length === 0 ? ( <tr><td colSpan={6} className="px-4 py-8 text-center text-[var(--hinthar-muted)]">No classes created yet.</td></tr> ) : ( classes.map((cls) => {

const isExpanded = expandedClassId === cls.id;
const roster = cls.enrollments || [];
return ( <React.Fragment key={cls.id}><tr className="hover:bg-[var(--hinthar-gold-light)]/40"><td className="px-4 py-3 text-xs text-[var(--hinthar-muted)]">{cls.level?.title || "-"}</td><td className="px-4 py-3 font-bold">{cls.title}</td><td className="px-4 py-3 text-xs">{cls.classCode}</td><td className="px-4 py-3 text-xs">{cls.room || "-"}</td><td className="px-4 py-3"><button type="button" onClick={() => setExpandedClassId(isExpanded ? null : cls.id)} className="hinthar-btn-secondary px-3 text-xs" > {roster.length} Student(s) {isExpanded ? "▲" : "▼"} </button></td><td className="px-4 py-3 text-right"><button type="button" onClick={() => handleDeleteClass(cls.id)} className="hinthar-btn-danger px-3 text-xs"> Delete </button></td></tr> {isExpanded && ( <tr><td colSpan={6} className="bg-[var(--hinthar-navy-light)]/40 px-4 sm:px-6 py-3"> {roster.length === 0 ? ( <p className="text-xs text-[var(--hinthar-muted)]">No students placed in {cls.title} yet.</p> ) : ( <div className="flex flex-wrap gap-2"> {roster.map(({ student }) => ( <span key={student.id} className="inline-flex items-center gap-2 px-3 py-1 bg-white border border-[var(--hinthar-border)] text-xs" ><span className="text-[var(--hinthar-muted)]">{student.uniqueCode}</span><span className="font-medium">{student.name}</span> {student.major && ( <span className="text-[var(--hinthar-navy)]">({student.major.title})</span> )} <button type="button" data-compact="true" onClick={() => handleRemoveStudentFromClass(cls.id, student.id)} className="text-[var(--hinthar-red)] font-bold ml-1" title="Remove from class" > x </button></span> ))} </div> )} </td></tr> )} </React.Fragment> ) }) )} </tbody></table></div></AdminShell> )
}