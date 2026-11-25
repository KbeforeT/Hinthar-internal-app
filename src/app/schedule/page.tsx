"use client";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
type StudentRef = {
  id: number;
  name?: string;
  fullName?: string;
  studentCode?: string;
  code?: string;
  };
  type ScheduleItem = {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room: string;
  teacher: {
  id: string;
  fullName: string;
  };
  classGroup: {
  id: string;
  title: string;
  classCode: string;
  enrollments: {
  student: StudentRef;
  }[]
  }
}
type MetaData = {
  classes: {
  id: string;
  title: string;
  }[];
  teachers: {
  id: string;
  fullName: string;
  }[];
  students: StudentRef[];
}
const DAYS = [ { id: 1, label: "Mon" }, { id: 2, label: "Tue" }, { id: 3, label: "Wed" }, { id: 4, label: "Thu" }, { id: 5, label: "Fri" }, { id: 6, label: "Sat" }, { id: 7, label: "Sun" },
];
function studentLabel(s: StudentRef) {

return s.fullName || s.name || s.studentCode || s.code || String(s.id);
}
export default function SchedulePage() {

const [darkMode, setDarkMode] = useState(false);
const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
const [meta, setMeta] = useState<MetaData>({ classes: [], teachers: [], students: [] });
const [filterTeacher, setFilterTeacher] = useState("");
const [filterStudent, setFilterStudent] = useState("");
const [selectedSlot, setSelectedSlot] = useState<ScheduleItem | null>(null);
const [error, setError] = useState("");
const [submitting, setSubmitting] = useState(false);
const [form, setForm] = useState({ className: "", teacherName: "", dayOfWeek: 1, startTime: "09:00", endTime: "11:00", room: "", studentIds: [] as number[], });
async function loadData() {

const res = await fetch("/api/schedules");
const data = await res.json();
setSchedules(Array.isArray(data.schedules) ? data.schedules : []);
if (data.meta);
setMeta(data.meta) }
useEffect(() => { loadData() }, []);
function toggleStudent(id: number) {

const numId = Number(id);
setForm((prev) => ({ ...prev, studentIds: prev.studentIds.includes(numId) ? prev.studentIds.filter((s) => s !== numId) : [...prev.studentIds, numId], })) }
async function handleSubmit(e: React.FormEvent) { e.preventDefault();
setError("");
setSubmitting(true);
try {

const res = await fetch("/api/schedules", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, dayOfWeek: Number(form.dayOfWeek), studentIds: form.studentIds.map(Number), }), });
const data = await res.json();
if (!res.ok) { setError(Array.isArray(data.message) ? data.message.join(", ") : data.message || "Error saving schedule");
return } setForm({ ...form, className: "", room: "", studentIds: [] });
await loadData() }
finally { setSubmitting(false) } }
async function handleDelete(id: string) {

if (!confirm("Remove this schedule slot?"));
return await fetch(`/api/schedules/${id}`, { method: "DELETE" });
if (selectedSlot?.id === id)
setSelectedSlot(null);
await loadData() }
const visibleSchedules = schedules.filter((s) => {

if (filterTeacher && s.teacher.id !== filterTeacher)
return false;
if (filterStudent && !s.classGroup.enrollments.some((e) => String(e.student.id) === filterStudent));
return false;
return true;
});
return ( <AdminShell title="Class Schedules (Students, Classes & Teachers)"> <form onSubmit={handleSubmit} className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4"> <h2 className={`text-sm font-semibold uppercase tracking-wider text-zinc-600 ${darkMode ? "text-white" : ""}`}> Create Schedule Slot </h2> {error && ( <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div> )} <div className="grid grid-cols-1 md:grid-cols-6 gap-3"> <div className="md:col-span-2"> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Class</label> <input list="class-list" required placeholder="e.g. English B1 Morning" value={form.className} onChange={(e) => setForm({ ...form, className: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> <datalist id="class-list"> {meta.classes.map((c) => <option key={c.id} value={c.title} />)} </datalist> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Teacher</label> <input list="teacher-list" required placeholder="e.g. Tr. Su Myat" value={form.teacherName} onChange={(e) => setForm({ ...form, teacherName: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> <datalist id="teacher-list"> {meta.teachers.map((t) => <option key={t.id} value={t.fullName} />)} </datalist> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Day</label> <select value={form.dayOfWeek} onChange={(e) => setForm({ ...form, dayOfWeek: Number(e.target.value) })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm bg-white" > {DAYS.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)} </select> </div> <div className="grid grid-cols-2 gap-2"> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Start</label> <input type="time" required value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className="w-full border border-zinc-300 rounded-md px-2 py-2 text-sm" /> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">End</label> <input type="time" required value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} className="w-full border border-zinc-300 rounded-md px-2 py-2 text-sm" /> </div> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Room</label> <input required placeholder="Room 201" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1.5"> Assign Students ({form.studentIds.length} selected) </label> <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto p-2 border border-zinc-200 rounded-md bg-zinc-50"> {meta.students.length === 0 ? ( <span className={`text-xs text-zinc-400 ${darkMode ? "text-white" : ""}`}>No students in database yet.</span> ) : ( meta.students.map((st) => {

