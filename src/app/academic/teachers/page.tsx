"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";

type Level = { id: string; levelCode: string; levelName: string };
type Major = { id: string; majorCode: string; majorName: string };
type Campus = { id: string; campusName: string; address?: string | null };
type ClassRoom = { id: string; classCode: string; campusId: string; levelId: string; campus?: Campus; level?: Level };
type Subject = { id: string; subjectCode: string; subjectName: string; levelId: string; majorId: string; level?: Level; major?: Major };
type Teacher = {
  id: string;
  teacherCode: string;
  user: { id: string; name: string; email: string; phoneNumber?: string | null; isActive: boolean };
  levelRates?: { id: string; hourlyRate: string | number; level: Level }[];
};

type Tab = "teachers" | "subjects" | "classrooms" | "campuses";

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await fetch(`/api/backend/${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = Array.isArray(data?.message) ? data.message.join(", ") : data?.message;
    throw new Error(msg || `Request failed (${res.status})`);
  }
  return data as T;
}

export default function TeachersAndSubjectsPage() {
  const [tab, setTab] = useState<Tab>("teachers");
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classRooms, setClassRooms] = useState<ClassRoom[]>([]);
  const [campuses, setCampuses] = useState<Campus[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [majors, setMajors] = useState<Major[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [teacherForm, setTeacherForm] = useState({ teacherCode: "", name: "", username: "", email: "", password: "", phoneNumber: "" });
  const [subjectForm, setSubjectForm] = useState({ subjectCode: "", subjectName: "", levelId: "", majorId: "" });
  const [roomForm, setRoomForm] = useState({ classCode: "", campusId: "", levelId: "" });
  const [campusForm, setCampusForm] = useState({ campusName: "", address: "" });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const [tc, sb, cr, cp, lv, mj] = await Promise.all([
        api<Teacher[]>("resources/teachers"),
        api<Subject[]>("resources/subjects"),
        api<ClassRoom[]>("resources/classrooms"),
        api<Campus[]>("users/campuses"),
        api<Level[]>("resources/levels"),
        api<Major[]>("resources/majors"),
      ]);
      setTeachers(tc);
      setSubjects(sb);
      setClassRooms(cr);
      setCampuses(cp);
      setLevels(lv);
      setMajors(mj);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { const id = setTimeout(() => { void loadAll(); }, 0); return () => clearTimeout(id); }, [loadAll]);

  async function createItem(path: string, body: unknown, onDone: () => void, label: string) {
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await api(path, "POST", body);
      setMsg(`${label} created.`);
      onDone();
      await loadAll();
    } catch (e) {
      setErr(e instanceof Error ? e.message : `Failed to create ${label}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell title="Teachers & Subjects">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/academic" className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-[#0F1F4B] hover:bg-slate-50">
              ← Academic App
            </Link>
            <h1 className="text-2xl font-bold text-[#0F1F4B]">Teachers, Subjects & ClassRooms</h1>
          </div>
          <button type="button" onClick={() => void loadAll()} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-[#0F1F4B] hover:bg-slate-50">
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {err && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}
        {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{msg}</div>}

        <div className="flex flex-wrap gap-2">
          {([
            ["teachers", `Teachers (${teachers.length})`],
            ["subjects", `Subjects (${subjects.length})`],
            ["classrooms", `ClassRooms (${classRooms.length})`],
            ["campuses", `Campuses (${campuses.length})`],
          ] as [Tab, string][]).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => { setTab(k); setErr(""); setMsg(""); }}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === k ? "bg-[#0F1F4B] text-white ring-1 ring-[#D4AF37]" : "border border-slate-200 bg-white text-[#0F1F4B] hover:bg-slate-50"}`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "teachers" && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void createItem(
                  "resources/teachers",
                  teacherForm,
                  () => setTeacherForm({ teacherCode: "", name: "", username: "", email: "", password: "", phoneNumber: "" }),
                  "Teacher"
                );
              }}
              className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-3"
            >
              <input required placeholder="Teacher Code (e.g. TCH-001)" value={teacherForm.teacherCode} onChange={(e) => setTeacherForm((p) => ({ ...p, teacherCode: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
              <input required placeholder="Full Name" value={teacherForm.name} onChange={(e) => setTeacherForm((p) => ({ ...p, name: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
              <input required placeholder="Username" value={teacherForm.username} onChange={(e) => setTeacherForm((p) => ({ ...p, username: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
              <input required type="email" placeholder="Email" value={teacherForm.email} onChange={(e) => setTeacherForm((p) => ({ ...p, email: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
              <input required type="password" placeholder="Temporary Password" value={teacherForm.password} onChange={(e) => setTeacherForm((p) => ({ ...p, password: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
              <div className="flex gap-2">
                <input placeholder="Phone (optional)" value={teacherForm.phoneNumber} onChange={(e) => setTeacherForm((p) => ({ ...p, phoneNumber: e.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
                <button type="submit" disabled={busy} className="whitespace-nowrap rounded-xl bg-[#0F1F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-50">
                  Save Teacher
                </button>
              </div>
            </form>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0F1F4B] text-white">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Code</th>
                    <th className="px-4 py-3 font-semibold">Name</th>
                    <th className="px-4 py-3 font-semibold">Email</th>
                    <th className="px-4 py-3 font-semibold">Phone</th>
                    <th className="px-4 py-3 font-semibold">Level Rates</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {teachers.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No teachers found.</td></tr>
                  ) : teachers.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{t.teacherCode}</td>
                      <td className="px-4 py-3 text-slate-800">{t.user.name}</td>
                      <td className="px-4 py-3 text-slate-700">{t.user.email}</td>
                      <td className="px-4 py-3 text-slate-700">{t.user.phoneNumber || "-"}</td>
                      <td className="px-4 py-3 text-slate-700">
                        {t.levelRates?.length ? t.levelRates.map((r) => `${r.level.levelCode}: ${r.hourlyRate}`).join(", ") : "-"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${t.user.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                          {t.user.isActive ? "ACTIVE" : "INACTIVE"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "subjects" && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void createItem("resources/subjects", subjectForm, () => setSubjectForm({ subjectCode: "", subjectName: "", levelId: "", majorId: "" }), "Subject");
              }}
              className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-5"
            >
              <input required placeholder="Subject Code" value={subjectForm.subjectCode} onChange={(e) => setSubjectForm((p) => ({ ...p, subjectCode: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
              <input required placeholder="Subject Name" value={subjectForm.subjectName} onChange={(e) => setSubjectForm((p) => ({ ...p, subjectName: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
              <select required value={subjectForm.levelId} onChange={(e) => setSubjectForm((p) => ({ ...p, levelId: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
                <option value="">Select Level *</option>
                {levels.map((l) => <option key={l.id} value={l.id}>{l.levelCode}</option>)}
              </select>
              <select required value={subjectForm.majorId} onChange={(e) => setSubjectForm((p) => ({ ...p, majorId: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
                <option value="">Select Major *</option>
                {majors.map((m) => <option key={m.id} value={m.id}>{m.majorCode}</option>)}
              </select>
              <button type="submit" disabled={busy} className="rounded-xl bg-[#0F1F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-50">Save Subject</button>
            </form>
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0F1F4B] text-white">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Subject Code</th>
                    <th className="px-4 py-3 font-semibold">Subject Name</th>
                    <th className="px-4 py-3 font-semibold">Level</th>
                    <th className="px-4 py-3 font-semibold">Major</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {subjects.length === 0 ? (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">No subjects found.</td></tr>
                  ) : subjects.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{s.subjectCode}</td>
                      <td className="px-4 py-3 text-slate-700">{s.subjectName}</td>
                      <td className="px-4 py-3 text-slate-700">{s.level?.levelCode || s.levelId}</td>
                      <td className="px-4 py-3 text-slate-700">{s.major?.majorCode || s.majorId}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "classrooms" && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void createItem("resources/classrooms", roomForm, () => setRoomForm({ classCode: "", campusId: "", levelId: "" }), "ClassRoom");
              }}
              className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-4"
            >
              <input required placeholder="Class Code (e.g. ROOM-101)" value={roomForm.classCode} onChange={(e) => setRoomForm((p) => ({ ...p, classCode: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
              <select required value={roomForm.campusId} onChange={(e) => setRoomForm((p) => ({ ...p, campusId: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
                <option value="">Select Campus *</option>
                {campuses.map((c) => <option key={c.id} value={c.id}>{c.campusName}</option>)}
              </select>
              <select required value={roomForm.levelId} onChange={(e) => setRoomForm((p) => ({ ...p, levelId: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]">
                <option value="">Select Level *</option>
                {levels.map((l) => <option key={l.id} value={l.id}>{l.levelCode}</option>)}
              </select>
              <button type="submit" disabled={busy} className="rounded-xl bg-[#0F1F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-50">Save ClassRoom</button>
            </form>
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0F1F4B] text-white">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Class Code</th>
                    <th className="px-4 py-3 font-semibold">Campus</th>
                    <th className="px-4 py-3 font-semibold">Level</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {classRooms.length === 0 ? (
                    <tr><td colSpan={3} className="px-4 py-8 text-center text-slate-500">No classrooms found.</td></tr>
                  ) : classRooms.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{r.classCode}</td>
                      <td className="px-4 py-3 text-slate-700">{r.campus?.campusName || r.campusId}</td>
                      <td className="px-4 py-3 text-slate-700">{r.level?.levelCode || r.levelId}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "campuses" && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void createItem("users/campuses", campusForm, () => setCampusForm({ campusName: "", address: "" }), "Campus");
              }}
              className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-3"
            >
              <input required placeholder="Campus Name" value={campusForm.campusName} onChange={(e) => setCampusForm((p) => ({ ...p, campusName: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
              <input placeholder="Address (optional)" value={campusForm.address} onChange={(e) => setCampusForm((p) => ({ ...p, address: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#0F1F4B]" />
              <button type="submit" disabled={busy} className="rounded-xl bg-[#0F1F4B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-50">Save Campus</button>
            </form>
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#0F1F4B] text-white">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Campus Name</th>
                    <th className="px-4 py-3 font-semibold">Address</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {campuses.length === 0 ? (
                    <tr><td colSpan={2} className="px-4 py-8 text-center text-slate-500">No campuses found.</td></tr>
                  ) : campuses.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-[#0F1F4B]">{c.campusName}</td>
                      <td className="px-4 py-3 text-slate-700">{c.address || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
