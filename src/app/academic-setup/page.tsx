"use client";

import React, { useEffect, useState, useMemo } from "react";
import { AdminShell } from "@/components/AdminShell";

type TabKey = "students" | "classes" | "parents" | "teachers" | "subjects";

type SubjectItem = {
  id: string;
  courseCode: string;
  title: string;
  description?: string | null;
  status?: string;
};

type LevelOption = {
  id: string;
  title: string;
  code?: string | null;
};

type ClassItem = {
  id: string;
  classCode: string;
  title: string;
  room?: string | null;
  levelId?: string | null;
  level?: { id: string; title: string } | null;
  status?: string;
};

type StudentItem = {
  id: number;
  uniqueCode: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  academicYear?: string | null;
  className?: string | null;
  accountStatus?: string;
  parentId?: string | null;
  dateOfBirth?: string | null;
  enrollmentDate?: string | null;
  guardianContact?: string | null;
  examCandidateNumber?: string | null;
  parent?: {
 parentCode: string;
 name: string;
  } | null;
};

type ParentItem = {
  id: string;
  parentCode: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  accountStatus?: string;
  students?: {
 id: number;
 uniqueCode: string;
 name: string;
 className?: string | null;
  }[];
};

type TeacherItem = {
  id: string;
  teacherCode: string;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  specialty?: string | null;
  status?: string;
};

const THEME_STORAGE_KEY = "hinthar_theme_mode";

const FALLBACK_LEVELS: LevelOption[] = [
  { id: "", title: "IAL (A Level)", code: "IAL" },
  { id: "", title: "IGCSE (O Level)", code: "IGCSE" },
  { id: "", title: "Year 7", code: "Y7" },
  { id: "", title: "Year 8", code: "Y8" },
  { id: "", title: "Year 9", code: "Y9" },
];

function levelPrefix(lvl: LevelOption): string {
  const raw = (lvl.code || lvl.title || "COH").trim().toUpperCase();
  const match = raw.match(/^[A-Z0-9]+/);
  return match ? match[0] : "COH";
}

