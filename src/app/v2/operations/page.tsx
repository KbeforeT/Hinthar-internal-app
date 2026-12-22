"use client";

import React, { useEffect, useState } from "react";
import { V2PageHeader } from "@/components/V2PageHeader";
import { v2Fetch, type V2Batch } from "@/lib/v2-api";

interface ScheduleRow {
  id: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  batch?: V2Batch;
  classRoom?: { id: string; classCode: string };
  subject?: { id: string; subjectCode: string; subjectName: string };
  teacher?: { id: string; user: { name: string } };
}
interface CheckInRow {
  id: string;
  checkinDate: string;
  scanTime: string;
  arrivalStatus: "PENDING" | "ARRIVED";
  student?: { studentCode: string; user: { name: string } };
  campus?: { campusName: string };
}
interface Option { id: string; label: string; }

export default function V2OperationsPage() {
  const [schedules, setSchedules] = useState<ScheduleRow[]>([]);
  const [checkIns, setCheckIns] = useState<CheckInRow[]>([]);
  const [batches, setBatches] = useState<Option[]>([]);
  const [rooms, setRooms] = useState<Option[]>([]);
  const [subjects, setSubjects] = useState<Option[]>([]);
  const [teachers, setTeachers] = useState<Option[]>([]);
  const [students, setStudents] = useState<Option[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [batchId, setBatchId] = useState("");
  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [dayOfWeek, setDayOfWeek] = useState("MONDAY");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");

  const [attScheduleId, setAttScheduleId] = useState("");
  const [attStudentId, setAttStudentId] = useState("");
  const [attTeacherId, setAttTeacherId] = useState("");
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [attHours, setAttHours] = useState("1.0");

  async function loadAll() {
    try {
      const [sc, ci, bt, cr, sb, tc, st] = await Promise.all([
        v2Fetch<ScheduleRow[]>("scheduling/schedules").catch(() => []),
        v2Fetch<CheckInRow[]>("checkin").catch(() => []),
        v2Fetch<Array<{ id: string; batchCode: string }>>("resources/batches").catch(() => []),
        v2Fetch<Array<{ id: string; classCode: string }>>("resources/classrooms").catch(() => []),
        v2Fetch<Array<{ id: string; subjectCode: string; subjectName: string }>>("resources/subjects").catch(() => []),
        v2Fetch<Array<{ id: string; user: { name: string } }>>("resources/teachers").catch(() => []),
        v2Fetch<Array<{ id: string; studentCode: string; user: { name: string } }>>("users/students").catch(() => []),
      ]);
      setSchedules(sc); setCheckIns(ci);
      setBatches(bt.map((x) => ({ id: x.id, label: x.batchCode })));
      setRooms(cr.map((x) => ({ id: x.id, label: x.classCode })));
      setSubjects(sb.map((x) => ({ id: x.id, label: `${x.subjectCode} - ${x.subjectName}` })));
      setTeachers(tc.map((x) => ({ id: x.id, label: x.user.name })));
      setStudents(st.map((x) => ({ id: x.id, label: `${x.studentCode} - ${x.user.name}` })));
      if (bt[0]) setBatchId((p) => p || bt[0].id);
      if (cr[0]) setClassId((p) => p || cr[0].id);
      if (sb[0]) setSubjectId((p) => p || sb[0].id);
      if (tc[0]) { setTeacherId((p) => p || tc[0].id); setAttTeacherId((p) => p || tc[0].id); }
      if (sc[0]) setAttScheduleId((p) => p || sc[0].id);
      if (st[0]) setAttStudentId((p) => p || st[0].id);
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => void loadAll());
  }, []);

  async function runAction(fn: () => Promise<unknown>, okText: string) {
    setMsg(null); setErr(null);
    try { await fn(); setMsg(okText); await loadAll(); } catch (e) { setErr((e as Error).message); }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B]">
      <V2PageHeader
        title="Schedule, Attendance & QR Check-In"
        subtitle="Swimlanes 4 & 5 • Separate Gate Arrival (PENDING → ARRIVED) from Schedule-Linked Class Attendance"
      />
      <main className="max-w-6xl mx-auto px-6 py-6 space-y-6">
        {msg && <div className="rounded-lg bg-[#ECFDF5] border border-[#10B981] text-[#065F46] px-4 py-3 text-sm font-medium">{msg}</div>}
        {err && <div className="rounded-lg bg-[#FEF2F2] border border-[#EF4444] text-[#991B1B] px-4 py-3 text-sm font-medium">{err}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <form onSubmit={(e) => { e.preventDefault(); void runAction(() => v2Fetch("scheduling/schedules", { method: "POST", body: JSON.stringify({ batchId, classId, subjectId, teacherId, dayOfWeek, startTime, endTime }) }), "Schedule created."); }} className="bg-white rounded-xl border border-[#E2E8F0] p-5 space-y-3">
            <h2 className="font-bold text-[#0F1F4B]">Create Schedule Slot (Academic)</h2>
            <div className="grid grid-cols-2 gap-2">
              <select value={batchId} onChange={(e) => setBatchId(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">{batches.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
              <select value={classId} onChange={(e) => setClassId(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">{rooms.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
              <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">{subjects.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
              <select value={teacherId} onChange={(e) => setTeacherId(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">{teachers.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select value={dayOfWeek} onChange={(e) => setDayOfWeek(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2 py-2 text-sm bg-white">
                {["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"].map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <input value={startTime} onChange={(e) => setStartTime(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2 py-2 text-sm" />
              <input value={endTime} onChange={(e) => setEndTime(e.target.value)} className="rounded-lg border border-[#E2E8F0] px-2 py-2 text-sm" />
            </div>
            <button type="submit" className="w-full rounded-lg py-2 text-sm font-semibold bg-[#1E3A8A] text-white hover:bg-[#1E40AF] cursor-pointer">Save Schedule</button>
          </form>

          <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 space-y-3">
            <h2 className="font-bold text-[#0F1F4B]">Mark Class Attendance (Student Service)</h2>
            <select value={attScheduleId} onChange={(e) => setAttScheduleId(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">
              {schedules.map((s) => <option key={s.id} value={s.id}>{s.dayOfWeek} {s.startTime}-{s.endTime} • {s.subject?.subjectCode}</option>)}
            </select>
            <input type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm" />
            <div className="flex gap-2">
              <select value={attStudentId} onChange={(e) => setAttStudentId(e.target.value)} className="flex-1 rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">{students.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
              <button type="button" onClick={() => void runAction(() => v2Fetch("scheduling/attendance/student", { method: "POST", body: JSON.stringify({ studentId: attStudentId, scheduleId: attScheduleId, attendanceDate: attDate, status: "PRESENT" }) }), "Student marked PRESENT.")} className="px-3 py-2 rounded-lg text-xs font-semibold bg-[#10B981] text-white cursor-pointer">Student Present</button>
            </div>
            <div className="flex gap-2">
              <select value={attTeacherId} onChange={(e) => setAttTeacherId(e.target.value)} className="flex-1 rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm bg-white">{teachers.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
              <input value={attHours} onChange={(e) => setAttHours(e.target.value)} className="w-16 rounded-lg border border-[#E2E8F0] px-2 py-2 text-sm" title="Hours" />
              <button type="button" onClick={() => void runAction(() => v2Fetch("scheduling/attendance/teacher", { method: "POST", body: JSON.stringify({ teacherId: attTeacherId, scheduleId: attScheduleId, sessionDate: attDate, teachingHours: Number(attHours), status: "COMPLETED" }) }), "Teacher session logged.")} className="px-3 py-2 rounded-lg text-xs font-semibold bg-[#D4AF37] text-[#0F1F4B] cursor-pointer">Log Hours</button>
            </div>
          </div>
        </div>

        <section className="bg-white rounded-xl border border-[#E2E8F0] p-5 space-y-3">
          <h2 className="font-bold text-[#0F1F4B]">QR Gate Check-In Queue (PENDING → ARRIVED + Parent Alert)</h2>
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-[#0F1F4B] text-white text-left">
                <th className="p-3">Student</th><th className="p-3">Campus</th><th className="p-3">Date</th><th className="p-3">Status</th><th className="p-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {checkIns.map((c) => (
                <tr key={c.id} className="border-b border-[#E2E8F0]">
                  <td className="p-3 font-semibold">{c.student?.user.name}</td>
                  <td className="p-3">{c.campus?.campusName}</td>
                  <td className="p-3">{c.checkinDate}</td>
                  <td className="p-3"><span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-[#FBF5E1] text-[#92400E] border border-[#D4AF37]">{c.arrivalStatus}</span></td>
                  <td className="p-3">
                    {c.arrivalStatus === "PENDING" && (
                      <button onClick={() => void runAction(() => v2Fetch(`checkin/${c.id}/confirm`, { method: "PATCH" }), "Arrival confirmed & Parent notified.")} className="px-3 py-1 rounded-md text-xs font-semibold bg-[#10B981] text-white cursor-pointer">Confirm Arrival</button>
                    )}
                  </td>
                </tr>
              ))}
              {!checkIns.length && <tr><td colSpan={5} className="p-4 text-center text-[#64748B]">No QR check-ins yet.</td></tr>}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}
