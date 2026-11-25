"use client";
import React, { useState, useEffect } from "react";
import { AdminShell } from "@/components/AdminShell";
type LevelItem = {
  id: string;
  levelCode: string;
  title: string;
  classes?:
  {
  id: string;
  title: string;
  }[];
  _count?:
  {
  classes: number;
  students: number;
  }
}
type CourseItem = {
  id: string;
  courseCode: string;
  title: string;
  description?: string;
  |
  null;
  majors?:
  {
  id: string;
  title: string;
  }[];
  _count?:
  {
  students: number;
  majors: number;
  }
}
type MajorItem = {
  id: string;
  majorCode: string;
  title: string;
  description?: string;
  |
  null;
  courses?: CourseItem[];
  _count?:
  {
  courses: number;
  students: number;
  }
}
type StudentItem = {
  id: number;
  uniqueCode: string;
  name: string;
  phone?: string;
  |
  null;
  email?: string;
  |
  null;
  academicYear?: string;
  |
  null;
  className?: string;
  |
  null;
  isFrozen?: boolean;
  accountStatus: string;
  qrCodeData?: string;
  |
  null;
  level?: LevelItem;
  |
  null;
  majorId?: string;
  |
  null;
  major?: MajorItem;
  |
  null;
  course?: CourseItem;
  |
  null;
  courses?: CourseItem[];
  parent?:
  {
  id: string;
  parentCode: string;
  name: string;
  phone?: string;
  |
  null;
  }
  |
  null;
  enrollments:
  {
  classGroup:
  {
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
  |
  null;
  level?: LevelItem;
  |
  null;
  enrollments?:
  {
  student: StudentItem;
  }[];
  _count?:
  {
  enrollments: number;
  schedules: number;
  }
}
type StepKey = "levels" | "courses" | "majors" | "students" | "classes";

export default function AcademicSetupPage() {

const [darkMode, setDarkMode] = useState(false);
const [activeStep, setActiveStep] = useState<StepKey>("levels");
const [levels, setLevels] = useState<LevelItem[]>([]);
const [courses, setCourses] = useState<CourseItem[]>([]);
const [majors, setMajors] = useState<MajorItem[]>([]);
const [students, setStudents] = useState<StudentItem[]>([]);
const [classes, setClasses] = useState<ClassItem[]>([]);
const [parents, setParents] = useState<{ id: string; parentCode: string; name: string }[]>([]);
const [error, setError] = useState("");
const [studentMsg, setStudentMsg] = useState("");
const [banner, setBanner] = useState("");
const [saving, setSaving] = useState(false) // Step 1: Levels state;
const [levelForm, setLevelForm] = useState({ levelCode: "", title: "" }) // Step 2: Courses state;
const [showCourseOpt, setShowCourseOpt] = useState(false);
const [courseForm, setCourseForm] = useState({ courseCode: "", title: "", description: "" }) // Step 3: Majors state;
const [showMajorOpt, setShowMajorOpt] = useState(false);
const [majorCoursePick, setMajorCoursePick] = useState("");
const [majorForm, setMajorForm] = useState({ majorCode: "", title: "", description: "", courseIds: [] as string[], }) // Step 4: Students state;
const [studentCoursePick, setStudentCoursePick] = useState("");
const [studentSearch, setStudentSearch] = useState("");
const [qrStudent, setQrStudent] = useState<StudentItem | null>(null);
const [studentForm, setStudentForm] = useState({ uniqueCode: "", name: "", phone: "", email: "", academicYear: "2026", levelId: "", majorId: "", courseIds: [] as string[], parentCode: "", parentName: "", parentPhone: "", }) // Step 5: Classes & Placement state;
const [classForm, setClassForm] = useState({ levelId: "", classCode: "", title: "", room: "" });
const [targetClassId, setTargetClassId] = useState("");
const [filterMajorId, setFilterMajorId] = useState("");
const [filterYear, setFilterYear] = useState("");
const [placementSearch, setPlacementSearch] = useState("");
const [selectedStudentIds, setSelectedStudentIds] = useState<number[]>([]);
const [expandedClassId, setExpandedClassId] = useState<string | null>(null);
async function loadAll() {

const [levelsRes, coursesRes, majorsRes, studentsRes, classesRes] = await Promise.all([ fetch("/api/levels"), fetch("/api/courses"), fetch("/api/majors"), fetch("/api/students"), fetch("/api/classes"), ]);
const levelsData = await levelsRes.json().catch(() => []);
const coursesData = await coursesRes.json().catch(() => []);
const majorsData = await majorsRes.json().catch(() => ({ majors: [] }));
const studentsData = await studentsRes.json().catch(() => ({ students: [], meta: {} }));
const classesData = await classesRes.json().catch(() => ({ classes: [], meta: {} }));
  setLevels(Array.isArray(levelsData) ? levelsData : []);
setCourses(Array.isArray(coursesData) ? coursesData : []);
setMajors(Array.isArray(majorsData.majors) ? majorsData.majors : []);
setStudents(Array.isArray(studentsData.students) ? studentsData.students : []);
setClasses(Array.isArray(classesData.classes) ? classesData.classes : []);
setParents(studentsData.meta?.parents || []) }
useEffect(() => { loadAll() }, []);
function switchStep(step: StepKey) { setError("");
setBanner("");
setActiveStep(step) } // ---- STEP 1: LEVELS HANDLERS ---- async;
function handleCreateLevel(e: React.FormEvent) { e.preventDefault();
setError("");
setSaving(true);
try {

const res = await fetch("/api/levels", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ levelCode: levelForm.levelCode || undefined, title: levelForm.title, }), });
const data = await res.json().catch(() => ({}));
if (!res.ok) { setError(Array.isArray(data.message) ? data.message.join(", ") : data.message || "Could not create level");
return } setLevelForm({ levelCode: "", title: "" });
setBanner(`Level "${data.title}" added.`);
await loadAll() }
finally { setSaving(false) } }
async function handleDeleteLevel(id: string) {

if (!confirm("Delete this Level / Year?"));
return await fetch(`/api/levels/${id}`, { method: "DELETE" });
await loadAll() } // ---- STEP 2: COURSES HANDLERS ---- async;
function handleCreateCourse(e: React.FormEvent) { e.preventDefault();
setError("");
setSaving(true);
try {

const res = await fetch("/api/courses", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ courseCode: courseForm.courseCode || undefined, title: courseForm.title, description: courseForm.description || undefined, }), });
const data = await res.json().catch(() => ({}));
if (!res.ok) { setError(Array.isArray(data.message) ? data.message.join(", ") : data.message || "Could not create course");
return } setCourseForm({ courseCode: "", title: "", description: "" });
setBanner(`Course "${data.title}" added.`);
await loadAll() }
finally { setSaving(false) } }
async function handleDeleteCourse(id: string) {

if (!confirm("Delete this course?"));
return await fetch(`/api/courses/${id}`, { method: "DELETE" });
await loadAll() } // ---- STEP 3: MAJORS HANDLERS ---- async;
function handleCreateMajor(e: React.FormEvent) { e.preventDefault();
setError("");
setSaving(true);
try {

const res = await fetch("/api/majors", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ majorCode: majorForm.majorCode || undefined, title: majorForm.title, description: majorForm.description || undefined, courseIds: majorForm.courseIds, }), });
const data = await res.json().catch(() => ({}));
if (!res.ok) { setError(Array.isArray(data.message) ? data.message.join(", ") : data.message || "Error creating major");
return } setMajorForm({ majorCode: "", title: "", description: "", courseIds: [] });
setMajorCoursePick("");
setBanner(`Major "${data.title}" created.`);
await loadAll() }
finally { setSaving(false) } }
async function handleDeleteMajor(id: string) {

if (!confirm("Delete this major?"));
return await fetch(`/api/majors/${id}`, { method: "DELETE" });
await loadAll() } // ---- STEP 4: STUDENTS HANDLERS ---- async;
function handleCreateStudent(e: React.FormEvent) { e.preventDefault();
setError("");
setStudentMsg("");
if (!studentForm.name.trim()) { setError("Please enter Student Name at the top of the form first.");
return } setSaving(true);
try {

const res = await fetch("/api/students", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ uniqueCode: studentForm.uniqueCode?.trim() || undefined, name: studentForm.name.trim(), phone: studentForm.phone?.trim() || undefined, email: studentForm.email?.trim() || undefined, academicYear: studentForm.academicYear?.trim() || undefined, levelId: studentForm.levelId || undefined, majorId: studentForm.majorId || undefined, courseIds: studentForm.courseIds, parentCode: studentForm.parentCode?.trim() || undefined, parentName: studentForm.parentName?.trim() || undefined, parentPhone: studentForm.parentPhone?.trim() || undefined, }), });
const data = await res.json().catch(() => ({}));
if (!res.ok) { setError(Array.isArray(data.message) ? data.message.join(", ") : data.message || `Error (${res.status}) creating student`);
return } setStudentMsg(`Created student: ${data.name || studentForm.name} (${data.uniqueCode || "QR Ready"})`);
setStudentForm({ uniqueCode: "", name: "", phone: "", email: "", academicYear: studentForm.academicYear || "2026", levelId: "", majorId: "", courseIds: [], parentCode: "", parentName: "", parentPhone: "", });
await loadAll() }
catch { setError("Cannot reach backend server (port 8000). Check that hinthar-core-backend is running.") }
finally { setSaving(false) } }
async function handleToggleFreeze(s: StudentItem) {

await fetch(`/api/students/${s.id}/freeze`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isFrozen: !s.isFrozen }), });
await loadAll() }
async function handleDeleteStudent(id: number) {

if (!confirm("Delete this student permanently?"));
return await fetch(`/api/students/${id}`, { method: "DELETE" });
await loadAll() } // ---- STEP 5: CLASSES & PLACEMENT HANDLERS ---- async;
function handleCreateClass(e: React.FormEvent) { e.preventDefault();
setError("");
setSaving(true);
try {

const res = await fetch("/api/classes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ levelId: classForm.levelId || undefined, classCode: classForm.classCode || undefined, title: classForm.title, room: classForm.room || undefined, }), });
const data = await res.json().catch(() => ({}));
if (!res.ok) { setError(Array.isArray(data.message) ? data.message.join(", ") : data.message || "Error creating class");
return } setClassForm({ levelId: "", classCode: "", title: "", room: "" });
setBanner(`Class "${data.title}" created.`);
await loadAll() }
finally { setSaving(false) } }
async function assignIdsToClass(ids: number[], msg: string) {

if (!targetClassId || ids.length === 0);
return setSaving(true);
setBanner("");
try {

await fetch(`/api/classes/${targetClassId}/assign-students`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ studentIds: ids }), });
setSelectedStudentIds((prev) => prev.filter((id) => !ids.includes(id)));
setExpandedClassId(targetClassId);
setBanner(msg);
await loadAll() }
finally { setSaving(false) } }
async function handleRemoveStudentFromClass(classId: string, studentId: number) {

await fetch(`/api/classes/${classId}/students/${studentId}`, { method: "DELETE" });
await loadAll() }
async function handleDeleteClass(id: string) {

if (!confirm("Delete this class?"));
return await fetch(`/api/classes/${id}`, { method: "DELETE" });
await loadAll() }
const availableMajorCourses = courses.filter((c) => !majorForm.courseIds.includes(c.id));
const chosenMajorObj = majors.find((m) => m.id === studentForm.majorId);
const majorSubjectOptions = (chosenMajorObj?.courses || []).filter( (c) => !studentForm.courseIds.includes(c.id) );
const getStudentCourses = (s: StudentItem) => s.courses && s.courses.length > 0 ? s.courses : s.course ? [s.course] : [];
const filteredStudents = students.filter((s) => {

const q = studentSearch.toLowerCase();
if (!q);
return true;
return ( s.name.toLowerCase().includes(q) || s.uniqueCode.toLowerCase().includes(q) || (s.academicYear || "").toLowerCase().includes(q) || (s.major?.title || "").toLowerCase().includes(q) || (s.className || "").toLowerCase().includes(q) );
});
const majorYearMatchedStudents = students.filter((s) => {

if (filterMajorId && s.majorId !== filterMajorId);
return false;
if (filterYear && !(s.academicYear || "").toLowerCase().includes(filterYear.toLowerCase()));
return false;
if (targetClassId && s.enrollments?.some((e) => e.classGroup.id === targetClassId));
return false;
return true;
});
const visibleCandidates = majorYearMatchedStudents.filter((s) => {

const q = placementSearch.trim().toLowerCase();
if (!q);
return true;
return s.name.toLowerCase().includes(q) || s.uniqueCode.toLowerCase().includes(q);
});
const filterMajorObj = majors.find((m) => m.id === filterMajorId);
const targetClassObj = classes.find((c) => c.id === targetClassId);
const STEPS: { key: StepKey; num: string; label: string; count: number }[] = [ { key: "levels", num: "Step 1", label: "Levels / Years", count: levels.length }, { key: "courses", num: "Step 2", label: "Courses (Subjects)", count: courses.length }, { key: "majors", num: "Step 3", label: "Majors", count: majors.length }, { key: "students", num: "Step 4", label: "Students & Year", count: students.length }, { key: "classes", num: "Step 5", label: "Classes & Placement", count: classes.length }, ];
return ( <AdminShell title="Academic Setup & Student Placement"> {/* Unified 5-Step Bar */} <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"> {STEPS.map((st) => {

const active = activeStep === st.key;
return ( <button key={st.key}
type="button" onClick={() => switchStep(st.key)} className={`text-left rounded-xl border p-4 transition ${ active ? "bg-zinc-950 border-zinc-950 shadow-sm text-white" : "bg-white border-zinc-200 hover:border-zinc-400" }`} > <div className="flex items-center justify-between"> <span className={`text-[11px] font-mono uppercase ${active ? "text-white" : "text-white"}`}> {st.num} </span> <span className={`text-xs font-mono px-2 py-0.5 rounded ${ active ? "bg-zinc-800 text-white" : "bg-zinc-100 text-white" }`} > {st.count} </span> </div> <p className="font-semibold text-sm mt-1">{st.label}</p> </button> ) })} </div> {error && ( <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div> )} {banner && ( <div className="p-3 rounded-lg bg-zinc-900 text-white border border-zinc-900 text-sm"> {banner} </div> )} {/* ==================== STEP 1: LEVELS / YEARS ==================== */} {activeStep === "levels" && ( <div className="space-y-6"> <form onSubmit={handleCreateLevel} className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4"> <h2 className={`text-sm font-semibold uppercase tracking-wider text-zinc-600 ${darkMode ? "text-white" : "text-zinc-900"}`}> 1. Levels / Years (Year 7-9, K Level, L Level, O Level, A Level) </h2> <div className="flex flex-col space-y-3 max-w-xl"> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Level / Year Name *</label> <input required placeholder="e.g. IGCSE Level" value={levelForm.title} onChange={(e) => setLevelForm({ ...levelForm, title: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Level Code (Optional)</label> <input placeholder="Auto-generated if empty" value={levelForm.levelCode} onChange={(e) => setLevelForm({ ...levelForm, levelCode: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> </div> <div className="flex justify-between items-center max-w-xl"> <button type="button" onClick={() => switchStep("courses")} className={`text-xs font-mono text-zinc-600 hover:text-zinc-900 underline ${darkMode ? "text-white" : "text-zinc-900"}`} > Next: Step 2 (Courses) &rarr; </button> <button type="submit" disabled={saving} className="px-5 py-2 rounded-md bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50" > {saving ? "Saving..." : "+ Add Level / Year"} </button> </div> </form> <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden"> <table className="w-full text-sm text-left"> <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-mono uppercase text-zinc-500"> <tr> <th className="px-4 py-3">Code</th> <th className="px-4 py-3">Level / Year</th> <th className="px-4 py-3">Classes</th> <th className="px-4 py-3">Students</th> <th className="px-4 py-3 text-right">Action</th> </tr> </thead> <tbody className="divide-y divide-zinc-100"> {levels.map((lvl) => ( <tr key={lvl.id} className="hover:bg-zinc-50"> <td className="px-4 py-3 font-mono text-xs">{lvl.levelCode}</td> <td className="px-4 py-3 font-semibold">{lvl.title}</td> <td className="px-4 py-3"> {lvl.classes && lvl.classes.length > 0 ? ( <div className="flex flex-wrap gap-1"> {lvl.classes.map((c) => ( <span key={c.id} className="px-2 py-0.5 rounded bg-zinc-900 text-white border border-zinc-900 text-xs"> {c.title} </span> ))} </div> ) : ( <span className={`text-xs text-zinc-400 ${darkMode ? "text-white" : "text-zinc-900"}`}>-</span> )} </td> <td className="px-4 py-3 font-mono">{lvl._count?.students ?? 0}</td> <td className="px-4 py-3 text-right"> <button onClick={() => handleDeleteLevel(lvl.id)} className={`text-xs text-red-600 hover:underline ${darkMode ? "text-white" : "text-zinc-900"}`}> Delete </button> </td> </tr> ))} </tbody> </table> </div> </div> )} {/* ==================== STEP 2: COURSES ==================== */} {activeStep === "courses" && ( <div className="space-y-6"> <form onSubmit={handleCreateCourse} className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4"> <div className="flex items-center justify-between max-w-xl"> <h2 className={`text-sm font-semibold uppercase tracking-wider text-zinc-600 ${darkMode ? "text-white" : "text-zinc-900"}`}> 2. Create Course / Subject </h2> <button type="button" onClick={() => setShowCourseOpt(!showCourseOpt)} className={`text-xs font-mono text-zinc-600 underline hover:text-zinc-900 ${darkMode ? "text-white" : "text-zinc-900"}`} > {showCourseOpt ? "- Hide Optional Fields" : "+ Optional Code & Notes"} </button> </div> <div className="flex flex-col space-y-3 max-w-xl"> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Course / Subject Name *</label> <input required placeholder="e.g. Biology, Chemistry, Constitutional Law" value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> {showCourseOpt && ( <> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Course Code (Optional)</label> <input placeholder="Auto-generated if empty" value={courseForm.courseCode} onChange={(e) => setCourseForm({ ...courseForm, courseCode: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Optional Notes</label> <input placeholder="Syllabus or credits" value={courseForm.description} onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> </> )} </div> <div className="flex justify-between items-center max-w-xl"> <button type="button" onClick={() => switchStep("majors")} className={`text-xs font-mono text-zinc-600 hover:text-zinc-900 underline ${darkMode ? "text-white" : "text-zinc-900"}`} > Next: Step 3 (Majors) &rarr; </button> <button type="submit" disabled={saving} className="px-5 py-2 rounded-md bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50" > {saving ? "Saving..." : "+ Add Course"} </button> </div> </form> <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden"> <table className="w-full text-sm text-left"> <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-mono uppercase text-zinc-500"> <tr> <th className="px-4 py-3">Code</th> <th className="px-4 py-3">Course / Subject</th> <th className="px-4 py-3">Used In Majors</th> <th className="px-4 py-3">Students</th> <th className="px-4 py-3 text-right">Action</th> </tr> </thead> <tbody className="divide-y divide-zinc-100"> {courses.length === 0 ? ( <tr> <td colSpan={5} className="px-4 py-8 text-center text-zinc-400">No courses created yet.</td> </tr> ) : ( courses.map((c) => ( <tr key={c.id} className="hover:bg-zinc-50"> <td className="px-4 py-3 font-mono text-xs">{c.courseCode}</td> <td className="px-4 py-3 font-medium"> {c.title} {c.description && <p className={`text-xs text-zinc-500 font-normal ${darkMode ? "text-white" : "text-zinc-900"}`}>{c.description}</p>} </td> <td className="px-4 py-3"> {c.majors && c.majors.length > 0 ? ( <div className="flex flex-wrap gap-1"> {c.majors.map((m) => ( <span key={m.id} className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-800 text-xs"> {m.title} </span> ))} </div> ) : ( "-" )} </td> <td className="px-4 py-3 font-mono">{c._count?.students ?? 0}</td> <td className="px-4 py-3 text-right"> <button onClick={() => handleDeleteCourse(c.id)} className={`text-xs text-red-600 hover:underline ${darkMode ? "text-white" : "text-zinc-900"}`}> Delete </button> </td> </tr> )) )} </tbody> </table> </div> </div> )} {/* ==================== STEP 3: MAJORS ==================== */} {activeStep === "majors" && ( <div className="space-y-6"> <form onSubmit={handleCreateMajor} className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4"> <div className="flex items-center justify-between max-w-xl"> <h2 className={`text-sm font-semibold uppercase tracking-wider text-zinc-600 ${darkMode ? "text-white" : "text-zinc-900"}`}> 3. Create Major & Link Courses </h2> <button type="button" onClick={() => setShowMajorOpt(!showMajorOpt)} className={`text-xs font-mono text-zinc-600 underline hover:text-zinc-900 ${darkMode ? "text-white" : "text-zinc-900"}`} > {showMajorOpt ? "- Hide Optional Fields" : "+ Optional Code & Notes"} </button> </div> <div className="flex flex-col space-y-3 max-w-xl"> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Major Title *</label> <input required placeholder="e.g. Medicine, Law, Engineering" value={majorForm.title} onChange={(e) => setMajorForm({ ...majorForm, title: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> <div className="space-y-2"> <label className="block text-xs font-mono uppercase text-zinc-500"> Add Courses to Major (One by One) </label> <select value={majorCoursePick} onChange={(e) => {

const id = e.target.value;
if (!id);
return setMajorForm((prev) => ({ ...prev, courseIds: prev.courseIds.includes(id) ? prev.courseIds : [...prev.courseIds, id], }));
setMajorCoursePick("") }} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm bg-white" > <option value="">-- Choose a Course --</option> {availableMajorCourses.map((c) => ( <option key={c.id} value={c.id}> {c.title} ({c.courseCode}) </option> ))} </select> {majorForm.courseIds.length > 0 && ( <div className="flex flex-wrap gap-1.5 pt-1"> {majorForm.courseIds.map((id) => {

const c = courses.find((item) => item.id === id);
return ( <span key={id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-900 text-white text-xs" > {c ? c.title : id} <button type="button" onClick={() => setMajorForm((prev) => ({ ...prev, courseIds: prev.courseIds.filter((x) => x !== id), })) } className="text-zinc-400 hover: font-bold" > x </button> </span> ) })} </div> )} </div> {showMajorOpt && ( <> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Major Code (Optional)</label> <input placeholder="Auto-generated if empty" value={majorForm.majorCode} onChange={(e) => setMajorForm({ ...majorForm, majorCode: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Optional Notes</label> <input placeholder="Major notes" value={majorForm.description} onChange={(e) => setMajorForm({ ...majorForm, description: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> </> )} </div> <div className="flex justify-between items-center max-w-xl"> <button type="button" onClick={() => switchStep("students")} className={`text-xs font-mono text-zinc-600 hover:text-zinc-900 underline ${darkMode ? "text-white" : "text-zinc-900"}`} > Next: Step 4 (Students) &rarr; </button> <button type="submit" disabled={saving} className="px-5 py-2 rounded-md bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50" > {saving ? "Saving..." : "+ Create Major"} </button> </div> </form> <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden"> <table className="w-full text-sm text-left"> <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-mono uppercase text-zinc-500"> <tr> <th className="px-4 py-3">Code</th> <th className="px-4 py-3">Major</th> <th className="px-4 py-3">Courses Included</th> <th className="px-4 py-3">Students</th> <th className="px-4 py-3 text-right">Action</th> </tr> </thead> <tbody className="divide-y divide-zinc-100"> {majors.length === 0 ? ( <tr> <td colSpan={5} className="px-4 py-8 text-center text-zinc-400">No majors created yet.</td> </tr> ) : ( majors.map((m) => ( <tr key={m.id} className="hover:bg-zinc-50"> <td className="px-4 py-3 font-mono text-xs">{m.majorCode}</td> <td className="px-4 py-3 font-semibold">{m.title}</td> <td className="px-4 py-3"> {m.courses && m.courses.length > 0 ? ( <div className="flex flex-wrap gap-1"> {m.courses.map((c) => ( <span key={c.id} className="px-2 py-0.5 rounded bg-zinc-100 border border-zinc-200 text-xs"> {c.title} </span> ))} </div> ) : ( "-" )} </td> <td className="px-4 py-3 font-mono">{m._count?.students ?? 0}</td> <td className="px-4 py-3 text-right"> <button onClick={() => handleDeleteMajor(m.id)} className={`text-xs text-red-600 hover:underline ${darkMode ? "text-white" : "text-zinc-900"}`}> Delete </button> </td> </tr> )) )} </tbody> </table> </div> </div> )} {/* ==================== STEP 4: STUDENTS & YEAR ==================== */} {activeStep === "students" && ( <div className="space-y-6"> <form noValidate onSubmit={handleCreateStudent} className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4"> <h2 className={`text-sm font-semibold uppercase tracking-wider text-zinc-600 ${darkMode ? "text-white" : "text-zinc-900"}`}> 4. Register Student (Attend Year, Major & Subjects) </h2> <div className="flex flex-col space-y-3 max-w-xl"> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Student ID (Optional)</label> <input placeholder="Auto-generated if empty" value={studentForm.uniqueCode} onChange={(e) => setStudentForm({ ...studentForm, uniqueCode: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Student Name *</label> <input required placeholder="e.g. Aung Kyaw" value={studentForm.name} onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Attend Year *</label> <input required list="year-options" placeholder="e.g. 2026" value={studentForm.academicYear} onChange={(e) => setStudentForm({ ...studentForm, academicYear: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> <datalist id="year-options"> <option value="2025" /> <option value="2026" /> <option value="2027" /> <option value="2025-2026" /> <option value="2026-2027" /> </datalist> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Level (Year 7..A Level)</label> <select value={studentForm.levelId} onChange={(e) => setStudentForm({ ...studentForm, levelId: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm bg-white" > <option value="">-- Choose Level --</option> {levels.map((lvl) => ( <option key={lvl.id} value={lvl.id}> {lvl.title} </option> ))} </select> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Student Phone</label> <input placeholder="09..." value={studentForm.phone} onChange={(e) => setStudentForm({ ...studentForm, phone: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1"> Student Major * </label> <select value={studentForm.majorId} onChange={(e) => { setStudentForm({ ...studentForm, majorId: e.target.value, courseIds: [] });
setStudentCoursePick("") }} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm bg-white" > <option value="">-- Choose Student Major --</option> {majors.map((m) => ( <option key={m.id} value={m.id}> {m.title} ({m.majorCode}) </option> ))} </select> </div> <div className="space-y-2"> <label className="block text-xs font-mono uppercase text-zinc-500"> Subjects Belonging to Major (Choose One by One) </label> <select disabled={!studentForm.majorId} value={studentCoursePick} onChange={(e) => {

const id = e.target.value;
if (!id);
return setStudentForm((prev) => ({ ...prev, courseIds: prev.courseIds.includes(id) ? prev.courseIds : [...prev.courseIds, id], }));
setStudentCoursePick("") }} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm bg-white disabled:bg-zinc-100 disabled:text-zinc-400" > <option value=""> {!studentForm.majorId ? "-- Select a Major First --" : majorSubjectOptions.length === 0 ? "-- No More Subjects in Major --" : "-- Choose Subject from Major --"} </option> {majorSubjectOptions.map((c) => ( <option key={c.id} value={c.id}> {c.title} ({c.courseCode}) </option> ))} </select> {studentForm.courseIds.length > 0 && ( <div className="flex flex-wrap gap-1.5 pt-1"> {studentForm.courseIds.map((id) => {

const c = courses.find((item) => item.id === id);
return ( <span key={id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-900 text-white text-xs" > {c ? c.title : id} <button type="button" onClick={() => setStudentForm((prev) => ({ ...prev, courseIds: prev.courseIds.filter((x) => x !== id), })) } className="text-zinc-400 hover: font-bold" > x </button> </span> ) })} </div> )} </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Student Email (Optional)</label> <input type="email" placeholder="student@hinthar.edu.mm" value={studentForm.email} onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Parent ID (Optional)</label> <input list="parent-list" placeholder="e.g. PAR-001" value={studentForm.parentCode} onChange={(e) => setStudentForm({ ...studentForm, parentCode: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> <datalist id="parent-list"> {parents.map((p) => ( <option key={p.id} value={p.parentCode}>{p.name}</option> ))} </datalist> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Parent Name</label> <input placeholder="U Kyaw Zin" value={studentForm.parentName} onChange={(e) => setStudentForm({ ...studentForm, parentName: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Parent Phone</label> <input placeholder="09..." value={studentForm.parentPhone} onChange={(e) => setStudentForm({ ...studentForm, parentPhone: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> </div> <div className="flex justify-between items-center max-w-xl"> <button type="button" onClick={() => switchStep("classes")} className={`text-xs font-mono text-zinc-600 hover:text-zinc-900 underline ${darkMode ? "text-white" : "text-zinc-900"}`} > Next: Step 5 (Classes & Placement) &rarr; </button> <button type="submit" disabled={saving} className="px-5 py-2 rounded-md bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50" > {saving ? "Saving & Generating QR..." : "+ Create Student & Generate QR"} </button> </div> {error && ( <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium"> {error} </div> )} {studentMsg && ( <div className="p-3 rounded-lg bg-zinc-900 text-white border border-zinc-900 text-xs font-medium"> {studentMsg} </div> )} </form> <div> <input placeholder="Search by Student ID, name, year, major, or class..." value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} className="w-full md:w-96 border border-zinc-300 rounded-md px-3 py-2 text-sm bg-white" /> </div> <div className="bg-white border border-zinc-200 rounded-xl overflow-x-auto"> <table className="w-full text-sm text-left"> <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-mono uppercase text-zinc-500"> <tr> <th className="px-4 py-3">ID</th> <th className="px-4 py-3">Name</th> <th className="px-4 py-3">Year / Level</th> <th className="px-4 py-3">Major</th> <th className="px-4 py-3">Chosen Subjects</th> <th className="px-4 py-3">Assigned Class</th> <th className="px-4 py-3">Status</th> <th className="px-4 py-3">QR</th> <th className="px-4 py-3 text-right">Actions</th> </tr> </thead> <tbody className="divide-y divide-zinc-100"> {filteredStudents.length === 0 ? ( <tr> <td colSpan={9} className="px-4 py-8 text-center text-zinc-400">No students found.</td> </tr> ) : ( filteredStudents.map((s) => {

const studentCourses = getStudentCourses(s);
const assignedClass = s.enrollments?.[0]?.classGroup?.title || s.className;
return ( <tr key={s.id} className={s.isFrozen ? "bg-sky-50/40" : "hover:bg-zinc-50"}> <td className="px-4 py-3 font-mono text-xs">{s.uniqueCode}</td> <td className="px-4 py-3 font-medium">{s.name}</td> <td className="px-4 py-3 font-mono text-xs"> {s.academicYear || "-"} {s.level && <p className="text-zinc-500 font-sans">{s.level.title}</p>} </td> <td className="px-4 py-3"> {s.major ? ( <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-800 text-xs"> {s.major.title} </span> ) : ( "-" )} </td> <td className="px-4 py-3"> {studentCourses.length === 0 ? ( "-" ) : ( <div className="flex flex-wrap gap-1"> {studentCourses.map((c) => ( <span key={c.id} className="px-2 py-0.5 rounded bg-zinc-100 border border-zinc-200 text-xs"> {c.title} </span> ))} </div> )} </td> <td className="px-4 py-3"> {assignedClass ? ( <span className="px-2 py-0.5 rounded bg-zinc-900 text-white border border-zinc-900 text-xs"> {assignedClass} </span> ) : ( <span className={`text-xs text-amber-600 font-mono ${darkMode ? "text-white" : "text-zinc-900"}`}>Unassigned</span> )} </td> <td className="px-4 py-3 font-mono text-xs"> {s.isFrozen ? ( <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-800 font-semibold">FROZEN</span> ) : ( <span className="px-2 py-0.5 rounded bg-zinc-900 text-white">ACTIVE</span> )} </td> <td className="px-4 py-3"> {s.qrCodeData ? ( <button onClick={() => setQrStudent(s)} className="px-2.5 py-1 rounded bg-zinc-900 text-xs hover:bg-zinc-700 text-white" > QR </button> ) : ( "-" )} </td> <td className="px-4 py-3 text-right space-x-2"> <button onClick={() => handleToggleFreeze(s)} className={`text-xs text-sky-700 hover:underline font-medium ${darkMode ? "text-white" : "text-zinc-900"}`} > {s.isFrozen ? "Unfreeze" : "Freeze"} </button> <button onClick={() => handleDeleteStudent(s.id)} className={`text-xs text-red-600 hover:underline font-medium ${darkMode ? "text-white" : "text-zinc-900"}`} > Delete </button> </td> </tr> ) }) )} </tbody> </table> </div> </div> )} {/* ==================== STEP 5: CLASSES & PLACEMENT ==================== */} {activeStep === "classes" && ( <div className="space-y-6"> <form onSubmit={handleCreateClass} className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4"> <h2 className={`text-sm font-semibold uppercase tracking-wider text-zinc-600 ${darkMode ? "text-white" : "text-zinc-900"}`}> 5A. Create Class (K3, K4, L1, L2, L2A, L2B...) </h2> <div className="flex flex-col space-y-3 max-w-xl"> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Level / Year</label> <select value={classForm.levelId} onChange={(e) => setClassForm({ ...classForm, levelId: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm bg-white" > <option value="">-- Choose Level --</option> {levels.map((lvl) => ( <option key={lvl.id} value={lvl.id}> {lvl.title} </option> ))} </select> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Class Name *</label> <input required placeholder="e.g. K3, K4, L2A, L2B" value={classForm.title} onChange={(e) => setClassForm({ ...classForm, title: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Class Code (Optional)</label> <input placeholder="Auto-generated if empty" value={classForm.classCode} onChange={(e) => setClassForm({ ...classForm, classCode: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Room (Optional)</label> <input placeholder="e.g. Room 201" value={classForm.room} onChange={(e) => setClassForm({ ...classForm, room: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> </div> <div className="flex justify-end max-w-xl"> <button type="submit" disabled={saving} className="px-5 py-2 rounded-md bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50" > {saving ? "Saving..." : "+ Create Class"} </button> </div> </form> <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4"> <h2 className={`text-sm font-semibold uppercase tracking-wider text-zinc-600 ${darkMode ? "text-white" : "text-zinc-900"}`}> 5B. Place Students into Class (By Major or One-by-One) </h2> <div className="flex flex-col space-y-3 max-w-xl"> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">1. Target Class *</label> <select value={targetClassId} onChange={(e) => { setTargetClassId(e.target.value);
setSelectedStudentIds([]) }} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm bg-white" > <option value="">-- Choose Target Class --</option> {classes.map((cls) => ( <option key={cls.id} value={cls.id}> {cls.level ? `${cls.level.title} - ` : ""}{cls.title} </option> ))} </select> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">2. Select Major (e.g. Law)</label> <select value={filterMajorId} onChange={(e) => { setFilterMajorId(e.target.value);
setSelectedStudentIds([]) }} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm bg-white" > <option value="">All Majors</option> {majors.map((m) => ( <option key={m.id} value={m.id}> {m.title} </option> ))} </select> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">3. Filter by Attend Year</label> <input placeholder="e.g. 2026" value={filterYear} onChange={(e) => setFilterYear(e.target.value)} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">4. Search Student</label> <input placeholder="Name or ID..." value={placementSearch} onChange={(e) => setPlacementSearch(e.target.value)} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> </div> {filterMajorId && ( <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-200 bg-sky-50/70 px-4 py-3"> <div className={`text-xs text-sky-950 ${darkMode ? "text-white" : "text-zinc-900"}`}> <span className="font-semibold">{majorYearMatchedStudents.length} student(s)</span> taking{" "} <span className="font-semibold">{filterMajorObj?.title}</span> {filterYear ? ` (${filterYear})` : ""} available to place {targetClassObj ? ` into ${targetClassObj.title}` : ""}. </div> <button type="button" disabled={!targetClassId || majorYearMatchedStudents.length === 0 || saving} onClick={() => assignIdsToClass( majorYearMatchedStudents.map((s) => s.id), `Placed all ${majorYearMatchedStudents.length} ${filterMajorObj?.title || ""} student(s) into ${targetClassObj?.title || "class"}.` ) } className="px-4 py-1.5 rounded-md bg-sky-700 text-xs font-semibold hover:bg-sky-600 disabled:opacity-40" > {saving ? "Placing..." : `+ Place All ${filterMajorObj?.title || ""} Students (${majorYearMatchedStudents.length})`} </button> </div> )} <div className="border border-zinc-200 rounded-lg max-h-64 overflow-y-auto divide-y divide-zinc-100"> {visibleCandidates.length === 0 ? ( <p className="p-4 text-xs text-zinc-400 text-center">No matching students available to place.</p> ) : ( visibleCandidates.map((s) => {

const checked = selectedStudentIds.includes(s.id);
return ( <div key={s.id} className="flex items-center justify-between px-3.5 py-2.5 text-sm hover:bg-zinc-50" > <label className="flex items-center gap-3 cursor-pointer flex-1"> <input type="checkbox" checked={checked} onChange={() => setSelectedStudentIds((prev) => prev.includes(s.id) ? prev.filter((x) => x !== s.id) : [...prev, s.id] ) } /> <span className="font-mono text-xs text-zinc-500">{s.uniqueCode}</span> <span className="font-medium">{s.name}</span> </label> <div className="flex items-center gap-2 text-xs"> {s.academicYear && ( <span className="px-2 py-0.5 rounded bg-zinc-100 font-mono">{s.academicYear}</span> )} {s.major && ( <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-800"> {s.major.title} </span> )} <button type="button" disabled={!targetClassId || saving} onClick={() => assignIdsToClass( [s.id], `Placed ${s.name} (${s.uniqueCode}) into ${targetClassObj?.title || "class"}.` ) } className="ml-2 px-2.5 py-1 rounded border border-zinc-300 bg-white hover:bg-zinc-900 hover: disabled:opacity-40 text-white" > + Add </button> </div> </div> ) }) )} </div> <div className="flex items-center justify-between"> <span className={`text-xs font-mono text-zinc-500 ${darkMode ? "text-white" : "text-zinc-900"}`}>Checked: {selectedStudentIds.length} student(s)</span> <button type="button" disabled={!targetClassId || selectedStudentIds.length === 0 || saving} onClick={() => assignIdsToClass( selectedStudentIds, `Placed ${selectedStudentIds.length} selected student(s) into ${targetClassObj?.title || "class"}.` ) } className="px-5 py-2 rounded-md bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-900 text-white disabled:opacity-40" > {saving ? "Placing..." : `+ Place Checked Students (${selectedStudentIds.length})`} </button> </div> </div> <div className="bg-white border border-zinc-200 rounded-xl overflow-x-auto"> <table className="w-full text-sm text-left"> <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-mono uppercase text-zinc-500"> <tr> <th className="px-4 py-3">Level</th> <th className="px-4 py-3">Class</th> <th className="px-4 py-3">Code</th> <th className="px-4 py-3">Room</th> <th className="px-4 py-3">Placed Students</th> <th className="px-4 py-3 text-right">Actions</th> </tr> </thead> <tbody className="divide-y divide-zinc-100"> {classes.length === 0 ? ( <tr> <td colSpan={6} className="px-4 py-8 text-center text-zinc-400">No classes created yet.</td> </tr> ) : ( classes.map((cls) => {

const isExpanded = expandedClassId === cls.id;
const roster = cls.enrollments || [];
return ( <React.Fragment key={cls.id}> <tr className="hover:bg-zinc-50"> <td className="px-4 py-3 text-xs text-zinc-600">{cls.level?.title || "-"}</td> <td className="px-4 py-3 font-bold">{cls.title}</td> <td className="px-4 py-3 font-mono text-xs">{cls.classCode}</td> <td className="px-4 py-3 font-mono text-xs">{cls.room || "-"}</td> <td className="px-4 py-3"> <button type="button" onClick={() => setExpandedClassId(isExpanded ? null : cls.id)} className="px-2.5 py-1 rounded bg-zinc-900 text-white border border-zinc-900 text-xs font-medium hover:bg-zinc-900 text-white" > {roster.length} Student(s) {isExpanded ? "▲" : "▼"} </button> </td> <td className="px-4 py-3 text-right"> <button onClick={() => handleDeleteClass(cls.id)} className={`text-xs text-red-600 hover:underline ${darkMode ? "text-white" : "text-zinc-900"}`}> Delete </button> </td> </tr> {isExpanded && ( <tr> <td colSpan={6} className="bg-zinc-50 px-6 py-3"> {roster.length === 0 ? ( <p className={`text-xs text-zinc-400 ${darkMode ? "text-white" : "text-zinc-900"}`}>No students placed in {cls.title} yet.</p> ) : ( <div className="flex flex-wrap gap-2"> {roster.map(({ student }) => ( <span key={student.id} className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white border border-zinc-200 text-xs" > <span className="font-mono text-zinc-500">{student.uniqueCode}</span> <span className="font-medium">{student.name}</span> {student.major && ( <span className="text-sky-700">({student.major.title})</span> )} <button type="button" onClick={() => handleRemoveStudentFromClass(cls.id, student.id)} className="text-red-500 hover:text-red-700 font-bold ml-1" title="Remove from class" > x </button> </span> ))} </div> )} </td> </tr> )} </React.Fragment> ) }) )} </tbody> </table> </div> </div> )} {qrStudent && qrStudent.qrCodeData && ( <div onClick={() => setQrStudent(null)} className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 text-white" > <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-xl p-6 max-w-sm w-full space-y-4 text-center shadow-xl" > <div> <p className={`text-xs font-mono uppercase text-zinc-500 ${darkMode ? "text-white" : "text-zinc-900"}`}>Gate Check-In Pass</p> <h3 className={`text-lg font-bold mt-1 ${darkMode ? "text-white" : "text-zinc-900"}`}>{qrStudent.name}</h3> <p className={`text-xs font-mono text-zinc-600 ${darkMode ? "text-white" : "text-zinc-900"}`}> {qrStudent.uniqueCode} {qrStudent.academicYear ? `• ${qrStudent.academicYear}` : ""} </p> </div> <img src={qrStudent.qrCodeData} alt={`QR for ${qrStudent.name}`} className="mx-auto w-56 h-56 border border-zinc-200 rounded-lg p-2" /> <div className="flex gap-2 justify-center"> <a href={qrStudent.qrCodeData} download={`${qrStudent.uniqueCode}-${qrStudent.name.replace(/\s+/g, "_")}.png`} className="px-4 py-2 rounded-md bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800" > Download PNG </a> <button onClick={() => setQrStudent(null)} className="px-4 py-2 rounded-md border border-zinc-300 text-sm hover:bg-zinc-100" > Close </button> </div> </div> </div> )} </AdminShell> )
}