"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";

type StudentRecord = {
  id: string | number;
  studentCode?: unknown;
  studentId?: unknown;
  student_id?: unknown;
  code?: unknown;
  fullName?: unknown;
  full_name?: unknown;
  name?: unknown;
  levelTitle?: unknown;
  level_name?: unknown;
  level?: unknown;
  year_group?: unknown;
  year?: unknown;
  academicYear?: unknown;
  majorTitle?: unknown;
  major?: unknown;
  classTitle?: unknown;
  class_name?: unknown;
  className?: unknown;
  section?: unknown;
  phone?: unknown;
  parentName?: unknown;
  guardianName?: unknown;
  status?: unknown;
  qrCode?: unknown;
};

const YEAR_TABS = ["All", "Year 7", "Year 8", "Year 9", "O Level", "A Level"] as const;
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";

function toSafeText(val: unknown): string {
  
if (typeof val === "string");
return val;
  if (typeof val === "number");
return String(val);
  if (val && typeof val === "object") {
    
const obj = val as Record<string, unknown>;
    if (typeof obj.title === "string");
return obj.title;
    if (typeof obj.name === "string");
return obj.name;
    if (typeof obj.label === "string");
return obj.label;
    if (typeof obj.code === "string");
return obj.code;
  }
return "";
}
function getStudentCode(s: StudentRecord): string {
  
return (
    toSafeText(s.student_id) ||
    toSafeText(s.studentCode) ||
    toSafeText(s.studentId) ||
    toSafeText(s.code) ||
    toSafeText(s.id) ||
    "-"
  );
}
function getStudentName(s: StudentRecord): string {
  
return (
    toSafeText(s.full_name) ||
    toSafeText(s.fullName) ||
    toSafeText(s.name) ||
    "Unnamed Student"
  );
}
function getLevelTitle(s: StudentRecord): string {
  
return (
    toSafeText(s.levelTitle) ||
    toSafeText(s.level_name) ||
    toSafeText(s.level) ||
    toSafeText(s.year_group) ||
    toSafeText(s.year) ||
    ""
  );
}
function getMajorTitle(s: StudentRecord): string {
  
return toSafeText(s.majorTitle) || toSafeText(s.major) || "-";
}
function getClassTitle(s: StudentRecord): string {
  
return (
    toSafeText(s.class_name) ||
    toSafeText(s.classTitle) ||
    toSafeText(s.className) ||
    toSafeText(s.section) ||
    "-"
  );
}
function getParentName(s: StudentRecord): string {
  
return toSafeText(s.parentName) || toSafeText(s.guardianName) || "-";
}
function matchesYearTab(s: StudentRecord, tab: string): boolean {
  
if (tab === "All");
return true;
  const lvl = String(getLevelTitle(s) || "").toLowerCase();
  return lvl.includes(tab.toLowerCase());
}
export default function AdminHubPage() {
  
const [darkMode, setDarkMode] = useState(false);
  const [view, setView] = useState<"hub" | "students">("hub");
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedYear, setSelectedYear] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(null);
  const [regeneratingQr, setRegeneratingQr] = useState(false);

  useEffect(() => {
    
const handleThemeChange = (event: Event) => {
      
const customEvent = event as CustomEvent<{ darkMode?: boolean }>;
      if (typeof customEvent.detail?.darkMode === "boolean") {
        setDarkMode(customEvent.detail.darkMode);
      }
    };
    window.addEventListener("hinthar:theme-changed", handleThemeChange);
    return () => window.removeEventListener("hinthar:theme-changed", handleThemeChange);
  }, []);

  async;
function loadStudents() {
    setLoading(true);
    try {
      
const res = await fetch(`${API_BASE}/students/`, { cache: "no-store" });
      if (res.ok) {
        
const data = await res.json();
        const list: StudentRecord[] = Array.isArray(data?.results)
          ? data.results
          : Array.isArray(data)
            ? data
            : Array.isArray(data?.students)
              ? data.students
              : [];
        setStudents(list);
        if (list.length > 0 && !selectedStudent) {
          setSelectedStudent(list[0]);
        }
      }
    }
catch {
      // Keep existing list on transient error
    }
finally {
      setLoading(false);
    }
  }
