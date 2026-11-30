"use client";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
type LevelItem = {
  id:
  string;
  levelCode:
  string;
  title:
  string;
  sortOrder:
  number;
  classes?:
  {
  id:
  string;
  title:
  string
  }[];
  _count?:
  {
  classes:
  number;
  students:
  number
  }
}
export default function LevelsPage() {

const [darkMode, setDarkMode] = useState(false);
const [levels, setLevels] = useState<LevelItem[]>([]);
const [form, setForm] = useState({ levelCode: "", title: "" });
const [error, setError] = useState("");
const [saving, setSaving] = useState(false);
async function loadData() {

const res = await fetch("/api/levels");
const data = await res.json().catch(() => []);
setLevels(Array.isArray(data) ? data.filter((l: LevelItem) => !/^\s*(K|L)\s*Level\s*$/i.test(l.title || "")) : []) }
useEffect(() => { loadData() }, []);
async function handleSubmit(e: React.FormEvent) { e.preventDefault();
setError("");
setSaving(true);
try {

const res = await fetch("/api/levels", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ levelCode: form.levelCode || undefined, title: form.title, }), });
const data = await res.json().catch(() => ({}));
if (!res.ok) { setError(Array.isArray(data.message) ? data.message.join(", ") : data.message || "Error creating level")
return } setForm({ levelCode: "", title: "" });
await loadData() }
finally { setSaving(false) } }
async function handleDelete(id: string) {

if (!confirm("Delete this Level/Year?"))
return await fetch(`/api/levels/${id}`, { method: "DELETE" });
await loadData() }
return ( <AdminShell title="Levels / Years (Year 7-9, O Level, A Level)"><form onSubmit={handleSubmit} className="bg-white border border-zinc-200 rounded-xl p-5 space-y-4"><h2 className={`text-sm font-semibold uppercase tracking-wider text-zinc-600 ${darkMode ? "text-white" : ""}`}> Add New Level / Year </h2> {error && <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>} <div className="grid grid-cols-1 md:grid-cols-2 gap-3"><div><label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Code (Optional)</label><input placeholder="e.g. LVL-IGCSE" value={form.levelCode} onChange={(e) => setForm({ ...form, levelCode: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /></div><div><label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Level / Year Name *</label><input required placeholder="e.g. IGCSE Level" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /></div></div><div className="flex justify-end"><button type="submit" disabled={saving} className="px-5 py-2 rounded-md bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50" > {saving ? "Saving..." : "+ Add Level / Year"} </button></div></form><div className="bg-white border border-zinc-200 rounded-xl overflow-hidden"><table className="w-full text-sm text-left"><thead className="bg-zinc-50 border-b border-zinc-200 text-xs font-mono uppercase text-zinc-500"><tr><th className="px-4 py-3">Code</th><th className="px-4 py-3">Level / Year</th><th className="px-4 py-3">Classes Under Level</th><th className="px-4 py-3">Students</th><th className="px-4 py-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-zinc-100"> {levels.map((lvl) => ( <tr key={lvl.id} className="hover:bg-zinc-50"><td className="px-4 py-3 font-mono text-xs">{lvl.levelCode}</td><td className="px-4 py-3 font-semibold">{lvl.title}</td><td className="px-4 py-3"> {lvl.classes && lvl.classes.length > 0 ? ( <div className="flex flex-wrap gap-1"> {lvl.classes.map((c) => ( <span key={c.id} className="px-2 py-0.5 rounded bg-purple-950/60 border border-purple-700/60 text-purple-200 text-xs"> {c.title} </span> ))} </div> ) : ( <span className={`text-xs text-zinc-400 ${darkMode ? "text-white" : ""}`}>No classes yet</span> )} </td><td className="px-4 py-3 font-mono">{lvl._count?.students ?? 0}</td><td className="px-4 py-3 text-right"><button onClick={() => handleDelete(lvl.id)} className={`text-xs text-red-600 hover:underline ${darkMode ? "text-white" : ""}`}> Delete </button></td></tr> ))} </tbody></table></div></AdminShell> )
} 