const checked = form.studentIds.includes(Number(st.id));
return ( <button type="button" key={st.id} onClick={() => toggleStudent(st.id)} className={`px-2.5 py-1 rounded text-xs border ${ checked ? "bg-zinc-900 border-zinc-900" : "bg-white border-zinc-300 hover:bg-zinc-100" }`} > {studentLabel(st)} </button> ) }) )} </div> </div> <div className="flex justify-end"> <button type="submit" disabled={submitting} className="px-5 py-2 rounded-md bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50" > {submitting ? "Saving..." : "+ Save Schedule"} </button> </div> </form> <div className="flex flex-wrap gap-3 items-center"> <select value={filterTeacher} onChange={(e) => setFilterTeacher(e.target.value)} className="border border-zinc-300 rounded-md px-3 py-1.5 text-sm bg-white" > <option value="">All Teachers</option> {meta.teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)} </select> <select value={filterStudent} onChange={(e) => setFilterStudent(e.target.value)} className="border border-zinc-300 rounded-md px-3 py-1.5 text-sm bg-white" > <option value="">All Students</option> {meta.students.map((s) => <option key={s.id} value={String(s.id)}>{studentLabel(s)}</option>)} </select> </div> <div className="grid grid-cols-1 md:grid-cols-7 gap-3"> {DAYS.map((day) => {

const slots = visibleSchedules.filter((s) => s.dayOfWeek === day.id);
return ( <div key={day.id} className="bg-white border border-zinc-200 rounded-xl p-3 space-y-2 min-h-[260px]"> <div className="flex justify-between border-b border-zinc-100 pb-1.5"> <span className="font-semibold text-sm">{day.label}</span> <span className={`text-xs font-mono text-zinc-400 ${darkMode ? "text-white" : ""}`}>{slots.length}</span> </div> {slots.map((slot) => ( <div key={slot.id} onClick={() => setSelectedSlot(slot)} className="p-2.5 rounded-lg border border-zinc-200 bg-zinc-50 hover:border-zinc-400 cursor-pointer space-y-1" > <div className="flex justify-between items-center"> <span className={`text-xs font-mono font-semibold ${darkMode ? "text-white" : ""}`}>{slot.startTime}-{slot.endTime}</span> <button onClick={(e) => { e.stopPropagation(); handleDelete(slot.id) }} className={`text-xs text-zinc-400 hover:text-red-600 ${darkMode ? "text-white" : ""}`} > x </button> </div> <p className={`text-sm font-semibold leading-tight ${darkMode ? "text-white" : ""}`}>{slot.classGroup.title}</p> <p className={`text-xs text-zinc-600 ${darkMode ? "text-white" : ""}`}>{slot.teacher.fullName}</p> <div className="flex items-center justify-between pt-1"> <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-zinc-200 text-zinc-700"> {slot.room} </span> <span className="text-[11px] font-mono text-zinc-600"> {slot.classGroup.enrollments.length} students </span> </div> </div> ))} </div> ) })} </div> {selectedSlot && ( <div className="bg-white border border-zinc-300 rounded-xl p-4 space-y-2"> <div className="flex justify-between items-center"> <h3 className="font-semibold text-sm"> {selectedSlot.classGroup.title} - {selectedSlot.teacher.fullName} ({selectedSlot.room}) </h3> <button onClick={() => setSelectedSlot(null)} className={`text-xs text-zinc-500 ${darkMode ? "text-white" : ""}`}>Close</button> </div> <p className={`text-xs text-zinc-500 ${darkMode ? "text-white" : ""}`}> Enrolled Students ({selectedSlot.classGroup.enrollments.length}): </p> <div className="flex flex-wrap gap-2"> {selectedSlot.classGroup.enrollments.length === 0 ? ( <span className={`text-xs text-zinc-400 italic ${darkMode ? "text-white" : ""}`}>No students enrolled in this class yet.</span> ) : ( selectedSlot.classGroup.enrollments.map((e) => ( <span key={e.student.id} className="px-2.5 py-1 rounded-md bg-zinc-100 text-xs font-medium"> {studentLabel(e.student)} </span> )) )} </div> </div> )} </AdminShell> )
} 