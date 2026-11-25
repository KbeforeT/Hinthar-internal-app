"use client";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
type StudentOption = {
  id:
  number;
  uniqueCode:
  string;
  name:
  string;
  className?:
  string
  |
  null;
  parentId?:
  string
  |
  null;
  parent?:
  {
  parentCode:
  string;
  name:
  string
  }
  |
  null
}
type ParentItem = {
  id:
  string;
  parentCode:
  string;
  name:
  string;
  phone?:
  string
  |
  null;
  email?:
  string
  |
  null;
  accountStatus:
  string;
  students:
  {
  id:
  number;
  uniqueCode:
  string;
  name:
  string;
  className?:
  string
  |
  null
  }[]
}
export default function ParentsPage() {

const [darkMode, setDarkMode] = useState(false);
const [parents, setParents] = useState<ParentItem[]>([]);
const [students, setStudents] = useState<StudentOption[]>([]);
const [search, setSearch] = useState("");
const [studentSearch, setStudentSearch] = useState("");
const [error, setError] = useState("");
const [saving, setSaving] = useState(false);
const [form, setForm] = useState({ parentCode: "", name: "", phone: "", email: "", studentIds: [] as number[], });
async function loadData() {

const res = await fetch("/api/parents");
const data = await res.json();
setParents(Array.isArray(data.parents) ? data.parents : []);
if (data.meta?.students);
setStudents(data.meta.students) }
useEffect(() => { loadData() }, []);
function toggleStudent(id: number) {

const numId = Number(id);
setForm((prev) => ({ ...prev, studentIds: prev.studentIds.includes(numId) ? prev.studentIds.filter((s) => s !== numId) : [...prev.studentIds, numId], })) }
async function handleSubmit(e: React.FormEvent) { e.preventDefault();
setError("");
setSaving(true);
try {

const res = await fetch("/api/parents", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ parentCode: form.parentCode || undefined, name: form.name, phone: form.phone || undefined, email: form.email || undefined, studentIds: form.studentIds.map(Number), }), });
const data = await res.json();
if (!res.ok) { setError(Array.isArray(data.message) ? data.message.join(", ") : data.message || "Error creating parent");
return } setForm({ parentCode: "", name: "", phone: "", email: "", studentIds: [] });
setStudentSearch("");
await loadData() }
finally { setSaving(false) } }
async function handleDelete(id: string) {

if (!confirm("Delete this parent record? Linked students will remain intact."));
return await fetch(`/api/parents/${id}`, { method: "DELETE" });
await loadData() }
const matchingStudents = students.filter((st) => {

const q = studentSearch.toLowerCase();
if (!q);
return true;
return st.name.toLowerCase().includes(q) || st.uniqueCode.toLowerCase().includes(q);
});
const filteredParents = parents.filter((p) => {

const q = search.toLowerCase();
if (!q);
return true;
return ( p.name.toLowerCase().includes(q) || p.parentCode.toLowerCase().includes(q) || (p.phone || "").toLowerCase().includes(q) || p.students.some((s) => s.name.toLowerCase().includes(q) || s.uniqueCode.toLowerCase().includes(q)) );
});
return ( <AdminShell title="Parents Directory (Account-Ready)"> <form onSubmit={handleSubmit} className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4"> <h2 className={`text-sm font-semibold uppercase tracking-wider text-zinc-600 ${darkMode ? "text-white" : ""}`}> Add Parent / Guardian </h2> {error && <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>} <div className="grid grid-cols-1 md:grid-cols-4 gap-3"> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Parent ID (Optional)</label> <input placeholder="Auto-generated if empty" value={form.parentCode} onChange={(e) => setForm({ ...form, parentCode: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Parent Name *</label> <input required placeholder="e.g. U Kyaw Zin" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Phone (Viber / Contact)</label> <input placeholder="09..." value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Email (Future Login)</label> <input type="email" placeholder="parent@hinthar.edu.mm" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> </div> {/* Link Son / Daughter (Students) */} <div className="pt-2 border-t border-zinc-100 space-y-2"> <div className="flex flex-wrap items-center justify-between gap-2"> <label className="block text-xs font-mono uppercase text-zinc-500"> Link Son / Daughter ({form.studentIds.length} selected) </label> <input placeholder="Filter students by name or ID..." value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} className="border border-zinc-300 rounded-md px-2.5 py-1 text-xs w-64" /> </div> <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-2.5 border border-zinc-200 rounded-md bg-zinc-50"> {matchingStudents.length === 0 ? ( <span className={`text-xs text-zinc-400 ${darkMode ? "text-white" : ""}`}>No students found. Register students first.</span> ) : ( matchingStudents.map((st) => {

const selected = form.studentIds.includes(Number(st.id));
return ( <button type="button" key={st.id} onClick={() => toggleStudent(st.id)} className={`px-2.5 py-1.5 rounded text-xs border text-left transition ${ selected ? "bg-zinc-900 border-zinc-900" : "bg-white border-zinc-300 hover:bg-zinc-100" }`} > <span className="font-medium">{st.name}</span>{" "} <span className={selected ? "text-white font-mono" : "text-white font-mono"}> ({st.uniqueCode}) </span> {st.parent && ( <span className={selected ? "text-amber-300 ml-1" : "text-amber-600 ml-1"}> [Linked: {st.parent.parentCode}] </span> )} </button> ) }) )} </div> </div> <div className="flex justify-end"> <button type="submit" disabled={saving} className="px-5 py-2 rounded-md bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50" > {saving ? "Saving..." : "+ Add Parent & Link Student"} </button> </div> </form> <div> <input placeholder="Search by Parent ID, parent name, phone, or student name..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full md:w-96 border border-zinc-300 rounded-md px-3 py-2 text-sm bg-white" /> </div> <div className="bg-white border border-zinc-200 rounded-xl overflow-x-auto"> <table className="w-full text-sm text-left"> <thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-mono uppercase text-zinc-500"> <tr> <th className="px-4 py-3">Parent ID</th> <th className="px-4 py-3">Name</th> <th className="px-4 py-3">Phone</th> <th className="px-4 py-3">Linked Son / Daughter</th> <th className="px-4 py-3">Account</th> <th className="px-4 py-3 text-right">Action</th> </tr> </thead> <tbody className="divide-y divide-zinc-100"> {filteredParents.length === 0 ? ( <tr> <td colSpan={6} className="px-4 py-8 text-center text-zinc-400">No parents found.</td> </tr> ) : ( filteredParents.map((p) => ( <tr key={p.id} className="hover:bg-zinc-50"> <td className="px-4 py-3 font-mono text-xs font-semibold">{p.parentCode}</td> <td className="px-4 py-3 font-medium"> {p.name} {p.email && <p className={`text-xs text-zinc-500 font-normal ${darkMode ? "text-white" : ""}`}>{p.email}</p>} </td> <td className="px-4 py-3 text-xs font-mono">{p.phone || "-"}</td> <td className="px-4 py-3"> {p.students.length === 0 ? ( <span className={`text-xs text-zinc-400 ${darkMode ? "text-white" : ""}`}>None linked</span> ) : ( <div className="flex flex-wrap gap-1.5"> {p.students.map((st) => ( <span key={st.id} className="px-2 py-0.5 rounded bg-zinc-100 border border-zinc-200 text-xs" > {st.name} ({st.uniqueCode}) </span> ))} </div> )} </td> <td className="px-4 py-3"> <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-zinc-100 text-zinc-700"> {p.accountStatus} </span> </td> <td className="px-4 py-3 text-right"> <button onClick={() => handleDelete(p.id)} className={`text-xs text-red-600 hover:underline ${darkMode ? "text-white" : ""}`}> Delete </button> </td> </tr> )) )} </tbody> </table> </div> </AdminShell> )
} 