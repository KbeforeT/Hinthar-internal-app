"use client";
import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { useBrowserSyncStore } from "@/components/BrowserSyncStoreProvider";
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
const { enqueueRequest } = useBrowserSyncStore();
const [levels, setLevels] = useState<LevelItem[]>([]);
const [form, setForm] = useState({ levelCode: "", title: "" });
const [error, setError] = useState("");
const [saving, setSaving] = useState(false);
async function loadData() {

const res = await fetch("/api/levels");
const data = await res.json().catch(() => []);
setLevels(Array.isArray(data) ? data.filter((l: LevelItem) => !/^\s*(K|L)\s*Level\s*$/i.test(l.title || "")) : []) }
useEffect(() => {
  const timer = setTimeout(() => { void loadData(); }, 0);
  return () => clearTimeout(timer);
}, []);
async function handleSubmit(e: React.FormEvent) { e.preventDefault();
setError("");
setSaving(true);
try {
const payload = { levelCode: form.levelCode || undefined, title: form.title };
enqueueRequest({ url: "/api/levels", method: "POST", body: JSON.stringify(payload) });
setLevels((prev) => [{ id: `temp-${Date.now()}`, levelCode: payload.levelCode || "NEW", title: payload.title, sortOrder: prev.length + 1 }, ...prev]);
setForm({ levelCode: "", title: "" });
} finally { setSaving(false) } }
async function handleDelete(id: string) {
if (!confirm("Delete this Level/Year?")) return;
if (!id.startsWith("temp-")) enqueueRequest({ url: `/api/levels/${id}`, method: "DELETE" });
setLevels((prev) => prev.filter((l) => l.id !== id));
}
return ( <AdminShell title="Levels / Years"><form onSubmit={handleSubmit} className="hinthar-card p-5 space-y-4"><h2 className="text-sm font-bold uppercase tracking-wider text-[var(--hinthar-navy)]"> Add Level / Year </h2> {error && <div className="p-3 border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] text-[var(--hinthar-red)] text-sm">{error}</div>} <div className="grid grid-cols-1 md:grid-cols-2 gap-3"><div><label className="block text-xs font-bold uppercase text-[var(--hinthar-navy)] mb-1">Code</label><input value={form.levelCode} onChange={(e) => setForm({ ...form, levelCode: e.target.value })} className="w-full border border-[var(--hinthar-border)] px-3 py-2 text-base" /></div><div><label className="block text-xs font-bold uppercase text-[var(--hinthar-navy)] mb-1">Level / Year Name *</label><input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full border border-[var(--hinthar-border)] px-3 py-2 text-base" /></div></div><div className="flex justify-end"><button type="submit" disabled={saving} className="hinthar-btn-primary px-5 py-2 text-sm disabled:opacity-50" > {saving ? "Saving..." : "+ Add Level / Year"} </button></div></form><div className="hinthar-card hinthar-table-scroll"><table className="w-full text-sm text-left"><thead className="bg-[var(--hinthar-navy-light)] border-b border-[var(--hinthar-border)] text-xs font-bold uppercase text-[var(--hinthar-navy)]"><tr><th className="px-4 py-3">Code</th><th className="px-4 py-3">Level / Year</th><th className="px-4 py-3">Classes Under Level</th><th className="px-4 py-3">Students</th><th className="px-4 py-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-[var(--hinthar-border)]"> {levels.map((lvl) => ( <tr key={lvl.id} className="hover:bg-[var(--hinthar-gold-light)]/40"><td className="px-4 py-3 text-xs">{lvl.levelCode}</td><td className="px-4 py-3 font-semibold">{lvl.title}</td><td className="px-4 py-3"> {lvl.classes && lvl.classes.length > 0 ? ( <div className="flex flex-wrap gap-1"> {lvl.classes.map((c) => ( <span key={c.id} className="px-2 py-0.5 bg-[var(--hinthar-navy-light)] border border-[var(--hinthar-border)] text-[var(--hinthar-navy)] text-xs"> {c.title} </span> ))} </div> ) : ( <span className="text-xs text-[var(--hinthar-muted)]">No classes yet</span> )} </td><td className="px-4 py-3">{lvl._count?.students ?? 0}</td><td className="px-4 py-3 text-right"><button type="button" onClick={() => handleDelete(lvl.id)} className="hinthar-btn-danger px-3 text-xs"> Delete </button></td></tr> ))} </tbody></table></div></AdminShell> )
} 