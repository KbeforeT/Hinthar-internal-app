"use client";

import React, { useEffect, useState } from "react";
import { V2PageHeader } from "@/components/V2PageHeader";
import { v2Fetch, type V2Batch, type V2Level, type V2Major } from "@/lib/v2-api";

interface Campus { id: string; campusName: string; address?: string | null; }
interface Subject { id: string; subjectCode: string; subjectName: string; level?: V2Level; major?: V2Major; }
interface ClassRoom { id: string; classCode: string; campus?: Campus; level?: V2Level; }
interface CalendarItem { id: string; timelineTitle: string; startDate: string; endDate: string; batch?: V2Batch; }
interface Teacher { id: string; teacherCode: string; user: { id: string; name: string; email: string }; }
interface Student { id: string; studentCode: string; qrCode: string; user: { name: string; email: string }; parent?: { user: { name: string; phoneNumber?: string | null } } | null; }
interface Parent { id: string; user: { name: string; email: string; phoneNumber?: string | null }; students: Student[]; }

export default function V2ResourcesPage() {
  const [levels, setLevels] = useState<V2Level[]>([]);
  const [majors, setMajors] = useState<V2Major[]>([]);
  const [batches, setBatches] = useState<V2Batch[]>([]);
  const [campuses, setCampuses] = useState<Campus[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classRooms, setClassRooms] = useState<ClassRoom[]>([]);
  const [calendars, setCalendars] = useState<CalendarItem[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [parents, setParents] = useState<Parent[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [levelCode, setLevelCode] = useState("");
  const [levelName, setLevelName] = useState("");
  const [majorCode, setMajorCode] = useState("");
  const [majorName, setMajorName] = useState("");
  const [batchCode, setBatchCode] = useState("");
  const [batchLevelId, setBatchLevelId] = useState("");
  const [batchStart, setBatchStart] = useState("2026-06-01");
  const [batchEnd, setBatchEnd] = useState("2027-03-31");
  const [subjCode, setSubjCode] = useState("");
  const [subjName, setSubjName] = useState("");
  const [subjLevelId, setSubjLevelId] = useState("");
  const [subjMajorId, setSubjMajorId] = useState("");
  const [linkParentId, setLinkParentId] = useState("");
  const [linkStudentId, setLinkStudentId] = useState("");

  async function loadAll() {
    setErr(null);
    try {
      const [lv, mj, bt, cp, sb, cr, cal, tc, st, pr] = await Promise.all([
        v2Fetch<V2Level[]>("resources/levels").catch(() => []),
        v2Fetch<V2Major[]>("resources/majors").catch(() => []),
        v2Fetch<V2Batch[]>("resources/batches").catch(() => []),
        v2Fetch<Campus[]>("users/campuses").catch(() => []),
        v2Fetch<Subject[]>("resources/subjects").catch(() => []),
        v2Fetch<ClassRoom[]>("resources/classrooms").catch(() => []),
        v2Fetch<CalendarItem[]>("resources/calendars").catch(() => []),
        v2Fetch<Teacher[]>("resources/teachers").catch(() => []),
        v2Fetch<Student[]>("users/students").catch(() => []),
        v2Fetch<Parent[]>("users/parents").catch(() => []),
      ]);
      setLevels(lv); setMajors(mj); setBatches(bt); setCampuses(cp);
      setSubjects(sb); setClassRooms(cr); setCalendars(cal); setTeachers(tc);
      setStudents(st); setParents(pr);
      if (lv[0]) { setBatchLevelId((p) => p || lv[0].id); setSubjLevelId((p) => p || lv[0].id); }
      if (mj[0]) setSubjMajorId((p) => p || mj[0].id);
      if (pr[0]) setLinkParentId((p) => p || pr[0].id);
      if (st[0]) setLinkStudentId((p) => p || st[0].id);
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => void loadAll());
  }, []);

  async function runAction(fn: () => Promise<unknown>, okText: string) {
    setMsg(null); setErr(null);
    try {
      await fn();
      setMsg(okText);
      await loadAll();
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B]">
      <V2PageHeader
        title="Resources, Calendar & People (v2 SSOT)"
        subtitle="Manage Campus, Level, Major, Batch, Subject, ClassRoom, Teachers & 1:N Parent–Student Links"
      />

      <main className="max-w-6xl mx-auto px-6 py-6 space-y-6">
        {msg && <div className="rounded-lg bg-[#ECFDF5] border border-[#10B981] text-[#065F46] px-4 py-3 text-sm font-medium">{msg}</div>}
        {err && <div className="rounded-lg bg-[#FEF2F2] border border-[#EF4444] text-[#991B1B] px-4 py-3 text-sm font-medium">{err}</div>}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <form onSubmit={(e) => { e.preventDefault(); void runAction(() => v2Fetch("resources/levels", { method: "POST", body: JSON.stringify({ levelCode, levelName }) }), "Level created."); setLevelCode(""); setLevelName(""); }} className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-3">
            <h2 className="font-bold text-[#0F1F4B]">Add Level ({levels.length})</h2>
            <input required value={levelCode} onChange={(e) => setLevelCode(e.target.value)} placeholder="Code (e.g. IGCSE-2)" className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
            <input required value={levelName} onChange={(e) => setLevelName(e.target.value)} placeholder="Level Name" className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
            <button type="submit" className="w-full rounded-lg py-2 text-sm font-semibold bg-[#1E3A8A] text-white hover:bg-[#1E40AF] cursor-pointer">Save Level</button>
          </form>

          <form onSubmit={(e) => { e.preventDefault(); void runAction(() => v2Fetch("resources/majors", { method: "POST", body: JSON.stringify({ majorCode, majorName }) }), "Major created."); setMajorCode(""); setMajorName(""); }} className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-3">
            <h2 className="font-bold text-[#0F1F4B]">Add Major ({majors.length})</h2>
            <input required value={majorCode} onChange={(e) => setMajorCode(e.target.value)} placeholder="Code (e.g. SCI)" className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
            <input required value={majorName} onChange={(e) => setMajorName(e.target.value)} placeholder="Major Name" className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
            <button type="submit" className="w-full rounded-lg py-2 text-sm font-semibold bg-[#1E3A8A] text-white hover:bg-[#1E40AF] cursor-pointer">Save Major</button>
          </form>

          <form onSubmit={(e) => { e.preventDefault(); void runAction(() => v2Fetch("resources/batches", { method: "POST", body: JSON.stringify({ batchCode, levelId: batchLevelId, startDate: batchStart, endDate: batchEnd }) }), "Batch created."); setBatchCode(""); }} className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-2.5">
            <h2 className="font-bold text-[#0F1F4B]">Add Batch ({batches.length})</h2>
            <input required value={batchCode} onChange={(e) => setBatchCode(e.target.value)} placeholder="Code (e.g. 2026-B2)" className="w-full rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-sm" />
            <select value={batchLevelId} onChange={(e) => setBatchLevelId(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-sm bg-white">
              {levels.map((l) => <option key={l.id} value={l.id}>{l.levelCode}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={batchStart} onChange={(e) => setBatchStart(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2 py-1 text-xs" />
              <input type="date" value={batchEnd} onChange={(e) => setBatchEnd(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2 py-1 text-xs" />
            </div>
            <button type="submit" className="w-full rounded-lg py-2 text-sm font-semibold bg-[#1E3A8A] text-white hover:bg-[#1E40AF] cursor-pointer">Save Batch</button>
          </form>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <form onSubmit={(e) => { e.preventDefault(); void runAction(() => v2Fetch("resources/subjects", { method: "POST", body: JSON.stringify({ subjectCode: subjCode, subjectName: subjName, levelId: subjLevelId, majorId: subjMajorId }) }), "Subject created."); setSubjCode(""); setSubjName(""); }} className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-3">
            <h2 className="font-bold text-[#0F1F4B]">Add Subject ({subjects.length})</h2>
            <div className="grid grid-cols-2 gap-2">
              <input required value={subjCode} onChange={(e) => setSubjCode(e.target.value)} placeholder="Code (e.g. PHY-101)" className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
              <input required value={subjName} onChange={(e) => setSubjName(e.target.value)} placeholder="Subject Name" className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={subjLevelId} onChange={(e) => setSubjLevelId(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">
                {levels.map((l) => <option key={l.id} value={l.id}>{l.levelCode}</option>)}
              </select>
              <select value={subjMajorId} onChange={(e) => setSubjMajorId(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">
                {majors.map((m) => <option key={m.id} value={m.id}>{m.majorCode}</option>)}
              </select>
            </div>
            <button type="submit" className="rounded-lg px-5 py-2 text-sm font-semibold bg-[#1E3A8A] text-white hover:bg-[#1E40AF] cursor-pointer">Save Subject</button>
          </form>

          <form onSubmit={(e) => { e.preventDefault(); void runAction(() => v2Fetch(`users/parents/${linkParentId}/students/${linkStudentId}`, { method: "PATCH" }), "Linked Parent (1:N) to Student."); }} className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-3">
            <h2 className="font-bold text-[#0F1F4B]">Link Parent → Student (1:N)</h2>
            <select value={linkParentId} onChange={(e) => setLinkParentId(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">
              <option value="">Select Parent ({parents.length})</option>
              {parents.map((p) => <option key={p.id} value={p.id}>{p.user.name} ({p.students.length} children)</option>)}
            </select>
            <select value={linkStudentId} onChange={(e) => setLinkStudentId(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">
              <option value="">Select Student ({students.length})</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.studentCode} — {s.user.name}</option>)}
            </select>
            <button type="submit" disabled={!linkParentId || !linkStudentId} className="rounded-lg px-5 py-2 text-sm font-semibold bg-[#D4AF37] text-[#0F1F4B] hover:bg-[#B8941F] disabled:opacity-50 cursor-pointer">Link Parent to Student</button>
          </form>
        </div>

        <section className="bg-white rounded-xl border border-[#E2E8F0] p-5 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div><div className="text-2xl font-bold text-[#0F1F4B]">{campuses.length}</div><div className="text-xs text-[#64748B]">Campuses</div></div>
          <div><div className="text-2xl font-bold text-[#0F1F4B]">{classRooms.length}</div><div className="text-xs text-[#64748B]">ClassRooms</div></div>
          <div><div className="text-2xl font-bold text-[#0F1F4B]">{calendars.length}</div><div className="text-xs text-[#64748B]">Calendar Entries</div></div>
          <div><div className="text-2xl font-bold text-[#0F1F4B]">{teachers.length}</div><div className="text-xs text-[#64748B]">Teachers</div></div>
        </section>
      </main>
    </div>
  );
}