export default function AcademicSetupPage() {
  const [darkMode, setDarkMode] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>("students");
  const [setupHubView, setSetupHubView] = useState<boolean>(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | number | null>(null);
  const [qrModal, setQrModal] = useState<{
 student: StudentItem;
 qrValue: string;
 qrImageUrl?: string;
 loading: boolean;
  } | null>(null);

  const [students, setStudents] = useState<StudentItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [levels, setLevels] = useState<LevelOption[]>(FALLBACK_LEVELS);
  const [parents, setParents] = useState<ParentItem[]>([]);
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [customLevels, setCustomLevels] = useState<LevelOption[]>([]);
  const [newLevelTitle, setNewLevelTitle] = useState("");
  const [addingLevel, setAddingLevel] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  const [studentForm, setStudentForm] = useState({
 uniqueCode: "",
 name: "",
 email: "",
 phone: "",
 academicYear: "2026",
 className: "",
    dateOfBirth: "",
    enrollmentDate: "11/26/2026",
    guardianContact: "",
    examCandidateNumber: "",
  });

  const [cohortForm, setCohortForm] = useState({
 selectedLevelKey: FALLBACK_LEVELS[0].title,
 cohortLetter: "",
 subCohortNumber: "",
 room: "",
  });

  const [parentForm, setParentForm] = useState({
 parentCode: "",
 name: "",
 phone: "",
 email: "",
 studentIds: [] as number[],
  });
  const [selectedStudentId, setSelectedStudentId] = useState("");

  const [teacherForm, setTeacherForm] = useState({
 teacherCode: "",
 fullName: "",
 email: "",
 phone: "",
 specialty: "",
  });

  const [subjectForm, setSubjectForm] = useState({
 courseCode: "",
 title: "",
 description: "",
  });

  const activeLevelObj = useMemo(() => {
    const key = (cohortForm.selectedLevelKey || "").trim();
    const matched = levels.find((l) => l.id === key || l.title === key);
    if (matched) return matched;
    if (key) return { id: "", title: key };
    return levels[0] || FALLBACK_LEVELS[0];
  }, [levels, cohortForm.selectedLevelKey]);

  const resultingIdentifier = useMemo(() => {
    const letter = cohortForm.cohortLetter.trim().toUpperCase();
    const sub = cohortForm.subCohortNumber.trim();
    if (!letter) return "?";
    return `${letter}${sub}`;
  }, [cohortForm.cohortLetter, cohortForm.subCohortNumber]);

  useEffect(() => {
 try {
 const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
 if (saved === "dark") {
 setDarkMode(true);
 }
 } catch {
 // Ignore storage errors
 }

 const onThemeChange = (event: Event) => {
 const customEvent = event as CustomEvent<{ darkMode?: boolean }>;
 if (typeof customEvent.detail?.darkMode === "boolean") {
 setDarkMode(customEvent.detail.darkMode);
 }
 };

 window.addEventListener("hinthar:theme-changed", onThemeChange);
 return () => window.removeEventListener("hinthar:theme-changed", onThemeChange);
  }, []);

  function toggleTheme() {
 setDarkMode((prev) => {
 const next = !prev;
 try {
 window.localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
 window.dispatchEvent(
 new CustomEvent("hinthar:theme-changed", { detail: { darkMode: next } })
 );
 } catch {
 // Ignore storage errors
 }
 return next;
 });
  }

  async function loadAll() {
 const [studentsRes, classesRes, parentsRes, teachersRes, subjectsRes] = await Promise.all([
 fetch("/api/students", { cache: "no-store" }),
 fetch("/api/classes", { cache: "no-store" }),
 fetch("/api/parents", { cache: "no-store" }),
 fetch("/api/teachers", { cache: "no-store" }),
 fetch("/api/courses", { cache: "no-store" }),
 ]);

 const studentsData = await studentsRes.json().catch(() => ({}));
 const classesData = await classesRes.json().catch(() => ({}));
 const parentsData = await parentsRes.json().catch(() => ({}));
 const teachersData = await teachersRes.json().catch(() => ({}));
 const subjectsData = await subjectsRes.json().catch(() => ({}));

 const studentList: StudentItem[] = Array.isArray(studentsData)
 ? studentsData
 : Array.isArray(studentsData?.students)
 ? studentsData.students
 : Array.isArray(studentsData?.results)
 ? studentsData.results
 : [];

 setStudents(studentList);

 const classList: ClassItem[] = Array.isArray(classesData)
 ? classesData
 : Array.isArray(classesData?.classes)
 ? classesData.classes
 : Array.isArray(classesData?.results)
 ? classesData.results
 : [];
 setClasses(classList);

 const metaLevels: LevelOption[] = Array.isArray(classesData?.meta?.levels)
 ? classesData.meta.levels
 : [];
 if (metaLevels.length > 0) {
 setLevels((metaLevels).filter((l: LevelOption) => !/^\s*(K|L)\s*Level\s*$/i.test(l.title || "")));
 setCohortForm((prev) => {
 const exists = metaLevels.some((l) => (l.id || l.title) === prev.selectedLevelKey);
 return exists
 ? prev
 : { ...prev, selectedLevelKey: metaLevels[0].id || metaLevels[0].title };
 });
 }

 setParents(
 Array.isArray(parentsData)
 ? parentsData
 : Array.isArray(parentsData?.parents)
 ? parentsData.parents
 : Array.isArray(parentsData?.results)
 ? parentsData.results
 : []
 );
 setTeachers(
 Array.isArray(teachersData)
 ? teachersData
 : Array.isArray(teachersData?.teachers)
 ? teachersData.teachers
 : Array.isArray(teachersData?.results)
 ? teachersData.results
 : []
 );
 setSubjects(
 Array.isArray(subjectsData)
 ? subjectsData
 : Array.isArray(subjectsData?.courses)
 ? subjectsData.courses
 : Array.isArray(subjectsData?.subjects)
 ? subjectsData.subjects
 : Array.isArray(subjectsData?.results)
 ? subjectsData.results
 : []
 );
  }

  useEffect(() => {
 void loadAll();
  }, []);

  function selectListTab(tab: TabKey) {
    setSetupHubView(false);
 setError("");
 setBanner("");
 setActiveTab(tab);
  }

  function openCreateDrawerFor(tab: TabKey, e: React.MouseEvent) {
 e.stopPropagation();
 setEditingId(null);
 setError("");
 setBanner("");
 setActiveTab(tab);
 setDrawerOpen(true);
  }

  async function handleAddInlineLevel() {
 const trimmed = newLevelTitle.trim();
 if (!trimmed) return;
 setError("");
 const levelCode =
 "LVL-" +
 trimmed
 .toUpperCase()
 .replace(/[^A-Z0-9]+/g, "")
 .slice(0, 8);

 try {
 const res = await fetch("/api/levels", {
 method: "POST",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({
 title: trimmed,
 levelCode: levelCode.length > 4 ? levelCode : undefined,
 }),
 });
 const data = await res.json().catch(() => ({}));
 if (res.ok && data?.title) {
 const created: LevelOption = {
 id: String(data.id || ""),
 title: String(data.title),
 code: data.levelCode || levelCode,
 };
 setCustomLevels((prev) => [...prev, created]);
 setCohortForm((prev) => ({ ...prev, selectedLevelTitle: created.title }));
 setNewLevelTitle("");
 setAddingLevel(false);
 return;
 }
 if (res.status === 409) {
 setCohortForm((prev) => ({ ...prev, selectedLevelTitle: trimmed }));
 setNewLevelTitle("");
 setAddingLevel(false);
 return;
 }
 setError(
 Array.isArray(data?.message)
 ? data.message.join(", ")
 : data?.message || data?.error || "Could not save level to backend."
 );
 } catch {
 const fallbackCode = trimmed
 .toUpperCase()
 .replace(/[^A-Z0-9]+/g, "_")
 .replace(/^_+|_+$/g, "");
 setCustomLevels((prev) => [...prev, { id: "", title: trimmed, code: fallbackCode }]);
 setCohortForm((prev) => ({ ...prev, selectedLevelTitle: trimmed }));
 setNewLevelTitle("");
 setAddingLevel(false);
 }
  }
  function addStudentToParent() {
 const numId = Number(selectedStudentId);
 if (!numId) return;
 setParentForm((prev) => ({
 ...prev,
 studentIds: prev.studentIds.includes(numId)
 ? prev.studentIds
 : [...prev.studentIds, numId],
 }));
 setSelectedStudentId("");
  }

  function removeStudentFromParent(id: number) {
 const numId = Number(id);
 setParentForm((prev) => ({
 ...prev,
 studentIds: prev.studentIds.filter((item) => item !== numId),
 }));
  }

  async function handleCreateStudent(e: React.FormEvent) {
 e.preventDefault();
 setError("");
 setBanner("");
 if (!studentForm.name.trim()) {
 setError("Student name is required.");
 return;
 }
 setSaving(true);
 try {
 const res = await fetch("/api/students", {
 method: "POST",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({
 uniqueCode: studentForm.uniqueCode.trim() || undefined,
 name: studentForm.name.trim(),
 email: studentForm.email.trim() || undefined,
 phone: studentForm.phone.trim() || undefined,
 academicYear: studentForm.academicYear.trim() || undefined,
 className: studentForm.className.trim() || undefined,
            dateOfBirth: (studentForm.dateOfBirth ?? "").trim() || undefined,
            enrollmentDate: (studentForm.enrollmentDate ?? "").trim() || undefined,
            guardianContact: (studentForm.guardianContact ?? "").trim() || undefined,
            examCandidateNumber: (studentForm.examCandidateNumber ?? "").trim() || undefined,
 }),
 });
 const data = await res.json().catch(() => ({}));
 if (!res.ok) {
 setError(data?.message || data?.error || "Could not create student.");
 return;
 }
 setStudentForm({
 uniqueCode: "",
 name: "",
 email: "",
 phone: "",
 academicYear: studentForm.academicYear || "2026",
      className: "",
      dateOfBirth: "",
      enrollmentDate: "11/26/2026",
      guardianContact: "",
      examCandidateNumber: "",
 });
 setBanner(`Student "${data?.name || "Student"}" created.`);
 setDrawerOpen(false);
 await loadAll();
 } catch {
 setError("Network error while creating student.");
 } finally {
 setSaving(false);
 }
  }

  async function handleCreateCohort(e: React.FormEvent) {
 e.preventDefault();
 setError("");
 setBanner("");
 const letter = cohortForm.cohortLetter.trim().toUpperCase();
 if (!/^[A-Z]$/.test(letter)) {
 setError("Cohort must be a single letter (e.g. K, A, B).");
 return;
 }
 const sub = cohortForm.subCohortNumber.trim();
 if (sub && !/^\d+$/.test(sub)) {
 setError("Sub-cohort category must be a number (e.g. 1, 2).");
 return;
 }

 const identifier = resultingIdentifier;
 const compactCode = `COH-${`${levelPrefix(activeLevelObj)}${identifier}`.replace(/[^A-Z0-9]/gi, "").toUpperCase()}`;

 setSaving(true);
 try {
 const res = await fetch("/api/classes", {
 method: "POST",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({
          title: identifier,
          classCode: compactCode,
          levelId: activeLevelObj.id || undefined,
          levelTitle: activeLevelObj.title,
          room: null,
        }),
 });
 const data = await res.json().catch(() => ({}));
 if (!res.ok) {
 setError(
 Array.isArray(data?.message)
 ? data.message.join(", ")
 : data?.message || data?.error || "Could not create cohort."
 );
 return;
 }
 setCohortForm((prev) => ({
 ...prev,
 cohortLetter: "",
 subCohortNumber: "",
 room: "",
 }));
 setBanner(`Cohort "${data?.title || identifier}" created.`);
 setDrawerOpen(false);
 await loadAll();
 } catch {
 setError("Network error while creating cohort.");
 } finally {
 setSaving(false);
 }
  }

  async function handleCreateParent(e: React.FormEvent) {
 e.preventDefault();
 setError("");
 setBanner("");
 if (!parentForm.name.trim()) {
 setError("Parent name is required.");
 return;
 }
 setSaving(true);
 try {
 const res = await fetch("/api/parents", {
 method: "POST",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({
 parentCode: parentForm.parentCode.trim() || undefined,
 name: parentForm.name.trim(),
 phone: parentForm.phone.trim() || undefined,
 email: parentForm.email.trim() || undefined,
 studentIds: parentForm.studentIds.map(Number),
 }),
 });
 const data = await res.json().catch(() => ({}));
 if (!res.ok) {
 setError(
 Array.isArray(data?.message)
 ? data.message.join(", ")
 : data?.message || data?.error || "Could not create parent."
 );
 return;
 }
 setParentForm({
 parentCode: "",
 name: "",
 phone: "",
 email: "",
 studentIds: [],
 });
 setSelectedStudentId("");
 setBanner(`Parent "${data?.name || data?.parent?.name || "Parent"}" created.`);
 setDrawerOpen(false);
 await loadAll();
 } catch {
 setError("Network error while creating parent.");
 } finally {
 setSaving(false);
 }
  }

  async function handleDeleteStudent(id: number, name: string) {
 if (!confirm(`Delete student "${name}"?`)) return;
 setError("");
 setBanner("");
 const res = await fetch(`/api/students/${encodeURIComponent(String(id))}`, {
 method: "DELETE",
 });
 const data = await res.json().catch(() => ({}));
 if (!res.ok) {
 setError(data?.message || data?.error || "Could not delete student.");
 return;
 }
 setBanner(`Student "${name}" deleted.`);
 await loadAll();
  }

  async function handleDeleteCohort(id: string, title: string) {
 if (!confirm(`Delete cohort "${title}"?`)) return;
 setError("");
 setBanner("");
 const res = await fetch(`/api/classes/${encodeURIComponent(id)}`, {
 method: "DELETE",
 });
 const data = await res.json().catch(() => ({}));
 if (!res.ok) {
 setError(data?.message || data?.error || "Could not delete cohort.");
 return;
 }
 setBanner(`Cohort "${title}" deleted.`);
 await loadAll();
  }

  async function handleDeleteTeacher(id: string, name: string) {
 if (!confirm(`Delete teacher "${name}"?`)) return;
 setError("");
 setBanner("");
 const res = await fetch(`/api/teachers/${encodeURIComponent(id)}`, {
 method: "DELETE",
 });
 const data = await res.json().catch(() => ({}));
 if (!res.ok) {
 setError(data?.message || data?.error || "Could not delete teacher.");
 return;
 }
 setBanner(`Teacher "${name}" deleted.`);
 await loadAll();
  }

  async function handleDeleteSubject(id: string, title: string) {
 if (!confirm(`Delete subject "${title}"?`)) return;
 setError("");
 setBanner("");
 const res = await fetch(`/api/courses/${encodeURIComponent(id)}`, {
 method: "DELETE",
 });
 const data = await res.json().catch(() => ({}));
 if (!res.ok) {
 setError(data?.message || data?.error || "Could not delete subject.");
 return;
 }
 setBanner(`Subject "${title}" deleted.`);
 await loadAll();
  }
  function startEditStudent(s: StudentItem) {
 setError("");
 setBanner("");
 setEditingId(s.id);
 setStudentForm({
 uniqueCode: s.uniqueCode || "",
 name: s.name || "",
 email: s.email || "",
 phone: s.phone || "",
 academicYear: s.academicYear || "2026",
      className: s.className || "",
      dateOfBirth: s.dateOfBirth || "",
      enrollmentDate: s.enrollmentDate || "11/26/2026",
      guardianContact: s.guardianContact || "",
      examCandidateNumber: s.examCandidateNumber || "",
 });
 setActiveTab("students");
 setDrawerOpen(true);
  }

  function startEditCohort(c: ClassItem) {
 setError("");
 setBanner("");
 setEditingId(c.id);
 const levelTitle = c.level?.title || FALLBACK_LEVELS[0].title;
 const prefix = levelPrefix({ id: c.level?.id || "", title: levelTitle });
 const rawTitle = (c.title || "").trim();
 const withoutPrefix = rawTitle.toUpperCase().startsWith(prefix + " ")
 ? rawTitle.slice(prefix.length).trim()
 : rawTitle;
 const match = withoutPrefix.match(/^([A-Za-z])(\d*)$/);
 setCohortForm({
 selectedLevelKey: ["IGCSE","Year 1","Year 2","Year 3","Year 4","Year 5","Year 6","Year 7","Year 8","Year 9"].includes(levelTitle) ? levelTitle : (c.level?.id || levelTitle),
 cohortLetter: match ? match[1].toUpperCase() : "",
 subCohortNumber: match ? match[2] : "",
 room: c.room || "",
 });
 setActiveTab("classes");
 setDrawerOpen(true);
  }

  function startEditParent(p: ParentItem) {
 setError("");
 setBanner("");
 setEditingId(p.id);
 setParentForm({
 parentCode: p.parentCode || "",
 name: p.name || "",
 phone: p.phone || "",
 email: p.email || "",
 studentIds: Array.isArray(p.students) ? p.students.map((st) => Number(st.id)) : [],
 });
 setSelectedStudentId("");
 setActiveTab("parents");
 setDrawerOpen(true);
  }

  function startEditTeacher(t: TeacherItem) {
 setError("");
 setBanner("");
 setEditingId(t.id);
 setTeacherForm({
 teacherCode: t.teacherCode || "",
 fullName: t.fullName || "",
 email: t.email || "",
 phone: t.phone || "",
 specialty: t.specialty || "",
 });
 setActiveTab("teachers");
 setDrawerOpen(true);
  }

  function startEditSubject(sub: SubjectItem) {
 setError("");
 setBanner("");
 setEditingId(sub.id);
 setSubjectForm({
 courseCode: sub.courseCode || "",
 title: sub.title || "",
 description: sub.description || "",
 });
 setActiveTab("subjects");
 setDrawerOpen(true);
  }

  async function handleUpdateStudent(e: React.FormEvent) {
 e.preventDefault();
 if (editingId === null) return;
 setError("");
 setBanner("");
 if (!studentForm.name.trim()) {
 setError("Student name is required.");
 return;
 }
 setSaving(true);
 try {
 const res = await fetch(`/api/students/${encodeURIComponent(String(editingId))}`, {
 method: "PATCH",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({
 uniqueCode: studentForm.uniqueCode.trim() || undefined,
 name: studentForm.name.trim(),
 email: studentForm.email.trim() || undefined,
 phone: studentForm.phone.trim() || undefined,
 academicYear: studentForm.academicYear.trim() || undefined,
 className: studentForm.className.trim() || undefined,
            dateOfBirth: (studentForm.dateOfBirth ?? "").trim() || undefined,
            enrollmentDate: (studentForm.enrollmentDate ?? "").trim() || undefined,
            guardianContact: (studentForm.guardianContact ?? "").trim() || undefined,
            examCandidateNumber: (studentForm.examCandidateNumber ?? "").trim() || undefined,
 }),
 });
 const data = await res.json().catch(() => ({}));
 if (!res.ok) {
 setError(
 Array.isArray(data?.message)
 ? data.message.join(", ")
 : data?.message || data?.error || "Could not update student."
 );
 return;
 }
 setEditingId(null);
 setDrawerOpen(false);
 setBanner(`Student "${data?.name || studentForm.name.trim()}" updated.`);
 await loadAll();
 } catch {
 setError("Network error while updating student.");
 } finally {
 setSaving(false);
 }
  }

  async function handleUpdateCohort(e: React.FormEvent) {
 e.preventDefault();
 if (editingId === null) return;
 setError("");
 setBanner("");
 const letter = cohortForm.cohortLetter.trim().toUpperCase();
 if (!/^[A-Z]$/.test(letter)) {
 setError("Cohort must be a single letter (e.g. K, A, B).");
 return;
 }
 const sub = cohortForm.subCohortNumber.trim();
 if (sub && !/^\d+$/.test(sub)) {
 setError("Sub-cohort category must be a number (e.g. 1, 2).");
 return;
 }
 const identifier = resultingIdentifier;
 const compactCode = `COH-${`${levelPrefix(activeLevelObj)}${identifier}`.replace(/[^A-Z0-9]/gi, "").toUpperCase()}`;
 setSaving(true);
 try {
 const res = await fetch(`/api/classes/${encodeURIComponent(String(editingId))}`, {
 method: "PATCH",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({
 title: identifier,
 classCode: compactCode,
 levelId: activeLevelObj.id || undefined,
          levelTitle: activeLevelObj.title,
 room: null,
 }),
 });
 const data = await res.json().catch(() => ({}));
 if (!res.ok) {
 setError(
 Array.isArray(data?.message)
 ? data.message.join(", ")
 : data?.message || data?.error || "Could not update cohort."
 );
 return;
 }
 setEditingId(null);
 setDrawerOpen(false);
 if (data && data.id) {
        setClasses((prev) => prev.map((item) => (item.id === data.id ? { ...item, ...data } : item)));
      }
      setBanner(`Cohort "${data?.title || identifier}" updated.`);
 await loadAll();
 } catch {
 setError("Network error while updating cohort.");
 } finally {
 setSaving(false);
 }
  }

  async function handleUpdateParent(e: React.FormEvent) {
 e.preventDefault();
 if (editingId === null) return;
 setError("");
 setBanner("");
 if (!parentForm.name.trim()) {
 setError("Parent name is required.");
 return;
 }
 setSaving(true);
 try {
 const res = await fetch(`/api/parents/${encodeURIComponent(String(editingId))}`, {
 method: "PATCH",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({
 parentCode: parentForm.parentCode.trim() || undefined,
 name: parentForm.name.trim(),
 phone: parentForm.phone.trim() || undefined,
 email: parentForm.email.trim() || undefined,
 studentIds: parentForm.studentIds.map(Number),
 }),
 });
 const data = await res.json().catch(() => ({}));
 if (!res.ok) {
 setError(
 Array.isArray(data?.message)
 ? data.message.join(", ")
 : data?.message || data?.error || "Could not update parent."
 );
 return;
 }
 setEditingId(null);
 setDrawerOpen(false);
 setBanner(`Parent "${data?.name || parentForm.name.trim()}" updated.`);
 await loadAll();
 } catch {
 setError("Network error while updating parent.");
 } finally {
 setSaving(false);
 }
  }

  async function handleUpdateTeacher(e: React.FormEvent) {
 e.preventDefault();
 if (editingId === null) return;
 setError("");
 setBanner("");
 if (!teacherForm.fullName.trim()) {
 setError("Teacher full name is required.");
 return;
 }
 setSaving(true);
 try {
 const res = await fetch(`/api/teachers/${encodeURIComponent(String(editingId))}`, {
 method: "PATCH",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({
 teacherCode: teacherForm.teacherCode.trim() || undefined,
 fullName: teacherForm.fullName.trim(),
 name: teacherForm.fullName.trim(),
 email: teacherForm.email.trim() || undefined,
 phone: teacherForm.phone.trim() || undefined,
 specialty: teacherForm.specialty.trim() || undefined,
 }),
 });
 const data = await res.json().catch(() => ({}));
 if (!res.ok) {
 setError(
 Array.isArray(data?.message)
 ? data.message.join(", ")
 : data?.message || data?.error || "Could not update teacher."
 );
 return;
 }
 setEditingId(null);
 setDrawerOpen(false);
 setBanner(`Teacher "${data?.fullName || teacherForm.fullName.trim()}" updated.`);
 await loadAll();
 } catch {
 setError("Network error while updating teacher.");
 } finally {
 setSaving(false);
 }
  }

  async function handleUpdateSubject(e: React.FormEvent) {
 e.preventDefault();
 if (editingId === null) return;
 setError("");
 setBanner("");
 if (!subjectForm.title.trim()) {
 setError("Subject title is required.");
 return;
 }
 setSaving(true);
 try {
 const res = await fetch(`/api/courses/${encodeURIComponent(String(editingId))}`, {
 method: "PATCH",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({
 courseCode: subjectForm.courseCode.trim() || undefined,
 title: subjectForm.title.trim(),
 description: subjectForm.description.trim() || undefined,
 }),
 });
 const data = await res.json().catch(() => ({}));
 if (!res.ok) {
 setError(
 Array.isArray(data?.message)
 ? data.message.join(", ")
 : data?.message || data?.error || "Could not update subject."
 );
 return;
 }
 setEditingId(null);
 setDrawerOpen(false);
 setBanner(`Subject "${data?.title || subjectForm.title.trim()}" updated.`);
 await loadAll();
 } catch {
 setError("Network error while updating subject.");
 } finally {
 setSaving(false);
 }
  }
    async function handleViewOrGenerateQr(student: StudentItem, forceRegenerate = false) {
    setError("");
    setBanner("");
    setQrModal({
      student,
      qrValue: "",
      qrImageUrl: undefined,
      loading: true,
    });

    try {
      const endpoint = forceRegenerate
        ? `/api/students/${encodeURIComponent(String(student.id))}/regenerate-qr`
        : `/api/students/${encodeURIComponent(String(student.id))}/qr`;

      const res = await fetch(endpoint, {
        method: forceRegenerate ? "PATCH" : "GET",
        headers: { "Content-Type": "application/json" },
        body: forceRegenerate ? JSON.stringify({ regenerateQr: true, regenerate_qr: true }) : undefined,
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setQrModal(null);
        setError(data?.message || data?.error || `Could not ${forceRegenerate ? "regenerate" : "load"} QR (${res.status}).`);
        return;
      }

      const nested =
        data && typeof data === "object"
          ? ((data.student as Record<string, unknown> | undefined) ||
              (data.data as Record<string, unknown> | undefined) ||
              {})
          : {};

      const rawImage =
        data?.qrDataUrl ||
        data?.qrImage ||
        data?.dataUrl ||
        data?.imageUrl ||
        data?.qr?.dataUrl ||
        data?.qr?.imageUrl ||
        nested?.qrDataUrl ||
        nested?.qrImage ||
        nested?.dataUrl ||
        nested?.imageUrl ||
        "";

      const tokenOrCode =
        data?.qrToken ||
        data?.checkInToken ||
        data?.qrCodeData ||
        data?.token ||
        data?.qrCode ||
        data?.code ||
        data?.qr?.token ||
        nested?.qrToken ||
        nested?.checkInToken ||
        nested?.qrCodeData ||
        nested?.token ||
        nested?.qrCode ||
        student.uniqueCode;

      const baseImg =
        typeof rawImage === "string" && rawImage.trim().length > 0
          ? rawImage.trim()
          : `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(
              String(tokenOrCode)
            )}`;

      const finalImg =
        forceRegenerate && !baseImg.startsWith("data:")
          ? `${baseImg}${baseImg.includes("?") ? "&" : "?"}_t=${Date.now()}`
          : baseImg;

      setQrModal({
        student,
        qrValue: String(tokenOrCode),
        qrImageUrl: finalImg,
        loading: false,
      });

      if (forceRegenerate) {
        setBanner(`QR code regenerated for ${student.name} (${student.uniqueCode}).`);
      }
    } catch {
      setQrModal(null);
      setError("Network error while updating/loading QR code.");
    }
  }
  async function handleDeleteParent(id: string) {
 if (!confirm("Delete this parent record? Linked students will remain intact.")) return;
 await fetch(`/api/parents/${encodeURIComponent(id)}`, { method: "DELETE" });
 await loadAll();
  }

  async function handleCreateTeacher(e: React.FormEvent) {
 e.preventDefault();
 setError("");
 setBanner("");
 if (!teacherForm.fullName.trim()) {
 setError("Teacher full name is required.");
 return;
 }
 setSaving(true);
 try {
 const res = await fetch("/api/teachers", {
 method: "POST",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({
 teacherCode: teacherForm.teacherCode.trim() || undefined,
 fullName: teacherForm.fullName.trim(),
 name: teacherForm.fullName.trim(),
 email: teacherForm.email.trim() || undefined,
 phone: teacherForm.phone.trim() || undefined,
 specialty: teacherForm.specialty.trim() || undefined,
 }),
 });
 const data = await res.json().catch(() => ({}));
 if (!res.ok) {
 setError(data?.message || data?.error || "Could not create teacher.");
 return;
 }
 setTeacherForm({
 teacherCode: "",
 fullName: "",
 email: "",
 phone: "",
 specialty: "",
 });
 setBanner(`Teacher "${data?.fullName || "Teacher"}" created.`);
 setDrawerOpen(false);
 await loadAll();
 } catch {
 setError("Network error while creating teacher.");
 } finally {
 setSaving(false);
 }
  }

  async function handleCreateSubject(e: React.FormEvent) {
 e.preventDefault();
 setError("");
 setBanner("");
 if (!subjectForm.title.trim()) {
 setError("Subject title is required.");
 return;
 }
 setSaving(true);
 try {
 const res = await fetch("/api/courses", {
 method: "POST",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({
 courseCode: subjectForm.courseCode.trim() || undefined,
 title: subjectForm.title.trim(),
 description: subjectForm.description.trim() || undefined,
 }),
 });
 const data = await res.json().catch(() => ({}));
 if (!res.ok) {
 setError(data?.message || data?.error || "Could not create subject.");
 return;
 }
 setSubjectForm({ courseCode: "", title: "", description: "" });
 setBanner(`Subject "${data?.title || "Subject"}" created.`);
 setDrawerOpen(false);
 await loadAll();
 } catch {
 setError("Network error while creating subject.");
 } finally {
 setSaving(false);
 }
  }

  const surfaceClass = darkMode
 ? "bg-zinc-950 text-zinc-100 border-zinc-800"
 : "bg-white text-zinc-900 border-zinc-200";
  const mutedTextClass = darkMode ? "text-zinc-400" : "text-zinc-600";
  const inputClass = darkMode
 ? "w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white placeholder:text-zinc-500 outline-none focus:border-zinc-400"
 : "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-zinc-900";
  const primaryBtnClass = darkMode
 ? "rounded-md bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wide text-zinc-950 hover:bg-zinc-200 disabled:opacity-50"
 : "rounded-md bg-zinc-900 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white hover:bg-zinc-800 disabled:opacity-50";

  const tabs: { key: TabKey; label: string; count: number }[] = [
 { key: "students", label: "Student", count: students.length },
 { key: "classes", label: "Cohort", count: classes.length },
 { key: "parents", label: "Parent", count: parents.length },
 { key: "teachers", label: "Teacher", count: teachers.length },
 { key: "subjects", label: "Subject", count: subjects.length },
  ];

  const selectedParentStudents = students.filter((st) =>
 parentForm.studentIds.includes(Number(st.id))
  );

  return (
 <AdminShell title="Directory - Students, Classes, Parents, Teachers and Subjects">
 <div className="space-y-6">
 <div className="flex flex-wrap items-center justify-between gap-3">
 <div>
 <h1 className="text-xl font-bold">Creation and Setup Hub</h1>
 <p className={`text-xs ${mutedTextClass}`}>
 Click a box to view its list, or click its + button to open the right-side creation box.
 </p>
 </div>
 <button
 type="button"
 onClick={toggleTheme}
 className={`rounded-lg border px-3 py-1.5 text-xs font-mono ${surfaceClass}`}
 >
 {darkMode ? "Mode: Dark (Switch to Light)" : "Mode: Light (Switch to Dark)"}
 </button>
 </div>

         {setupHubView ? (
          <div className="space-y-4">
            {error && (
              <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 max-w-5xl mx-auto">
                {error}
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto pt-2">
              {tabs.map((t, idx) => {
                const descriptions: Record<string, string> = {
                  students: "Manage student profiles, enrollment years, cohorts, and gate QR passes.",
                  classes: "Configure academic cohorts, education levels, and assigned classrooms.",
                  parents: "Manage parent and guardian records linked to enrolled students.",
                  teachers: "Maintain faculty directory, specialties, and contact details.",
                  subjects: "Organize curriculum subjects, course codes, and level offerings.",
                };
                const codeBadge = `SET-0${idx + 1}`;
                return (
                  <div
                    key={t.key}
                    role="button"
                    tabIndex={0}
                    onClick={() => selectListTab(t.key)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        selectListTab(t.key);
                      }
                    }}
                    className={`group cursor-pointer w-full h-[248px] rounded-xl border overflow-hidden flex flex-col text-left transition ${
                      darkMode
                        ? "border-zinc-800 bg-zinc-950 text-white hover:border-white"
                        : "border-zinc-300 bg-white text-zinc-900 hover:border-black"
                    }`}
                  >
                    {/* Top Visual Block (matches Admin Hub upper frame) */}
                    <div
                      className={`h-[144px] w-full border-b px-5 py-4 flex flex-col justify-between ${
                        darkMode
                          ? "border-zinc-800 bg-zinc-900/70"
                          : "border-zinc-200 bg-zinc-100/80"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-[11px] font-mono uppercase tracking-wider ${
                            darkMode ? "text-zinc-400" : "text-zinc-500"
                          }`}
                        >
                          {t.count} RECORDS
                        </span>
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                              darkMode
                                ? "border-zinc-700 text-zinc-300"
                                : "border-zinc-300 bg-white text-zinc-600"
                            }`}
                          >
                            {codeBadge}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => openCreateDrawerFor(t.key, e)}
                            aria-label={`Create ${t.label}`}
                            title={`Create ${t.label}`}
                            className={`h-7 w-7 rounded-md border text-sm font-bold flex items-center justify-center transition ${
                              darkMode
                                ? "border-zinc-700 bg-zinc-950 text-white hover:bg-zinc-800"
                                : "border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-200"
                            }`}
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div className="flex items-end justify-between">
                        <span className="text-xl font-bold tracking-tight leading-snug truncate pr-3">
                          {t.label}
                        </span>
                        <span className="text-sm font-semibold transition-transform group-hover:translate-x-1">
                          &rarr;
                        </span>
                      </div>
                    </div>

                    {/* Bottom Description Block */}
                    <div className="flex-1 px-5 py-4 flex flex-col justify-start">
                      <p
                        className={`text-xs leading-relaxed line-clamp-2 ${
                          darkMode ? "text-zinc-300" : "text-zinc-600"
                        }`}
                      >
                        {descriptions[t.key] || `View and manage ${t.label.toLowerCase()} records.`}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
              <button
                type="button"
                onClick={() => setSetupHubView(true)}
                className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                  darkMode
                    ? "border-zinc-700 bg-zinc-900 text-white hover:border-white"
                    : "border-zinc-300 bg-white text-zinc-900 hover:border-black"
                }`}
              >
                &larr; All Setup Modules
              </button>
              {tabs
                .filter((t) => t.key === activeTab)
                .map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={(e) => openCreateDrawerFor(t.key, e)}
                    className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 transition"
                  >
                    + Add {t.label}
                  </button>
                ))}
            </div>
 {error && (
 <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
 {error}
 </div>
 )}
 {banner && (
 <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
 {banner}
 </div>
 )}

 {activeTab === "students" && (
 <div className={`rounded-xl border overflow-x-auto ${surfaceClass}`}>
 <table className="w-full text-left text-[13px] font-sans tabular-nums">
 <thead className={`border-b text-[11px] font-medium tracking-[0.06em] uppercase ${mutedTextClass}`}>
 <tr>
 <th className="px-4 py-3.5">Code</th>
 <th className="px-4 py-3.5">Name</th>
 <th className="px-4 py-3.5">Email</th>
 <th className="px-4 py-3.5">Year</th>
 <th className="px-4 py-3.5">Cohort</th>
 <th className="px-4 py-3.5 text-right text-xs font-medium">Action</th>
 </tr>
 </thead>
 <tbody>
 {students.length === 0 ? (
 <tr>
 <td colSpan={6} className={`px-4 py-6 text-center font-mono ${mutedTextClass}`}>
 No student records found.
 </td>
 </tr>
 ) : (
 students.map((s) => (
 <tr key={s.id} className="border-b last:border-b-0 border-zinc-200/60 dark:border-zinc-800/80 hover:bg-zinc-50/80 dark:hover:bg-zinc-900/50 transition-colors">
 <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">{s.uniqueCode}</td>
                <td className="px-4 py-3.5 font-medium">
                  <div>{s.name}</div>
                  {(s.dateOfBirth || s.enrollmentDate || s.guardianContact || s.examCandidateNumber) && (
                    <div className={`mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] font-mono ${mutedTextClass}`}>
                      {s.dateOfBirth && <span>DOB: {s.dateOfBirth}</span>}
                      {s.enrollmentDate && <span>Enrolled: {s.enrollmentDate}</span>}
                      {s.guardianContact && <span>Guardian: {s.guardianContact}</span>}
                      {s.examCandidateNumber && <span>UCI: {s.examCandidateNumber}</span>}
                    </div>
                  )}
                </td>
 <td className="px-4 py-3.5">{s.email || "-"}</td>
 <td className="px-4 py-3.5">{s.academicYear || "-"}</td>
                <td className="px-4 py-3.5">{s.className && classes.some((c) => c.title === s.className || c.classCode === s.className) ? s.className : "-"}</td>
 <td className="px-4 py-3.5 text-right text-xs font-medium">
 <div className="inline-flex items-center gap-3">
 <button
 type="button"
 onClick={() => void handleViewOrGenerateQr(s, false)}
 className="inline-flex items-center gap-1 rounded border border-zinc-300 dark:border-zinc-700 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
 >
 QR
 </button>
 <button
 type="button"
 onClick={() => startEditStudent(s)}
 className="inline-flex items-center rounded border border-zinc-300 dark:border-zinc-700 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
 >
 Edit
 </button>
 <button
 type="button"
 onClick={() => void handleDeleteStudent(s.id, s.name)}
 className="inline-flex items-center rounded border border-red-200 dark:border-red-900/60 px-2.5 py-1 text-[11px] font-mono font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
 >
 Delete
 </button>
 </div>
 </td>
 </tr>
 ))
 )}
 </tbody>
 </table>
 </div>
 )}

 {activeTab === "classes" && (
 <div className={`rounded-xl border overflow-x-auto ${surfaceClass}`}>
 <table className="w-full text-left text-[13px] font-sans tabular-nums">
 <thead className={`border-b text-[11px] font-medium tracking-[0.06em] uppercase ${mutedTextClass}`}>
 <tr>
 <th className="px-4 py-3.5">Code</th>
 <th className="px-4 py-3.5">Title</th>
 <th className="px-4 py-3.5">Level</th>
 <th className="px-4 py-3.5">Room</th>
 <th className="px-4 py-3.5">Status</th>
 <th className="px-4 py-3.5 text-right text-xs font-medium">Action</th>
 </tr>
 </thead>
 <tbody>
 {classes.length === 0 ? (
 <tr>
 <td colSpan={6} className={`px-4 py-6 text-center font-mono ${mutedTextClass}`}>
 No cohort/class records found.
 </td>
 </tr>
 ) : (
 classes.map((c) => (
 <tr key={c.id} className="border-b last:border-b-0 border-zinc-200/60 dark:border-zinc-800/80 hover:bg-zinc-50/80 dark:hover:bg-zinc-900/50 transition-colors">
 <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">{c.classCode || "-"}</td>
 <td className="px-4 py-3.5 font-medium">{c.title}</td>
 <td className="px-4 py-3.5">{c.level?.title || "-"}</td>
 <td className="px-4 py-3.5">{c.room || "-"}</td>
 <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">{c.status || "ACTIVE"}</td>
 <td className="px-4 py-3.5 text-right text-xs font-medium">
 <div className="inline-flex items-center gap-3">
 <button
 type="button"
 onClick={() => startEditCohort(c)}
 className="inline-flex items-center rounded border border-zinc-300 dark:border-zinc-700 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
 >
 Edit
 </button>
 <button
 type="button"
 onClick={() => void handleDeleteCohort(c.id, c.title)}
 className="inline-flex items-center rounded border border-red-200 dark:border-red-900/60 px-2.5 py-1 text-[11px] font-mono font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
 >
 Delete
 </button>
 </div>
 </td>
 </tr>
 ))
 )}
 </tbody>
 </table>
 </div>
 )}

 {activeTab === "parents" && (
 <div className={`rounded-xl border overflow-x-auto ${surfaceClass}`}>
 <table className="w-full text-left text-[13px] font-sans tabular-nums">
 <thead className={`border-b text-[11px] font-medium tracking-[0.06em] uppercase ${mutedTextClass}`}>
 <tr>
 <th className="px-4 py-3.5">Code</th>
 <th className="px-4 py-3.5">Name</th>
 <th className="px-4 py-3.5">Phone</th>
 <th className="px-4 py-3.5">Email</th>
 <th className="px-4 py-3.5">Linked Students</th>
 <th className="px-4 py-3.5 text-right text-xs font-medium">Action</th>
 </tr>
 </thead>
 <tbody>
 {parents.length === 0 ? (
 <tr>
 <td colSpan={6} className={`px-4 py-6 text-center font-mono ${mutedTextClass}`}>
 No parent records found.
 </td>
 </tr>
 ) : (
 parents.map((p) => (
 <tr key={p.id} className="border-b last:border-b-0 border-zinc-200/60 dark:border-zinc-800/80 hover:bg-zinc-50/80 dark:hover:bg-zinc-900/50 transition-colors">
 <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">{p.parentCode || "-"}</td>
 <td className="px-4 py-3.5 font-medium">{p.name}</td>
 <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">{p.phone || "-"}</td>
 <td className="px-4 py-3.5">{p.email || "-"}</td>
 <td className="px-4 py-3.5">
 {p.students && p.students.length > 0
 ? p.students.map((st) => st.name).join(", ")
 : "-"}
 </td>
 <td className="px-4 py-3.5 text-right text-xs font-medium">
 <div className="inline-flex items-center gap-3">
 <button
 type="button"
 onClick={() => startEditParent(p)}
 className="inline-flex items-center rounded border border-zinc-300 dark:border-zinc-700 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
 >
 Edit
 </button>
 <button
 type="button"
 onClick={() => void handleDeleteParent(p.id)}
 className="inline-flex items-center rounded border border-red-200 dark:border-red-900/60 px-2.5 py-1 text-[11px] font-mono font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
 >
 Delete
 </button>
 </div>
 </td>
 </tr>
 ))
 )}
 </tbody>
 </table>
 </div>
 )}

 {activeTab === "teachers" && (
 <div className={`rounded-xl border overflow-x-auto ${surfaceClass}`}>
 <table className="w-full text-left text-[13px] font-sans tabular-nums">
 <thead className={`border-b text-[11px] font-medium tracking-[0.06em] uppercase ${mutedTextClass}`}>
 <tr>
 <th className="px-4 py-3.5">Code</th>
 <th className="px-4 py-3.5">Name</th>
 <th className="px-4 py-3.5">Specialty</th>
 <th className="px-4 py-3.5">Phone</th>
 <th className="px-4 py-3.5">Email</th>
 <th className="px-4 py-3.5 text-right text-xs font-medium">Action</th>
 </tr>
 </thead>
 <tbody>
 {teachers.length === 0 ? (
 <tr>
 <td colSpan={6} className={`px-4 py-6 text-center font-mono ${mutedTextClass}`}>
 No teacher records found.
 </td>
 </tr>
 ) : (
 teachers.map((t) => (
 <tr key={t.id} className="border-b last:border-b-0 border-zinc-200/60 dark:border-zinc-800/80 hover:bg-zinc-50/80 dark:hover:bg-zinc-900/50 transition-colors">
 <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">{t.teacherCode || "-"}</td>
 <td className="px-4 py-3.5 font-medium">{t.fullName}</td>
 <td className="px-4 py-3.5">{t.specialty || "-"}</td>
 <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">{t.phone || "-"}</td>
 <td className="px-4 py-3.5">{t.email || "-"}</td>
 <td className="px-4 py-3.5 text-right text-xs font-medium">
 <div className="inline-flex items-center gap-3">
 <button
 type="button"
 onClick={() => startEditTeacher(t)}
 className="inline-flex items-center rounded border border-zinc-300 dark:border-zinc-700 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
 >
 Edit
 </button>
 <button
 type="button"
 onClick={() => void handleDeleteTeacher(t.id, t.fullName)}
 className="inline-flex items-center rounded border border-red-200 dark:border-red-900/60 px-2.5 py-1 text-[11px] font-mono font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
 >
 Delete
 </button>
 </div>
 </td>
 </tr>
 ))
 )}
 </tbody>
 </table>
 </div>
 )}

 {activeTab === "subjects" && (
 <div className={`rounded-xl border overflow-x-auto ${surfaceClass}`}>
 <table className="w-full text-left text-[13px] font-sans tabular-nums">
 <thead className={`border-b text-[11px] font-medium tracking-[0.06em] uppercase ${mutedTextClass}`}>
 <tr>
 <th className="px-4 py-3.5">Code</th>
 <th className="px-4 py-3.5">Title</th>
 <th className="px-4 py-3.5">Description</th>
 <th className="px-4 py-3.5">Status</th>
 <th className="px-4 py-3.5 text-right text-xs font-medium">Action</th>
 </tr>
 </thead>
 <tbody>
 {subjects.length === 0 ? (
 <tr>
 <td colSpan={5} className={`px-4 py-6 text-center font-mono ${mutedTextClass}`}>
 No subject records found.
 </td>
 </tr>
 ) : (
 subjects.map((sub) => (
 <tr key={sub.id} className="border-b last:border-b-0 border-zinc-200/60 dark:border-zinc-800/80 hover:bg-zinc-50/80 dark:hover:bg-zinc-900/50 transition-colors">
 <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">{sub.courseCode || "-"}</td>
 <td className="px-4 py-3.5 font-medium">{sub.title}</td>
 <td className="px-4 py-3.5">{sub.description || "-"}</td>
 <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">{sub.status || "ACTIVE"}</td>
 <td className="px-4 py-3.5 text-right text-xs font-medium">
 <div className="inline-flex items-center gap-3">
 <button
 type="button"
 onClick={() => startEditSubject(sub)}
 className="inline-flex items-center rounded border border-zinc-300 dark:border-zinc-700 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
 >
 Edit
 </button>
 <button
 type="button"
 onClick={() => void handleDeleteSubject(sub.id, sub.title)}
 className="inline-flex items-center rounded border border-red-200 dark:border-red-900/60 px-2.5 py-1 text-[11px] font-mono font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
 >
 Delete
 </button>
 </div>
 </td>
 </tr>
 ))
 )}
 </tbody>
 </table>
          </div>
            )}
        </div>
      )}
      {drawerOpen && (
 <div className="fixed inset-0 z-40 flex justify-end">
 <div
 className="fixed inset-0 bg-black/40"
 onClick={() => setDrawerOpen(false)}
 />
 <aside
 className={`relative z-10 h-full w-full max-w-md overflow-y-auto border-l p-6 shadow-2xl space-y-4 ${
 darkMode
 ? "bg-zinc-950 text-zinc-100 border-zinc-800"
 : "bg-white text-zinc-900 border-zinc-200"
 }`}
 >
 <div className="flex items-center justify-between border-b border-zinc-200/60 pb-3">
 <div>
 <h2 className="text-base font-bold">
 {editingId !== null ? "Edit Record" : "Create New Record"}
 </h2>
 <p className={`text-xs font-mono uppercase ${mutedTextClass}`}>
 {activeTab}
 </p>
 </div>
 <button
 type="button"
 onClick={() => setDrawerOpen(false)}
 aria-label="Close drawer"
 className="rounded-md border border-zinc-300 px-2.5 py-1 text-xs font-mono hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
 >
 
 </button>
 </div>

 {activeTab === "students" && (
 <form onSubmit={editingId !== null ? handleUpdateStudent : handleCreateStudent} className="space-y-4">
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Student Name *
 </label>
 <input
 required
 value={studentForm.name}
 onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
 placeholder="Full name"
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Student Code (Optional)
 </label>
 <input
 value={studentForm.uniqueCode}
 onChange={(e) =>
 setStudentForm({ ...studentForm, uniqueCode: e.target.value })
 }
 placeholder="e.g. STU-2026-001"
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Email (For Future Account)
 </label>
 <input
 type="email"
 value={studentForm.email}
 onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
 placeholder="student@school.edu"
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Phone
 </label>
 <input
 value={studentForm.phone}
 onChange={(e) => setStudentForm({ ...studentForm, phone: e.target.value })}
 placeholder="Optional phone number"
 className={inputClass}
 />
 </div>
          <div>
            <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
              Date of Birth
            </label>
            <input
              value={studentForm.dateOfBirth ?? ""}
              onChange={(e) => setStudentForm({ ...studentForm, dateOfBirth: e.target.value })}
              placeholder="mm/dd/yyyy"
              className={inputClass}
            />
          </div>
          <div>
            <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
              Enrollment Date
            </label>
            <input
              value={studentForm.enrollmentDate ?? ""}
              onChange={(e) => setStudentForm({ ...studentForm, enrollmentDate: e.target.value })}
              placeholder="11/26/2026"
              className={inputClass}
            />
          </div>
          <div>
            <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
              Guardian Contact
            </label>
            <input
              value={studentForm.guardianContact ?? ""}
              onChange={(e) => setStudentForm({ ...studentForm, guardianContact: e.target.value })}
              placeholder="Phone number or email"
              className={inputClass}
            />
          </div>
          <div>
            <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
              Exam Candidate Number (UCI)
            </label>
            <input
              value={studentForm.examCandidateNumber ?? ""}
              onChange={(e) =>
                setStudentForm({ ...studentForm, examCandidateNumber: e.target.value })
              }
              placeholder="e.g. 1042-990"
              className={inputClass}
            />
          </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Academic Year
 </label>
 <input
 value={studentForm.academicYear}
 onChange={(e) =>
 setStudentForm({ ...studentForm, academicYear: e.target.value })
 }
 placeholder="2026"
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Cohort
 </label>
 <select
 value={studentForm.className}
 onChange={(e) =>
 setStudentForm({ ...studentForm, className: e.target.value })
 }
 className={inputClass}
 >
 <option value="">-- Select created cohort --</option>
 {classes.map((c) => (
 <option key={c.id} value={c.title}>
 {c.title}
 {c.level?.title ? ` (${c.level.title})` : ""}
 </option>
 ))}
 {studentForm.className &&
 !classes.some((c) => c.title === studentForm.className) && (
 <option value={studentForm.className}>
 {studentForm.className} (Custom)
 </option>
 )}
 </select>
 </div>
 <div className="flex justify-end gap-2 pt-3 border-t border-zinc-200">
 <button
 type="button"
 onClick={() => setDrawerOpen(false)}
 className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm text-zinc-900 hover:bg-zinc-100"
 >
 Cancel
 </button>
 <button type="submit" disabled={saving} className={primaryBtnClass}>
 {saving ? "Saving..." : editingId !== null ? "Save Student" : "+ Create Student"}
 </button>
 </div>
 </form>
 )}

 {activeTab === "classes" && (
          <form onSubmit={editingId !== null ? handleUpdateCohort : handleCreateCohort} className="space-y-5">
            <div className="space-y-1.5 border-b border-zinc-200 dark:border-zinc-800 pb-4">
              <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="border-l-2 border-zinc-400 pl-2 font-medium">
                  {editingId !== null ? "EDIT COHORT" : "NEW COHORT"}
                </span>
                <span>&bull;</span>
                <span>DRAFT</span>
              </div>
              <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                {editingId !== null ? "Update Academic Cohort" : "Create Academic Cohort"}
              </h3>
              <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                Configure education level, cohort stream, and initial subject offerings.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                EDUCATION LEVEL <span className="text-zinc-400">*</span>
              </label>
              <select
                value={cohortForm.selectedLevelKey || ""}
                onChange={(e) => setCohortForm({ ...cohortForm, selectedLevelKey: e.target.value })}
                className={inputClass}
              >
                <option value="IGCSE">IGCSE</option>
                <option value="Year 1">Year 1</option>
                <option value="Year 2">Year 2</option>
                <option value="Year 3">Year 3</option>
                <option value="Year 4">Year 4</option>
                <option value="Year 5">Year 5</option>
                <option value="Year 6">Year 6</option>
                <option value="Year 7">Year 7</option>
                <option value="Year 8">Year 8</option>
                <option value="Year 9">Year 9</option>
                {levels
                  .filter(
                    (lvl) =>
                      !["IAL (A Level)", "IGCSE", "Year 1", "Year 2", "Year 3", "Year 4", "Year 5", "Year 6", "Year 7", "Year 8", "Year 9"].includes(
                        String(lvl.title || "")
                      )
                  )
                  .map((lvl) => (
                    <option key={String(lvl.id || lvl.title)} value={String(lvl.id || lvl.title)}>
                      {lvl.title}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                COHORT (SINGLE LETTER ONLY) <span className="text-zinc-400">*</span>
              </label>
              <input
                maxLength={1}
                value={cohortForm.cohortLetter ?? ""}
                onChange={(e) =>
                  setCohortForm({
                    ...cohortForm,
                    cohortLetter: e.target.value.replace(/[^a-zA-Z]/g, "").toUpperCase(),
                  })
                }
                placeholder="e.g. K, A, B"
                className={inputClass}
              />
              <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                Cohort letter only (e.g. K, A, B).
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                SUB-COHORT CATEGORY (OPTIONAL NUMBER)
              </label>
              <input
                inputMode="numeric"
                value={cohortForm.subCohortNumber ?? ""}
                onChange={(e) =>
                  setCohortForm({
                    ...cohortForm,
                    subCohortNumber: e.target.value.replace(/[^\d]/g, ""),
                  })
                }
                placeholder="e.g. 1, 2"
                className={inputClass}
              />
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                Optional Sub-Cohort Category number (e.g. 1, 2 &mdash; combines into Cohort Identifier like A1, B1, or K2).
              </p>
            </div>

            <div className="flex items-center justify-between border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 px-3.5 py-2.5 text-xs">
              <span className="font-medium text-zinc-500 dark:text-zinc-400">
                RESULTING IDENTIFIER:
              </span>
              <span className="border-l border-zinc-300 dark:border-zinc-700 pl-3 font-medium text-zinc-700 dark:text-zinc-200">
                {resultingIdentifier || "?"}
              </span>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setEditingId(null);
                }}
                className="border border-zinc-300 dark:border-zinc-700 bg-transparent px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                CANCEL
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-zinc-800 dark:bg-zinc-200 px-4 py-2 text-xs font-medium text-white dark:text-zinc-950 hover:bg-zinc-700 dark:hover:bg-zinc-300 disabled:opacity-50"
              >
                {saving
                  ? "SAVING..."
                  : editingId !== null
                    ? "UPDATE COHORT"
                    : "CREATE COHORT"}
              </button>
            </div>
          </form>
 )}

 {activeTab === "parents" && (
 <form onSubmit={editingId !== null ? handleUpdateParent : handleCreateParent} className="space-y-4">
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Parent Name *
 </label>
 <input
 required
 value={parentForm.name}
 onChange={(e) => setParentForm({ ...parentForm, name: e.target.value })}
 placeholder="e.g. U Kyaw Zin"
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Parent ID (Optional)
 </label>
 <input
 value={parentForm.parentCode}
 onChange={(e) =>
 setParentForm({ ...parentForm, parentCode: e.target.value })
 }
 placeholder="Auto-generated if empty"
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Phone (Viber / Contact)
 </label>
 <input
 value={parentForm.phone}
 onChange={(e) => setParentForm({ ...parentForm, phone: e.target.value })}
 placeholder="09..."
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Email (Future Login)
 </label>
 <input
 type="email"
 value={parentForm.email}
 onChange={(e) => setParentForm({ ...parentForm, email: e.target.value })}
 placeholder="parent@hinthar.edu.mm"
 className={inputClass}
 />
 </div>
 <div className="space-y-2 pt-2 border-t border-zinc-200/40">
 <label className={`block text-xs font-mono uppercase ${mutedTextClass}`}>
 Link Son / Daughter ({parentForm.studentIds.length} Selected)
 </label>
 <div className="flex items-center gap-2">
 <select
 value={selectedStudentId}
 onChange={(e) => setSelectedStudentId(e.target.value)}
 className={inputClass}
 >
 <option value="">-- Choose a student --</option>
 {students.map((st) => (
 <option key={st.id} value={String(st.id)}>
 {st.name} ({st.uniqueCode})
 {st.parent ? ` [Linked: ${st.parent.parentCode}]` : ""}
 </option>
 ))}
 </select>
 <button
 type="button"
 onClick={addStudentToParent}
 disabled={!selectedStudentId}
 className="rounded-md border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-100 disabled:opacity-40"
 >
 + Add
 </button>
 </div>

 {selectedParentStudents.length > 0 && (
 <div className="flex flex-wrap gap-1.5 pt-1">
 {selectedParentStudents.map((st) => (
 <span
 key={st.id}
 className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-2.5 py-1 text-xs text-white"
 >
 <span>
 {st.name} ({st.uniqueCode})
 </span>
 <button
 type="button"
 onClick={() => removeStudentFromParent(st.id)}
 aria-label={`Remove ${st.name}`}
 className="text-zinc-300 hover:text-white"
 >
 &times;
 </button>
 </span>
 ))}
 </div>
 )}
 </div>
 <div className="flex justify-end gap-2 pt-3 border-t border-zinc-200">
 <button
 type="button"
 onClick={() => setDrawerOpen(false)}
 className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm text-zinc-900 hover:bg-zinc-100"
 >
 Cancel
 </button>
 <button type="submit" disabled={saving} className={primaryBtnClass}>
 {saving ? "Saving..." : editingId !== null ? "Save Parent" : "+ Create Parent"}
 </button>
 </div>
 </form>
 )}

 {activeTab === "teachers" && (
 <form onSubmit={editingId !== null ? handleUpdateTeacher : handleCreateTeacher} className="space-y-4">
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Full Name *
 </label>
 <input
 required
 value={teacherForm.fullName}
 onChange={(e) =>
 setTeacherForm({ ...teacherForm, fullName: e.target.value })
 }
 placeholder="Teacher full name"
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Teacher Code (Optional)
 </label>
 <input
 value={teacherForm.teacherCode}
 onChange={(e) =>
 setTeacherForm({ ...teacherForm, teacherCode: e.target.value })
 }
 placeholder="e.g. TCH-001"
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Email (For Future Account)
 </label>
 <input
 type="email"
 value={teacherForm.email}
 onChange={(e) =>
 setTeacherForm({ ...teacherForm, email: e.target.value })
 }
 placeholder="teacher@school.edu"
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Phone
 </label>
 <input
 value={teacherForm.phone}
 onChange={(e) =>
 setTeacherForm({ ...teacherForm, phone: e.target.value })
 }
 placeholder="Optional phone number"
 className={inputClass}
 />
 </div>
          <div>
            <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
              Date of Birth
            </label>
            <input
              value={studentForm.dateOfBirth ?? ""}
              onChange={(e) => setStudentForm({ ...studentForm, dateOfBirth: e.target.value })}
              placeholder="mm/dd/yyyy"
              className={inputClass}
            />
          </div>
          <div>
            <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
              Enrollment Date
            </label>
            <input
              value={studentForm.enrollmentDate ?? ""}
              onChange={(e) => setStudentForm({ ...studentForm, enrollmentDate: e.target.value })}
              placeholder="11/26/2026"
              className={inputClass}
            />
          </div>
          <div>
            <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
              Guardian Contact
            </label>
            <input
              value={studentForm.guardianContact ?? ""}
              onChange={(e) => setStudentForm({ ...studentForm, guardianContact: e.target.value })}
              placeholder="Phone number or email"
              className={inputClass}
            />
          </div>
          <div>
            <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
              Exam Candidate Number (UCI)
            </label>
            <input
              value={studentForm.examCandidateNumber ?? ""}
              onChange={(e) =>
                setStudentForm({ ...studentForm, examCandidateNumber: e.target.value })
              }
              placeholder="e.g. 1042-990"
              className={inputClass}
            />
          </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Specialty / Subject Focus
 </label>
 <input
 value={teacherForm.specialty}
 onChange={(e) =>
 setTeacherForm({ ...teacherForm, specialty: e.target.value })
 }
 placeholder="e.g. Mathematics, Physics"
 className={inputClass}
 />
 </div>
 <div className="flex justify-end gap-2 pt-3 border-t border-zinc-200">
 <button
 type="button"
 onClick={() => setDrawerOpen(false)}
 className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm text-zinc-900 hover:bg-zinc-100"
 >
 Cancel
 </button>
 <button type="submit" disabled={saving} className={primaryBtnClass}>
 {saving ? "Saving..." : editingId !== null ? "Save Teacher" : "+ Create Teacher"}
 </button>
 </div>
 </form>
 )}

 {activeTab === "subjects" && (
 <form onSubmit={editingId !== null ? handleUpdateSubject : handleCreateSubject} className="space-y-4">
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Subject Name *
 </label>
 <input
 required
 value={subjectForm.title}
 onChange={(e) =>
 setSubjectForm({ ...subjectForm, title: e.target.value })
 }
 placeholder="e.g. Biology, Algebra"
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Subject Code (Optional)
 </label>
 <input
 value={subjectForm.courseCode}
 onChange={(e) =>
 setSubjectForm({ ...subjectForm, courseCode: e.target.value })
 }
 placeholder="e.g. SUB-BIO"
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Notes / Description
 </label>
 <input
 value={subjectForm.description}
 onChange={(e) =>
 setSubjectForm({ ...subjectForm, description: e.target.value })
 }
 placeholder="Optional syllabus notes"
 className={inputClass}
 />
 </div>
 <div className="flex justify-end gap-2 pt-3 border-t border-zinc-200">
 <button
 type="button"
 onClick={() => setDrawerOpen(false)}
 className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm text-zinc-900 hover:bg-zinc-100"
 >
 Cancel
 </button>
 <button type="submit" disabled={saving} className={primaryBtnClass}>
 {saving ? "Saving..." : editingId !== null ? "Save Subject" : "+ Create Subject"}
 </button>
 </div>
 </form>
 )}
 </aside>
 </div>
 )}
 {qrModal && (
 <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
 <div
 className={`w-full max-w-sm rounded-xl border p-6 shadow-2xl space-y-4 ${
 darkMode
 ? "bg-zinc-950 text-zinc-100 border-zinc-800"
 : "bg-white text-zinc-900 border-zinc-200"
 }`}
 >
 <div className="flex items-center justify-between border-b border-zinc-200/60 pb-3">
 <div>
 <p className="text-[11px] font-mono uppercase text-zinc-500">Student QR</p>
 <h3 className="text-base font-bold">{qrModal.student.name}</h3>
 <p className={`text-xs font-mono ${mutedTextClass}`}>
 {qrModal.student.uniqueCode}
 {qrModal.student.className ? ` - ${qrModal.student.className}` : ""}
 </p>
 </div>
 <button
 type="button"
 onClick={() => setQrModal(null)}
 aria-label="Close QR preview"
 className="rounded-md px-2.5 py-1 text-sm border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100"
 >
 &times;
 </button>
 </div>

 {qrModal.loading ? (
 <div className="py-10 text-center text-xs font-mono">
 Loading / generating QR...
 </div>
 ) : (
 <div className="flex flex-col items-center space-y-3 py-2">
 {qrModal.qrImageUrl && (
 <img
 src={qrModal.qrImageUrl}
 alt={`QR code for ${qrModal.student.name}`}
 className="h-52 w-52 rounded-lg border border-zinc-200 bg-white p-2 object-contain"
 />
 )}
 <div className="text-xs font-mono break-all text-center px-2 py-1 rounded bg-zinc-100 text-zinc-800 border border-zinc-200">
 {qrModal.qrValue}
 </div>
 </div>
 )}

 <div className="flex items-center justify-between gap-2 pt-3 border-t border-zinc-200/60">
 <button
 type="button"
 disabled={qrModal.loading}
 onClick={() => void handleViewOrGenerateQr(qrModal.student, true)}
 className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-100 disabled:opacity-50"
 >
 Regenerate QR
 </button>
 <button
 type="button"
 onClick={() => setQrModal(null)}
 className={primaryBtnClass}
 >
 Done
 </button>
 </div>
 </div>
 </div>
 )}

 </div>
 </AdminShell>
  );
}