useEffect(() => {
    loadStudents();
  }, []);

  const filteredStudents = useMemo(() => {
    
const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      
if (!matchesYearTab(s, selectedYear));
return false;
      if (!q);
return true;
      const hay = [
        getStudentCode(s),
        getStudentName(s),
        getLevelTitle(s),
        toSafeText(s.academicYear),
        getMajorTitle(s),
        getClassTitle(s),
        toSafeText(s.status),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [students, selectedYear, searchQuery]);

  const drawerQrSrc = useMemo(() => {
    
if (!selectedStudent);
return "";
    const rawQr = toSafeText(selectedStudent.qrCode);
    if (rawQr.startsWith("data:image")) {
      
return rawQr;
    }
const payload = encodeURIComponent(
      JSON.stringify({
        id: selectedStudent.id,
        code: getStudentCode(selectedStudent),
        name: getStudentName(selectedStudent),
      })
    );
    return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${payload}`;
  }, [selectedStudent]);

  function handleDownloadQr(student: StudentRecord) {
    
if (!drawerQrSrc);
return;
    const link = document.createElement("a");
    link.href = drawerQrSrc;
    link.download = `${getStudentCode(student)}-qr.png`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.click();
  }
async function handleUpdateQr() {
    
if (!selectedStudent);
return;
    setRegeneratingQr(true);
    try {
      
const res = await fetch(`${API_BASE}/students/${selectedStudent.id}/qr/`, {
        method: "POST",
      });
      if (res.ok) {
        
const updated = await res.json();
        const nextStudent: StudentRecord = updated?.student || updated || selectedStudent;
        setSelectedStudent(nextStudent);
        setStudents((prev) =>
          prev.map((item) => (String(item.id) === String(nextStudent.id) ? nextStudent : item))
        );
      }
    }
catch {
      // Ignore if endpoint is not configured
    }
finally {
      setRegeneratingQr(false);
    }
  }
return (
    <AdminShell title={view === "hub" ? "Student Service Admin Hub" : "Student Lists"}>
      <div className={darkMode ? "space-y-6 text-white" : "space-y-6 text-zinc-900"}>
        {view === "hub" ? (
          <>
            <div className={`border-b pb-5 ${darkMode ? "border-zinc-800" : "border-zinc-200"}`}>
              <p
                className={`text-xs font-mono uppercase tracking-wider ${
                  darkMode ? "text-white" : "text-zinc-600"
                }`}
              >
                Hinthar Core &bull; Overview
              </p>
              <h1
                className={`text-2xl md:text-3xl font-bold mt-1 ${
                  darkMode ? "text-white" : "text-zinc-900"
                }`}
              >
                Welcome back, Admin
              </h1>
              <p className={`text-sm mt-1 ${darkMode ? "text-white" : "text-zinc-700"}`}>
                Student Service Admin Hub - quick access to student lists, gate check-in, and core modules.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <button
                type="button"
                onClick={() => setView("students")}
                className={`group text-left rounded-xl border p-6 flex flex-col justify-between transition ${
                  darkMode
                    ? "border-zinc-800 bg-black text-white hover:border-white"
                    : "border-zinc-300 bg-white text-zinc-900 hover:border-black"
                }`}
              >
                <div>
                  <p
                    className={`text-xs font-mono uppercase tracking-wider ${
                      darkMode ? "text-white" : "text-zinc-600"
                    }`}
                  >
                    Student Directory
                  </p>
                  <h2
                    className={`text-xl font-bold mt-2 ${
                      darkMode ? "text-white" : "text-zinc-900"
                    }`}
                  >
                    Student Lists
                  </h2>
                  <p className={`text-sm mt-1.5 ${darkMode ? "text-white" : "text-zinc-700"}`}>
                    Open Year 7, Year 8, Year 9, O Level, and A Level student information lists.
                  </p>
                </div>
                <div
                  className={`mt-6 pt-4 border-t ${
                    darkMode ? "border-zinc-800" : "border-zinc-200"
                  }`}
                >
                  <span
                    className={`text-sm font-semibold group-hover:underline ${
                      darkMode ? "text-white" : "text-zinc-900"
                    }`}
                  >
                    Open Student Lists &rarr;
                  </span>
                </div>
              </button>

              <div
                className={`rounded-xl border p-6 flex flex-col justify-between transition ${
                  darkMode
                    ? "border-zinc-800 bg-black text-white"
                    : "border-zinc-300 bg-white text-zinc-900"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p
                      className={`text-xs font-mono uppercase tracking-wider ${
                        darkMode ? "text-white" : "text-zinc-600"
                      }`}
                    >
                      Standalone Mini-App
                    </p>
                    <h2
                      className={`text-xl font-bold mt-2 ${
                        darkMode ? "text-white" : "text-zinc-900"
                      }`}
                    >
                      Gate Check-In &amp; Attendance
                    </h2>
                    <p className={`text-sm mt-1.5 ${darkMode ? "text-white" : "text-zinc-700"}`}>
                      Launch the check-in dashboard, scanner terminal, or pending scan queue.
                    </p>
                  </div>
                  <Link
                    href="/students"
                    className="shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition bg-black text-white hover:bg-zinc-800"
                  >
                    Open Check-In &rarr;
                  </Link>
                </div>
                <div className="mt-6 flex flex-wrap gap-2.5">
                  <Link
                    href="/students"
                    className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                      darkMode
                        ? "border-zinc-700 bg-black text-white hover:bg-zinc-900"
                        : "border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100"
                    }`}
                  >
                    Scanner (/terminal)
                  </Link>
                  <Link
                    href="/students"
                    className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                      darkMode
                        ? "border-zinc-700 bg-black text-white hover:bg-zinc-900"
                        : "border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100"
                    }`}
                  >
                    Pending (/pending)
                  </Link>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3
                className={`text-xs font-mono uppercase tracking-wider ${
                  darkMode ? "text-white" : "text-zinc-600"
                }`}
              >
                Other Features Overview
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  {
                    tag: "Structure",
                    title: "Academic Setup",
                    desc: "Manage levels, majors, courses, and class sections.",
                    href: "/academic-setup",
                  },
                  {
                    tag: "Timetable",
                    title: "Schedules",
                    desc: "View and organize weekly timetables and class slots.",
                    href: "/schedule",
                  },
                  {
                    tag: "Guardians",
                    title: "Parents",
                    desc: "Browse guardian contacts and linked student records.",
                    href: "/parents",
                  },
                  {
                    tag: "Faculty",
                    title: "Teachers",
                    desc: "Manage faculty profiles and teaching assignments.",
                    href: "/teachers",
                  },
                  {
                    tag: "Attendance",
                    title: "Teacher Attendance",
                    desc: "Track daily instructor check-ins and attendance logs.",
                    href: "/teacher-attendance",
                  },
                ].map((item) => (
                  <Link
                    key={item.title}
                    href={item.href}
                    className={`rounded-xl border p-5 transition block ${
                      darkMode
                        ? "border-zinc-800 bg-black text-white hover:border-white"
                        : "border-zinc-300 bg-white text-zinc-900 hover:border-black"
                    }`}
                  >
                    <p
                      className={`text-[11px] font-mono uppercase tracking-wider ${
                        darkMode ? "text-white" : "text-zinc-600"
                      }`}
                    >
                      {item.tag}
                    </p>
                    <h4
                      className={`text-base font-bold mt-1.5 ${
                        darkMode ? "text-white" : "text-zinc-900"
                      }`}
                    >
                      {item.title}
                    </h4>
                    <p className={`text-xs mt-1 ${darkMode ? "text-white" : "text-zinc-700"}`}>
                      {item.desc}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </>
        ) : (
          <>
            <div
              className={`flex flex-wrap items-center justify-between gap-4 border-b pb-5 ${
                darkMode ? "border-zinc-800" : "border-zinc-200"
              }`}
            >
              <div>
                <p
                  className={`text-xs font-mono uppercase tracking-wider ${
                    darkMode ? "text-white" : "text-zinc-600"
                  }`}
                >
                  Admin Hub &bull; Student Lists
                </p>
                <h1
                  className={`text-2xl md:text-3xl font-bold mt-1 ${
                    darkMode ? "text-white" : "text-zinc-900"
                  }`}
                >
                  Student Lists
                </h1>
                <p className={`text-sm mt-1 ${darkMode ? "text-white" : "text-zinc-700"}`}>
                  Tap any student row to view full details, download QR, or generate a new QR in a right-side panel.
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setView("hub")}
                  className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                    darkMode
                      ? "border-zinc-700 bg-black text-white hover:bg-zinc-900"
                      : "border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100"
                  }`}
                >
                  &larr; Back to Admin Hub
                </button>
                <button
                  type="button"
                  onClick={loadStudents}
                  className="rounded-lg border border-black bg-black text-white px-3.5 py-2 text-xs font-semibold hover:bg-zinc-800 transition"
                >
                  {loading ? "Refreshing..." : "Refresh"}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {YEAR_TABS.map((tab) => {
                
const active = selectedYear === tab;
                const count = students.filter((s) => matchesYearTab(s, tab)).length;
                return (
                  <button
                    key={tab}
type="button"
                    onClick={() => setSelectedYear(tab)}
                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                      active
                        ? "bg-black text-white"
                        : darkMode
                          ? "border border-zinc-700 bg-black text-white hover:bg-zinc-900"
                          : "border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100"
                    }`}
                  >
                    <span>{tab}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[11px] font-mono ${
                        active
                          ? "bg-zinc-800 text-white"
                          : darkMode
                            ? "bg-zinc-900 text-white"
                            : "bg-zinc-200 text-zinc-900"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Student ID, name, year, major, or class..."
                className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition ${
                  darkMode
                    ? "border-zinc-700 bg-black text-white placeholder:text-zinc-400 focus:border-white"
                    : "border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-500 focus:border-black"
                }`}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <div
                className={`lg:col-span-2 overflow-x-auto rounded-xl border transition ${
                  darkMode
                    ? "border-zinc-800 bg-black text-white"
                    : "border-zinc-300 bg-white text-zinc-900"
                }`}
              >
                <table className="w-full text-left text-xs">
                  <thead
                    className={`border-b ${
                      darkMode ? "border-zinc-800 text-white" : "border-zinc-200 text-zinc-700"
                    }`}
                  >
                    <tr>
                      <th className="px-4 py-3 font-mono uppercase">Student ID</th>
                      <th className="px-4 py-3 font-mono uppercase">Name</th>
                      <th className="px-4 py-3 font-mono uppercase">Level</th>
                      <th className="px-4 py-3 font-mono uppercase">Year</th>
                      <th className="px-4 py-3 font-mono uppercase">Major</th>
                      <th className="px-4 py-3 font-mono uppercase">Class</th>
                      <th className="px-4 py-3 font-mono uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center">
                          {loading ? "Loading students..." : "No matching students found."}
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((s) => {
                        
const isSelected = selectedStudent && String(selectedStudent.id) === String(s.id);
                        return (
                          <tr
                            key={String(s.id)}
                            onClick={() => setSelectedStudent(s)}
                            className={`cursor-pointer border-b last:border-b-0 transition ${
                              isSelected
                                ? darkMode
                                  ? "bg-zinc-800 text-white"
                                  : "bg-zinc-200 text-zinc-900"
                                : darkMode
                                  ? "border-zinc-800 bg-black text-white hover:bg-zinc-900"
                                  : "border-zinc-200 bg-white text-zinc-900 hover:bg-zinc-100"
                            }`}
                          >
                            <td className="px-4 py-3 font-mono font-semibold">{getStudentCode(s)}</td>
                            <td className="px-4 py-3 font-medium">{getStudentName(s)}</td>
                            <td className="px-4 py-3">{getLevelTitle(s) || "-"}</td>
                            <td className="px-4 py-3">{toSafeText(s.academicYear) || "-"}</td>
                            <td className="px-4 py-3">{getMajorTitle(s)}</td>
                            <td className="px-4 py-3">{getClassTitle(s)}</td>
                            <td className="px-4 py-3">
                              <span className="inline-block rounded px-2 py-0.5 text-[10px] font-mono uppercase bg-black text-white">
                                {toSafeText(s.status) || "ACTIVE"}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div
                className={`rounded-xl border p-5 space-y-4 transition ${
                  darkMode
                    ? "border-zinc-800 bg-black text-white"
                    : "border-zinc-300 bg-white text-zinc-900"
                }`}
              >
                {selectedStudent ? (
                  <>
                    <div>
                      <p
                        className={`text-xs font-mono uppercase ${
                          darkMode ? "text-white" : "text-zinc-600"
                        }`}
                      >
                        Student Details
                      </p>
                      <h2 className="text-xl font-bold mt-0.5">{getStudentName(selectedStudent)}</h2>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div
                        className={`flex justify-between py-1.5 border-b ${
                          darkMode ? "border-zinc-800" : "border-zinc-200"
                        }`}
                      >
                        <span>Level</span>
                        <span className="font-medium">{getLevelTitle(selectedStudent) || "-"}</span>
                      </div>
                      <div
                        className={`flex justify-between py-1.5 border-b ${
                          darkMode ? "border-zinc-800" : "border-zinc-200"
                        }`}
                      >
                        <span>Academic Year</span>
                        <span className="font-medium">
                          {toSafeText(selectedStudent.academicYear) || "-"}
                        </span>
                      </div>
                      <div
                        className={`flex justify-between py-1.5 border-b ${
                          darkMode ? "border-zinc-800" : "border-zinc-200"
                        }`}
                      >
                        <span>Major</span>
                        <span className="font-medium">{getMajorTitle(selectedStudent)}</span>
                      </div>
                      <div
                        className={`flex justify-between py-1.5 border-b ${
                          darkMode ? "border-zinc-800" : "border-zinc-200"
                        }`}
                      >
                        <span>Assigned Class</span>
                        <span className="font-medium">{getClassTitle(selectedStudent)}</span>
                      </div>
                      <div
                        className={`flex justify-between py-1.5 border-b ${
                          darkMode ? "border-zinc-800" : "border-zinc-200"
                        }`}
                      >
                        <span>Phone</span>
                        <span className="font-medium">
                          {toSafeText(selectedStudent.phone) || "-"}
                        </span>
                      </div>
                      <div
                        className={`flex justify-between py-1.5 border-b ${
                          darkMode ? "border-zinc-800" : "border-zinc-200"
                        }`}
                      >
                        <span>Parent / Guardian</span>
                        <span className="font-medium">{getParentName(selectedStudent)}</span>
                      </div>
                    </div>

                    <div
                      className={`rounded-xl p-4 text-center space-y-3 border ${
                        darkMode
                          ? "border-zinc-700 bg-zinc-950 text-white"
                          : "border-zinc-300 bg-zinc-50 text-zinc-900"
                      }`}
                    >
                      <p className="text-[11px] font-mono uppercase tracking-widest">Gate Pass QR</p>
                      {drawerQrSrc && (
                        <img
                          src={drawerQrSrc}
                          alt={`${getStudentName(selectedStudent)} QR Code`}
                          className="mx-auto h-40 w-40 rounded-lg bg-white p-2 border border-zinc-300"
                        />
                      )}
                      <p className="text-[11px] font-mono">{getStudentCode(selectedStudent)}</p>
                      <div className="flex flex-wrap justify-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleDownloadQr(selectedStudent)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                            darkMode
                              ? "border-zinc-700 bg-black text-white hover:bg-zinc-900"
                              : "border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100"
                          }`}
                        >
                          Download QR
                        </button>
                        <button
                          type="button"
                          onClick={handleUpdateQr}
                          disabled={regeneratingQr}
                          className="rounded-lg px-3 py-1.5 text-xs font-semibold transition bg-black text-white hover:bg-zinc-800"
                        >
                          {regeneratingQr ? "Updating..." : "Update QR"}
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-xs">Select a student row to inspect details and QR code.</p>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </AdminShell>
  );
}
