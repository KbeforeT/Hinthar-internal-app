"use client";

import React, { useEffect, useState, useMemo } from "react";
import QRCode from "qrcode";
import { AdminShell } from "@/components/AdminShell";
import { CoverCard, type CoverPresetId } from "@/components/CoverCard";
import { useBrowserSyncStore } from "@/components/BrowserSyncStoreProvider";

type TabKey = "students" | "levels" | "classes" | "majors" | "parents" | "subjects" | "campuses" | "guides";

type CampusItem = {
  id: string;
  campusCode: string;
  name: string;
  address?: string | null;
  phone?: string | null;
  status?: string;
  notes?: string | null;
  _count?: {
    classes: number;
    schedules: number;
    students: number;
    checkIns: number;
    guides: number;
  };
};

type GuideItem = {
  id: string;
  guideCode: string;
  fullName: string;
  phone?: string | null;
  email?: string | null;
  specialty?: string | null;
  hourlyRate?: number | null;
  campusId?: string | null;
  campus?: { id: string; name: string } | null;
  status?: string;
  _count?: { attendances: number };
};

type SubjectItem = {
  id: string;
  courseCode: string;
  title: string;
  description?: string | null;
  status?: string;
  levelId?: string | null;
  level?: { id: string; title: string } | null;
};

type MajorItem = {
  id: string;
  majorCode: string;
  title: string;
  description?: string | null;
  levelId?: string | null;
  level?: { id: string; title: string } | null;
  courses?: SubjectItem[];
  _count?: {
    courses: number;
    students: number;
  };
};

type LevelOption = {
  id: string;
  title: string;
  code?: string | null;
  levelCode?: string | null;
  sortOrder?: number;
  stage?: string | null;
  _count?: {
    classes: number;
    students: number;
  };
};

type ClassItem = {
  id: string;
  classCode: string;
  title: string;
  room?: string | null;
  levelId?: string | null;
  level?: { id: string; title: string } | null;
  academicYearId?: string | null;
  academicYear?: { id: string; label: string } | null;
  campusId?: string | null;
  campus?: { id: string; name: string } | null;
  status?: string;
};

type StudentItem = {
  id: number;
  uniqueCode: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  academicYear?: string | null;
  majorId?: string | null;
  major?: {
    id: string;
    majorCode?: string;
    title: string;
    courses?: SubjectItem[];
  } | null;
  courseId?: string | null;
  courses?: SubjectItem[];
  className?: string | null;
  levelId?: string | null;
  level?: { id: string; title: string } | null;
  campusId?: string | null;
  campus?: { id: string; name: string } | null;
  isFrozen?: boolean;
  accountStatus?: string;
  parentId?: string | null;
  dateOfBirth?: string | null;
  enrollmentDate?: string | null;
  guardianContact?: string | null;
  examCandidateNumber?: string | null;
  parent?: {
 id: string;
 parentCode: string;
 name: string;
 phone?: string | null;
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

const FALLBACK_LEVELS: LevelOption[] = [
  { id: "", title: "IAL", code: "IAL" },
  { id: "", title: "IGCSE O Level", code: "IGCSE" },
  { id: "", title: "Year 7", code: "Y7" },
  { id: "", title: "Year 8", code: "Y8" },
  { id: "", title: "Year 9", code: "Y9" },
];

function levelPrefix(lvl: LevelOption): string {
  const raw = (lvl.code || lvl.title || "COH").trim().toUpperCase();
  const match = raw.match(/^[A-Z0-9]+/);
  return match ? match[0] : "COH";
}

function resolveStudentLevelTitle(rawClassName: string | null | undefined, classes: ClassItem[]): string {
  const val = (rawClassName || "").trim();
  if (!val) return "";
  const matched = classes.find((c) => c.title === val || c.classCode === val);
  return (matched?.level?.title || "").trim();
}

function matchesLevelFilter(levelTitle: string, className: string | null | undefined, tab: string): boolean {
  if (tab === "All") return true;
  const target = tab.trim().toLowerCase();
  if (levelTitle.trim().toLowerCase() === target) return true;
  const combined = `${levelTitle} ${className || ""}`.toLowerCase();
  if (target === "igcse" || target === "igcse o level") {
    return !combined.includes("a level") && !combined.includes("ial") && (combined.includes("igcse") || combined.includes("o level"));
  }
  if (target === "ial" || target === "a level") return combined.includes("a level") || combined.includes("ial");
  return combined.includes(target);
}

export default function AcademicSetupPage() {
  const { enqueueRequest } = useBrowserSyncStore();
  const [activeTab, setActiveTab] = useState<TabKey>("students");
  const [listStep, setListStep] = useState<"levels" | "table">("levels");
  const [selectedYearFilter, setSelectedYearFilter] = useState<string>("ALL");
  const [selectedLevelFilter, setSelectedLevelFilter] = useState<string>("All");
  const [studentSearch, setStudentSearch] = useState("");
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
  const [majors, setMajors] = useState<MajorItem[]>([]);
  const [levels, setLevels] = useState<LevelOption[]>(FALLBACK_LEVELS);
  const [academicYears, setAcademicYears] = useState<{ id: string; label: string }[]>([]);
  const [parents, setParents] = useState<ParentItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [campuses, setCampuses] = useState<CampusItem[]>([]);
  const [guides, setGuides] = useState<GuideItem[]>([]);
  const [showFrozenStudents, setShowFrozenStudents] = useState(false);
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
 academicYear: "",
 levelId: "",
 majorId: "",
 campusId: "",
 parentId: "",
 courseIds: [] as string[],
 className: "",
    dateOfBirth: "",
    enrollmentDate: "11/26/2026",
    guardianContact: "",
    examCandidateNumber: "",
  });

  const [campusForm, setCampusForm] = useState({
    campusCode: "",
    name: "",
    address: "",
    phone: "",
    notes: "",
  });

  const [guideForm, setGuideForm] = useState({
    guideCode: "",
    fullName: "",
    phone: "",
    email: "",
    specialty: "",
    hourlyRate: "",
    campusId: "",
  });

  const [majorForm, setMajorForm] = useState({
    majorCode: "",
    title: "",
    description: "",
    levelId: "",
    courseIds: [] as string[],
  });
  const [showAllStudentOptions, setShowAllStudentOptions] = useState(false);

  const [levelForm, setLevelForm] = useState({
    levelCode: "",
    title: "",
    sortOrder: "99",
    stage: "",
  });

  const [cohortForm, setCohortForm] = useState({
 selectedLevelKey: FALLBACK_LEVELS[0].title,
 cohortLetter: "",
 subCohortNumber: "",
 campusId: "",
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

  const [subjectForm, setSubjectForm] = useState({
 courseCode: "",
 title: "",
 description: "",
 levelId: "",
  });

  const [promoteOpen, setPromoteOpen] = useState(false);
  const [promoteIds, setPromoteIds] = useState<number[]>([]);
  const [promoteForm, setPromoteForm] = useState({
    targetAcademicYearId: "",
    targetClassId: "",
    targetCampusId: "",
    notes: "",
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

  async function handlePromoteStudents(e: React.FormEvent) {
    e.preventDefault();
    if (promoteIds.length === 0) {
      setError("Select at least one student to promote.");
      return;
    }
    if (!promoteForm.targetAcademicYearId) {
      setError("Select target academic year.");
      return;
    }
    setSaving(true);
    setError("");
    setBanner("");
    try {
      const res = await fetch("/api/students/promote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentIds: promoteIds,
          targetAcademicYearId: promoteForm.targetAcademicYearId,
          targetClassId: promoteForm.targetClassId || undefined,
          targetCampusId: promoteForm.targetCampusId || undefined,
          notes: promoteForm.notes.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(
          Array.isArray(data?.message)
            ? data.message.join(", ")
            : data?.message || "Could not promote students.",
        );
      } else {
        setPromoteOpen(false);
        setBanner(
          `Promoted ${data?.promotedCount ?? promoteIds.length} student(s) to ${data?.targetAcademicYear || "target year"}.`,
        );
        await loadAll();
      }
    } catch {
      setError("Network error while promoting students.");
    } finally {
      setSaving(false);
    }
  }

  async function loadAll() {
 // `/api/students` already returns the classes, majors, courses, levels, and
 // parents needed by this page in `meta`, so one request is enough.
 const [studentsRes, yearsRes] = await Promise.all([
 fetch("/api/students", { cache: "no-store" }),
 fetch("/api/academics/years", { cache: "no-store" }),
 ]);
 const studentsData = await studentsRes.json().catch(() => ({}));
 const yearsData = yearsRes.ok ? await yearsRes.json().catch(() => []) : [];
 if (Array.isArray(yearsData)) {
 setAcademicYears(yearsData.map((y: { id: string; label: string }) => ({ id: y.id, label: y.label })));
 }

 const studentList: StudentItem[] = Array.isArray(studentsData)
 ? studentsData
 : Array.isArray(studentsData?.students)
 ? studentsData.students
 : Array.isArray(studentsData?.results)
 ? studentsData.results
 : [];

 setStudents(studentList);

 const meta = !Array.isArray(studentsData) && studentsData && typeof studentsData === "object"
 ? (studentsData as {
 meta?: {
 levels?: LevelOption[];
 courses?: SubjectItem[];
 classes?: ClassItem[];
 majors?: MajorItem[];
 parents?: ParentItem[];
 campuses?: CampusItem[];
 guides?: GuideItem[];
 };
 }).meta
 : undefined;

 const majorList: MajorItem[] = Array.isArray(meta?.majors) ? meta.majors : [];
 setMajors(majorList);

 const classList: ClassItem[] = Array.isArray(meta?.classes) ? meta.classes : [];
 setClasses(classList);

 const metaLevels: LevelOption[] = Array.isArray(meta?.levels) ? meta.levels : [];
 if (metaLevels.length > 0) {
 setLevels(metaLevels);
 setCohortForm((prev) => {
 const exists = metaLevels.some((l) => (l.id || l.title) === prev.selectedLevelKey);
 return exists
 ? prev
 : { ...prev, selectedLevelKey: metaLevels[0].id || metaLevels[0].title };
 });
 }

 setParents(Array.isArray(meta?.parents) ? meta.parents : []);
 setSubjects(Array.isArray(meta?.courses) ? meta.courses : []);
 setCampuses(Array.isArray(meta?.campuses) ? meta.campuses : []);
 setGuides(Array.isArray(meta?.guides) ? meta.guides : []);
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAll();
    }, 0);
    const onSync = (e: Event) => {
      const entity = (e as CustomEvent<{ entity?: string }>).detail?.entity || "";
      if (["students", "classes", "majors", "courses", "parents", "levels"].includes(entity)) {
        void loadAll();
      }
    };
    window.addEventListener("hinthar:sync", onSync);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("hinthar:sync", onSync);
    };
  }, []);

  function selectListTab(tab: TabKey) {
    setSetupHubView(false);
    setListStep("levels");
    setSelectedYearFilter("ALL");
    setSelectedLevelFilter("All");
    setError("");
    setBanner("");
    setActiveTab(tab);
  }

  function toggleCourseId(currentIds: string[], courseId: string): string[] {
    return currentIds.includes(courseId)
      ? currentIds.filter((id) => id !== courseId)
      : [...currentIds, courseId];
  }

  function handleStudentMajorChange(nextMajorId: string) {
    const selectedMajor = majors.find((m) => m.id === nextMajorId);
    const defaultCourseIds = Array.isArray(selectedMajor?.courses)
      ? selectedMajor.courses.map((c) => c.id)
      : [];
    setStudentForm((prev) => ({
      ...prev,
      majorId: nextMajorId,
      courseIds: nextMajorId ? defaultCourseIds : [],
    }));
  }

  function openCreateDrawerFor(tab: TabKey, e?: React.MouseEvent) {
 e?.stopPropagation();
 setEditingId(null);
 setError("");
 setBanner("");
 if (tab === "students") {
   const defaultYear = selectedYearFilter !== "ALL"
     ? (academicYears.find((y) => y.label === selectedYearFilter)?.label || selectedYearFilter)
     : (academicYears[0]?.label || "2026");
   const defaultLevel = selectedLevelFilter !== "All"
     ? (levels.find((l) => matchesLevelFilter(l.title, "", selectedLevelFilter))?.id || "")
     : "";
   setStudentForm({
     uniqueCode: "",
     name: "",
     email: "",
     phone: "",
     academicYear: defaultYear,
     levelId: defaultLevel,
     majorId: "",
     courseIds: [],
     className: "",
     campusId: "",
     parentId: "",
     dateOfBirth: "",
     enrollmentDate: "11/26/2026",
     guardianContact: "",
     examCandidateNumber: "",
   });
 } else if (tab === "campuses") {
   setCampusForm({ campusCode: "", name: "", address: "", phone: "", notes: "" });
 } else if (tab === "guides") {
   setGuideForm({
     guideCode: "",
     fullName: "",
     phone: "",
     email: "",
     specialty: "",
     hourlyRate: "",
     campusId: "",
   });
 } else if (tab === "levels") {
   setLevelForm({
     levelCode: "",
     title: "",
     sortOrder: String((levels.filter((l) => Boolean(l.id)).length || 0) + 1),
     stage: "",
   });
 } else if (tab === "majors") {
   setMajorForm({
     majorCode: "",
     title: "",
     description: "",
     levelId: "",
     courseIds: [],
   });
 } else if (tab === "subjects") {
   setSubjectForm({ courseCode: "", title: "", description: "", levelId: "" });
 }
 if (tab === "students") setShowAllStudentOptions(false);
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
 const matchedYear = academicYears.find((y) => y.label === studentForm.academicYear.trim());
 const matchedCls = classes.find((c) => c.title === studentForm.className.trim());
 const res = await fetch("/api/students", {
 method: "POST",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({
 uniqueCode: studentForm.uniqueCode.trim() || undefined,
 name: studentForm.name.trim(),
 email: studentForm.email.trim() || undefined,
 phone: studentForm.phone.trim() || undefined,
 academicYear: studentForm.academicYear.trim() || undefined,
 academicYearId: matchedYear?.id || undefined,
 levelId: studentForm.levelId || undefined,
 majorId: studentForm.majorId || undefined,
 campusId: studentForm.campusId || matchedCls?.campusId || undefined,
 parentId: studentForm.parentId || undefined,
 courseIds: studentForm.courseIds,
 classId: matchedCls?.id || undefined,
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
 academicYear: studentForm.academicYear || "",
 levelId: studentForm.levelId || "",
 majorId: "",
 campusId: studentForm.campusId || "",
 parentId: "",
 courseIds: [],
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
 setError("Class must be a single letter (e.g. K, A, B).");
 return;
 }
 const sub = cohortForm.subCohortNumber.trim();
 if (sub && !/^\d+$/.test(sub)) {
 setError("Sub-class category must be a number (e.g. 1, 2).");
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
          campusId: cohortForm.campusId || undefined,
          room:
            campuses.find((cm) => cm.id === cohortForm.campusId)?.name ||
            cohortForm.room.trim() ||
            null,
        }),
 });
 const data = await res.json().catch(() => ({}));
 if (!res.ok) {
 setError(
 Array.isArray(data?.message)
 ? data.message.join(", ")
 : data?.message || data?.error || "Could not create class."
 );
 return;
 }
 setCohortForm((prev) => ({
 ...prev,
 cohortLetter: "",
 subCohortNumber: "",
 room: "",
 }));
 setBanner(`Class "${data?.title || identifier}" created.`);
 setDrawerOpen(false);
 await loadAll();
 } catch {
 setError("Network error while creating class.");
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

  async function handleToggleFreezeStudent(s: StudentItem) {
    const nextFrozen = !(s.isFrozen || s.accountStatus === "FROZEN");
    const actionLabel = nextFrozen ? "Freeze" : "Unfreeze";
    if (
      !confirm(
        `${actionLabel} student "${s.name}"? ${
          nextFrozen
            ? "Their record will remain saved in Directory, and they will be excluded from active attendance and check-in."
            : "They will return to active attendance and check-in rosters."
        }`
      )
    ) {
      return;
    }
    setError("");
    setBanner("");
    const res = await fetch(`/api/students/${encodeURIComponent(String(s.id))}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isFrozen: nextFrozen }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data?.message || `Could not ${actionLabel.toLowerCase()} student.`);
      return;
    }
    setBanner(`Student "${s.name}" ${nextFrozen ? "frozen (archived)" : "unfrozen (active)"}.`);
    await loadAll();
  }

  function startEditCampus(cmp: CampusItem) {
    setError("");
    setBanner("");
    setEditingId(cmp.id);
    setCampusForm({
      campusCode: cmp.campusCode || "",
      name: cmp.name || "",
      address: cmp.address || "",
      phone: cmp.phone || "",
      notes: cmp.notes || "",
    });
    setActiveTab("campuses");
    setDrawerOpen(true);
  }

  async function handleDeleteCampus(id: string, name: string) {
    if (!confirm(`Delete campus "${name}"? Linked classes and students will keep their records.`)) return;
    setError("");
    setBanner("");
    const res = await fetch(`/api/campuses/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data?.message || "Could not delete campus.");
      return;
    }
    setBanner(`Campus "${name}" deleted.`);
    await loadAll();
  }

  async function submitCampus(e: React.FormEvent, isEdit: boolean) {
    e.preventDefault();
    if (isEdit && editingId === null) return;
    setError("");
    setBanner("");
    if (!campusForm.name.trim()) {
      setError("Campus name is required.");
      return;
    }
    setSaving(true);
    try {
      const url = isEdit ? `/api/campuses/${encodeURIComponent(String(editingId))}` : "/api/campuses";
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campusCode: campusForm.campusCode.trim() || undefined,
          name: campusForm.name.trim(),
          address: campusForm.address.trim() || undefined,
          phone: campusForm.phone.trim() || undefined,
          notes: campusForm.notes.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || `Could not ${isEdit ? "update" : "create"} campus.`);
        return;
      }
      setCampusForm({ campusCode: "", name: "", address: "", phone: "", notes: "" });
      if (isEdit) setEditingId(null);
      setDrawerOpen(false);
      setBanner(`Campus "${data?.name || campusForm.name.trim()}" ${isEdit ? "updated" : "created"}.`);
      await loadAll();
    } finally {
      setSaving(false);
    }
  }

  function startEditGuide(g: GuideItem) {
    setError("");
    setBanner("");
    setEditingId(g.id);
    setGuideForm({
      guideCode: g.guideCode || "",
      fullName: g.fullName || "",
      phone: g.phone || "",
      email: g.email || "",
      specialty: g.specialty || "",
      hourlyRate: g.hourlyRate != null ? String(g.hourlyRate) : "",
      campusId: g.campusId || g.campus?.id || "",
    });
    setActiveTab("guides");
    setDrawerOpen(true);
  }

  async function handleDeleteGuide(id: string, name: string) {
    if (!confirm(`Delete guide "${name}"?`)) return;
    setError("");
    setBanner("");
    const res = await fetch(`/api/guides/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data?.message || "Could not delete guide.");
      return;
    }
    setBanner(`Guide "${name}" deleted.`);
    await loadAll();
  }

  async function submitGuide(e: React.FormEvent, isEdit: boolean) {
    e.preventDefault();
    if (isEdit && editingId === null) return;
    setError("");
    setBanner("");
    if (!guideForm.fullName.trim()) {
      setError("Guide full name is required.");
      return;
    }
    setSaving(true);
    try {
      const parsedRate = guideForm.hourlyRate.trim() ? Number(guideForm.hourlyRate.trim()) : null;
      const url = isEdit ? `/api/guides/${encodeURIComponent(String(editingId))}` : "/api/guides";
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guideCode: guideForm.guideCode.trim() || undefined,
          fullName: guideForm.fullName.trim(),
          phone: guideForm.phone.trim() || undefined,
          email: guideForm.email.trim() || undefined,
          specialty: guideForm.specialty.trim() || undefined,
          hourlyRate: parsedRate !== null && Number.isFinite(parsedRate) ? parsedRate : null,
          campusId: guideForm.campusId || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || `Could not ${isEdit ? "update" : "create"} guide.`);
        return;
      }
      setGuideForm({ guideCode: "", fullName: "", phone: "", email: "", specialty: "", hourlyRate: "", campusId: "" });
      if (isEdit) setEditingId(null);
      setDrawerOpen(false);
      setBanner(`Guide "${data?.fullName || guideForm.fullName.trim()}" ${isEdit ? "updated" : "created"}.`);
      await loadAll();
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteCohort(id: string, title: string) {
    if (!confirm(`Delete class "${title}"?`)) return;
    setError("");
    setBanner("");
    enqueueRequest({ url: `/api/classes/${encodeURIComponent(id)}`, method: "DELETE" });
    setClasses((prev) => prev.filter((c) => c.id !== id));
    setBanner(`Class "${title}" removed in browser (auto-saves on screen switch or refresh).`);
  }

  async function handleDeleteSubject(id: string, title: string) {
    if (!confirm(`Delete subject "${title}"?`)) return;
    setError("");
    setBanner("");
    enqueueRequest({ url: `/api/courses/${encodeURIComponent(id)}`, method: "DELETE" });
    setSubjects((prev) => prev.filter((s) => s.id !== id));
    setBanner(`Subject "${title}" removed in browser (auto-saves on screen switch or refresh).`);
  }

  async function handleDeleteLevel(id: string, title: string) {
    if (!confirm(`Delete level "${title}"? Classes and students linked to it will keep their records without this level.`)) return;
    setError("");
    setBanner("");
    const res = await fetch(`/api/levels/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data?.message || "Could not delete level.");
      return;
    }
    setBanner(`Level "${title}" deleted.`);
    await loadAll();
  }

  function startEditLevel(lvl: LevelOption) {
    setError("");
    setBanner("");
    setEditingId(lvl.id);
    setLevelForm({
      levelCode: lvl.levelCode || lvl.code || "",
      title: lvl.title || "",
      sortOrder: typeof lvl.sortOrder === "number" ? String(lvl.sortOrder) : "99",
      stage: lvl.stage || "",
    });
    setActiveTab("levels");
    setDrawerOpen(true);
  }

  async function handleDeleteMajor(id: string, title: string) {
    if (!confirm(`Delete major "${title}"?`)) return;
    setError("");
    setBanner("");
    enqueueRequest({ url: `/api/majors/${encodeURIComponent(id)}`, method: "DELETE" });
    setMajors((prev) => prev.filter((m) => m.id !== id));
    setBanner(`Major "${title}" removed in browser (auto-saves on screen switch or refresh).`);
  }

  function startEditMajor(m: MajorItem) {
    setError("");
    setBanner("");
    setEditingId(m.id);
    setMajorForm({
      majorCode: m.majorCode || "",
      title: m.title || "",
      description: m.description || "",
      levelId: m.levelId || m.level?.id || "",
      courseIds: Array.isArray(m.courses) ? m.courses.map((c) => c.id) : [],
    });
    setActiveTab("majors");
    setDrawerOpen(true);
  }

  function startEditStudent(s: StudentItem) {
 setError("");
 setBanner("");
 setEditingId(s.id);
 const matchedCls = classes.find((c) => c.title === (s.className || ""));
 setStudentForm({
 uniqueCode: s.uniqueCode || "",
 name: s.name || "",
 email: s.email || "",
 phone: s.phone || "",
 academicYear: s.academicYear || matchedCls?.academicYear?.label || academicYears[0]?.label || "",
 levelId: s.levelId || s.level?.id || matchedCls?.levelId || matchedCls?.level?.id || "",
 majorId: s.majorId || s.major?.id || "",
 campusId: s.campusId || s.campus?.id || matchedCls?.campusId || "",
 parentId: s.parentId || s.parent?.id || "",
 courseIds: Array.isArray(s.courses) ? s.courses.map((c) => c.id) : [],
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
 campusId: c.campusId || c.campus?.id || "",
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

  function startEditSubject(sub: SubjectItem) {
 setError("");
 setBanner("");
 setEditingId(sub.id);
 setSubjectForm({
 courseCode: sub.courseCode || "",
 title: sub.title || "",
 description: sub.description || "",
 levelId: sub.levelId || sub.level?.id || "",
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
 const matchedYear = academicYears.find((y) => y.label === studentForm.academicYear.trim());
 const matchedCls = classes.find((c) => c.title === studentForm.className.trim());
 const res = await fetch(`/api/students/${encodeURIComponent(String(editingId))}`, {
 method: "PATCH",
 headers: { "Content-Type": "application/json" },
 body: JSON.stringify({
 uniqueCode: studentForm.uniqueCode.trim() || undefined,
 name: studentForm.name.trim(),
 email: studentForm.email.trim() || undefined,
 phone: studentForm.phone.trim() || undefined,
 academicYear: studentForm.academicYear.trim() || undefined,
 academicYearId: matchedYear?.id || null,
 levelId: studentForm.levelId || undefined,
 majorId: studentForm.majorId || null,
 campusId: studentForm.campusId || null,
 parentId: studentForm.parentId || null,
 courseIds: studentForm.courseIds,
 classId: matchedCls?.id || null,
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
 setError("Class must be a single letter (e.g. K, A, B).");
 return;
 }
 const sub = cohortForm.subCohortNumber.trim();
 if (sub && !/^\d+$/.test(sub)) {
 setError("Sub-class category must be a number (e.g. 1, 2).");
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
 campusId: cohortForm.campusId || null,
 room:
   campuses.find((cm) => cm.id === cohortForm.campusId)?.name ||
   cohortForm.room.trim() ||
   null,
 }),
 });
 const data = await res.json().catch(() => ({}));
 if (!res.ok) {
 setError(
 Array.isArray(data?.message)
 ? data.message.join(", ")
 : data?.message || data?.error || "Could not update class."
 );
 return;
 }
 setEditingId(null);
 setDrawerOpen(false);
 if (data && data.id) {
        setClasses((prev) => prev.map((item) => (item.id === data.id ? { ...item, ...data } : item)));
      }
      setBanner(`Class "${data?.title || identifier}" updated.`);
 await loadAll();
 } catch {
 setError("Network error while updating class.");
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
 levelId: subjectForm.levelId || null,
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
          : await QRCode.toDataURL(String(tokenOrCode), { width: 220, margin: 1 }).catch(
              () => ""
            );

      setQrModal({
        student,
        qrValue: String(tokenOrCode),
        qrImageUrl: baseImg,
        loading: false,
      });

      if (forceRegenerate) {
        setStudents((prev) =>
          prev.map((item) =>
            Number(item.id) === Number(student.id)
              ? { ...item, checkInToken: String(tokenOrCode) }
              : item
          )
        );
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

  async function submitLevel(e: React.FormEvent, isEdit: boolean) {
    e.preventDefault();
    if (isEdit && editingId === null) return;
    setError("");
    setBanner("");
    if (!levelForm.title.trim()) {
      setError("Level title is required.");
      return;
    }
    setSaving(true);
    try {
      const parsedOrder = Number.parseInt(levelForm.sortOrder, 10);
      const url = isEdit ? `/api/levels/${encodeURIComponent(String(editingId))}` : "/api/levels";
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          levelCode: levelForm.levelCode.trim() || undefined,
          title: levelForm.title.trim(),
          sortOrder: Number.isFinite(parsedOrder) ? parsedOrder : undefined,
          stage: levelForm.stage.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          Array.isArray(data?.message)
            ? data.message.join(", ")
            : data?.message || data?.error || `Could not ${isEdit ? "update" : "create"} level.`
        );
        return;
      }
      setLevelForm({ levelCode: "", title: "", sortOrder: "99", stage: "" });
      if (isEdit) setEditingId(null);
      setDrawerOpen(false);
      setBanner(`Level "${data?.title || levelForm.title.trim()}" ${isEdit ? "updated" : "created"}.`);
      await loadAll();
    } catch {
      setError(`Network error while ${isEdit ? "updating" : "creating"} level.`);
    } finally {
      setSaving(false);
    }
  }

  async function submitMajor(e: React.FormEvent, isEdit: boolean) {
    e.preventDefault();
    if (isEdit && editingId === null) return;
    setError("");
    setBanner("");
    if (!majorForm.title.trim()) {
      setError("Major title is required.");
      return;
    }
    setSaving(true);
    try {
      const url = isEdit ? `/api/majors/${encodeURIComponent(String(editingId))}` : "/api/majors";
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          majorCode: majorForm.majorCode.trim() || undefined,
          title: majorForm.title.trim(),
          description: majorForm.description.trim() || undefined,
          levelId: majorForm.levelId || null,
          courseIds: majorForm.courseIds,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          Array.isArray(data?.message)
            ? data.message.join(", ")
            : data?.message || data?.error || `Could not ${isEdit ? "update" : "create"} major.`
        );
        return;
      }
      setMajorForm({ majorCode: "", title: "", description: "", levelId: "", courseIds: [] });
      if (isEdit) setEditingId(null);
      setDrawerOpen(false);
      setBanner(`Major "${data?.title || majorForm.title.trim()}" ${isEdit ? "updated" : "created"}.`);
      await loadAll();
    } catch {
      setError(`Network error while ${isEdit ? "updating" : "creating"} major.`);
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
 levelId: subjectForm.levelId || null,
 }),
 });
 const data = await res.json().catch(() => ({}));
 if (!res.ok) {
 setError(data?.message || data?.error || "Could not create subject.");
 return;
 }
 setSubjectForm({ courseCode: "", title: "", description: "", levelId: "" });
 setBanner(`Subject "${data?.title || "Subject"}" created.`);
 setDrawerOpen(false);
 await loadAll();
 } catch {
 setError("Network error while creating subject.");
 } finally {
 setSaving(false);
 }
  }

  const surfaceClass = "bg-white text-zinc-900 border-zinc-200";
  const mutedTextClass = "text-zinc-600";
  const inputClass = "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-zinc-900";
  const primaryBtnClass = "rounded-md bg-zinc-900 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white hover:bg-zinc-800 disabled:opacity-50";

  const tabs: { key: TabKey; label: string; count: number }[] = [
 { key: "students", label: "Student", count: students.length },
 { key: "campuses", label: "Campus", count: campuses.length },
 { key: "levels", label: "Level", count: levels.filter((l) => Boolean(l.id)).length },
 { key: "classes", label: "Class", count: classes.length },
 { key: "majors", label: "Major", count: majors.length },
 { key: "parents", label: "Guardian", count: parents.length },
 { key: "guides", label: "Guide", count: guides.length },
 { key: "subjects", label: "Subject", count: subjects.length },
  ];

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    for (const s of students) {
      const y = (s.academicYear || "").trim();
      if (y) years.add(y);
    }
    return Array.from(years).sort().reverse();
  }, [students]);

  const levelFilterTabs = useMemo(() => {
    const unique = new Set<string>(
      levels
        .filter((l) => Boolean(l.id) && (l.title || "").trim().length > 0)
        .map((l) => l.title.trim())
    );
    for (const c of classes) {
      const lbl = (c.level?.title || "").trim();
      if (lbl) unique.add(lbl);
    }
    return ["All", ...Array.from(unique)];
  }, [levels, classes]);

  const matchesStudentYearAndLevel = (s: StudentItem, yearTab: string, levelTab: string) => {
    if (yearTab !== "ALL" && (s.academicYear || "").trim() !== yearTab) return false;
    const lvl = (s.level?.title || resolveStudentLevelTitle(s.className, classes)).trim();
    return matchesLevelFilter(lvl, s.className, levelTab);
  };

  const matchesParentYearAndLevel = (p: ParentItem, yearTab: string, levelTab: string) => {
    const linked = p.students || [];
    if (linked.length === 0) return yearTab === "ALL" && levelTab === "All";
    return linked.some((st) => {
      const fullStudent = students.find((s) => s.id === st.id);
      const yr = (fullStudent?.academicYear || "").trim();
      const cls = st.className ?? fullStudent?.className;
      if (yearTab !== "ALL" && yr !== yearTab) return false;
      const lvl = resolveStudentLevelTitle(cls, classes);
      return matchesLevelFilter(lvl, cls, levelTab);
    });
  };

  const frozenCount = useMemo(
    () => students.filter((s) => Boolean(s.isFrozen || s.accountStatus === "FROZEN")).length,
    [students]
  );

  const filteredStudentsList = students.filter((s) => {
    const isFrozen = Boolean(s.isFrozen || s.accountStatus === "FROZEN");
    if (!showFrozenStudents && isFrozen) return false;
    if (!matchesStudentYearAndLevel(s, selectedYearFilter, selectedLevelFilter)) return false;
    const q = studentSearch.trim().toLowerCase();
    if (!q) return true;
    const hay = [
      s.uniqueCode,
      s.name,
      s.className ?? "",
      s.academicYear ?? "",
      s.level?.title ?? resolveStudentLevelTitle(s.className, classes),
      s.major?.title ?? "",
      s.major?.majorCode ?? "",
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });

  const filteredParentsList = parents.filter((p) =>
    matchesParentYearAndLevel(p, selectedYearFilter, selectedLevelFilter)
  );

  const selectedParentStudents = students.filter((st) =>
 parentForm.studentIds.includes(Number(st.id))
  );

  return (
 <AdminShell title="Directory">
 <div className="space-y-6">

         {setupHubView ? (
          <div className="space-y-4">
            {error && (
              <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 max-w-6xl mx-auto">
                {error}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 max-w-3xl mx-auto pt-2">
              {tabs.map((t, idx) => {
                const presets: CoverPresetId[] = [
                  "sky-plaid",
                  "slate-circles",
                  "cobalt-pixels",
                  "amber-hex",
                  "ochre-triangles",
                  "cool-facets",
                ];
                return (
                  <CoverCard
                    key={t.key}
                    cardKey={`admin:setup:${t.key}`}
                    title={t.label}
                    subtitle="Directory"
                    footerText={`${t.count} records`}
                    defaultPreset={presets[idx % presets.length]}
                    onClick={() => selectListTab(t.key)}
                  />
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if ((activeTab === "students" || activeTab === "parents") && listStep === "table") {
                      setListStep("levels");
                    } else {
                      setSetupHubView(true);
                    }
                  }}
                  aria-label="Back"
                  title="Back"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-300 bg-white text-sm font-semibold text-zinc-900 hover:border-black hover:bg-zinc-100 transition"
                >
                  &larr;
                </button>
                {(activeTab === "students" || activeTab === "parents") && listStep === "table" && (
                  <span className="font-mono text-xs text-zinc-600">
                    {selectedYearFilter === "ALL" ? "All Years" : selectedYearFilter} &middot; {selectedLevelFilter}
                  </span>
                )}
              </div>
              {tabs
                .filter((t) => t.key === activeTab)
                .map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={(e) => openCreateDrawerFor(t.key, e)}
                    className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition"
                  >
                    + Add {t.label}
                  </button>
                ))}
              {activeTab === "students" && listStep === "table" && (
                <button
                  type="button"
                  onClick={() => {
                    const activeFiltered = filteredStudentsList
                      .filter((s) => !s.isFrozen)
                      .map((s) => s.id);
                    setPromoteIds(activeFiltered);
                    setPromoteForm({
                      targetAcademicYearId: academicYears[0]?.id || "",
                      targetClassId: "",
                      targetCampusId: "",
                      notes: "",
                    });
                    setPromoteOpen(true);
                  }}
                  className="rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-900 hover:bg-zinc-100 transition"
                >
                  Promote Students
                </button>
              )}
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

 {(activeTab === "students" || activeTab === "parents") && listStep === "levels" && (
  <div className="space-y-4">
    {availableYears.length > 0 && (
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedYearFilter("ALL")}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            selectedYearFilter === "ALL"
              ? "bg-zinc-900 text-white"
              : "border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
          }`}
        >
          All Years
        </button>
        {availableYears.map((yr) => (
          <button
            key={yr}
            type="button"
            onClick={() => setSelectedYearFilter(yr)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              selectedYearFilter === yr
                ? "bg-zinc-900 text-white"
                : "border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
            }`}
          >
            {yr}
          </button>
        ))}
      </div>
    )}

    <div className="w-full overflow-hidden rounded-xl border border-zinc-200 bg-white">
      <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
        <span>Education Levels / Year Filter</span>
        <span>{activeTab === "students" ? "Students" : "Guardians"}</span>
      </div>

      <div className="divide-y divide-zinc-200">
        {levelFilterTabs.map((tab) => {
          const active = selectedLevelFilter === tab;
          const count =
            activeTab === "students"
              ? students.filter((s) => matchesStudentYearAndLevel(s, selectedYearFilter, tab)).length
              : parents.filter((p) => matchesParentYearAndLevel(p, selectedYearFilter, tab)).length;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setSelectedLevelFilter(tab);
                setListStep("table");
              }}
              className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold transition ${
                active
                  ? "bg-zinc-900 text-white"
                  : "bg-white text-zinc-800 hover:bg-zinc-50"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={`h-2 w-2 rounded-full ${
                    active ? "bg-white" : "bg-zinc-300"
                  }`}
                />
                <span>{tab}</span>
              </span>
              <span
                className={`rounded px-2 py-0.5 font-mono text-[11px] ${
                  active
                    ? "bg-zinc-800 text-white"
                    : "bg-zinc-100 text-zinc-700"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  </div>
 )}

 {activeTab === "students" && listStep === "table" && (
 <div className="space-y-3">
 <div className="flex flex-wrap items-center justify-between gap-2">
   <div className="flex flex-wrap items-center gap-2">
     <input
       type="text"
       value={studentSearch}
       onChange={(e) => setStudentSearch(e.target.value)}
       placeholder="Search by name, major, series, or class..."
       aria-label="Search students"
       className="h-9 w-full sm:w-80 rounded-xl border border-black/[0.1] bg-white px-3 text-sm text-[#1D1D1F] outline-none"
     />
     <button
       type="button"
       onClick={() => setShowFrozenStudents((prev) => !prev)}
       className={`h-9 rounded-xl border px-3 text-xs font-semibold transition ${
         showFrozenStudents
           ? "border-zinc-900 bg-zinc-900 text-white"
           : "border-black/[0.1] bg-white text-zinc-700 hover:bg-zinc-100"
       }`}
     >
       {showFrozenStudents ? `Showing Frozen (${frozenCount})` : `Frozen (${frozenCount})`}
     </button>
   </div>
   <span className="text-xs text-[#86868B]">{filteredStudentsList.length} student(s)</span>
 </div>
 <div className={`rounded-2xl border overflow-x-auto ${surfaceClass}`}>
 <table className="w-full text-left text-[13px] font-sans tabular-nums">
 <thead className={`border-b text-[11px] font-medium tracking-[0.06em] uppercase ${mutedTextClass}`}>
 <tr>
 <th className="px-4 py-3.5">Code</th>
 <th className="px-4 py-3.5">Name</th>
 <th className="px-4 py-3.5">Email</th>
 <th className="px-4 py-3.5">Year</th>
 <th className="px-4 py-3.5">Level</th>
 <th className="px-4 py-3.5">Class</th>
 <th className="px-4 py-3.5">Major</th>
 <th className="px-4 py-3.5">Subjects</th>
 <th className="px-4 py-3.5 text-right text-xs font-medium">Action</th>
 </tr>
 </thead>
 <tbody>
 {filteredStudentsList.length === 0 ? (
 <tr>
 <td colSpan={9} className={`px-4 py-6 text-center font-mono ${mutedTextClass}`}>
 No student records found.
 </td>
 </tr>
 ) : (
 filteredStudentsList.map((s) => (
 <tr key={s.id} className="border-b last:border-b-0 border-zinc-200/60 hover:bg-zinc-50/80 transition-colors">
 <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">{s.uniqueCode}</td>
                <td className="px-4 py-3.5 font-medium">
                  <div className="flex items-center gap-2">
                    <span>{s.name}</span>
                    {(s.isFrozen || s.accountStatus === "FROZEN") && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-amber-800">
                        FROZEN
                      </span>
                    )}
                  </div>
                  {(s.dateOfBirth || s.enrollmentDate || s.guardianContact || s.parent?.name || s.examCandidateNumber) && (
                    <div className={`mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] font-mono ${mutedTextClass}`}>
                      {s.dateOfBirth && <span>DOB: {s.dateOfBirth}</span>}
                      {s.enrollmentDate && <span>Enrolled: {s.enrollmentDate}</span>}
                      {(s.parent?.name || s.guardianContact) && (
                        <span>
                          Guardian: {s.parent?.name || s.guardianContact}
                          {s.parent?.phone ? ` (${s.parent.phone})` : ""}
                        </span>
                      )}
                      {s.examCandidateNumber && <span>UCI: {s.examCandidateNumber}</span>}
                    </div>
                  )}
                </td>
 <td className="px-4 py-3.5">{s.email || "-"}</td>
 <td className="px-4 py-3.5">{s.academicYear || "-"}</td>
                <td className="px-4 py-3.5">{s.level?.title || resolveStudentLevelTitle(s.className, classes) || "-"}</td>
                <td className="px-4 py-3.5">{s.className && classes.some((c) => c.title === s.className || c.classCode === s.className) ? s.className : "-"}</td>
                <td className="px-4 py-3.5">{s.major?.title || "-"}</td>
                <td className="px-4 py-3.5">
                  {Array.isArray(s.courses) && s.courses.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {s.courses.map((c) => (
                        <span
                          key={c.id}
                          className="inline-flex items-center rounded border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-800"
                        >
                          {c.title}
                        </span>
                      ))}
                    </div>
                  ) : (
                    "-"
                  )}
                </td>
 <td className="px-4 py-3.5 text-right text-xs font-medium">
 <div className="inline-flex items-center gap-3">
 <button
 type="button"
 onClick={() => void handleViewOrGenerateQr(s, false)}
 className="inline-flex items-center gap-1 rounded border border-zinc-300 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100"
 >
 QR
 </button>
 <button
 type="button"
 onClick={() => startEditStudent(s)}
 className="inline-flex items-center rounded border border-zinc-300 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100"
 >
 Edit
 </button>
 <button
 type="button"
 onClick={() => void handleToggleFreezeStudent(s)}
 className={`inline-flex items-center rounded border px-2.5 py-1 text-[11px] font-mono font-medium ${
   s.isFrozen || s.accountStatus === "FROZEN"
     ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
     : "border-amber-200 text-amber-700 hover:bg-amber-50"
 }`}
 >
 {s.isFrozen || s.accountStatus === "FROZEN" ? "Unfreeze" : "Freeze"}
 </button>
 </div>
 </td>
 </tr>
 ))
 )}
 </tbody>
 </table>
 </div>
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
 <th className="px-4 py-3.5">Campus</th>
 <th className="px-4 py-3.5">Status</th>
 <th className="px-4 py-3.5 text-right text-xs font-medium">Action</th>
 </tr>
 </thead>
 <tbody>
 {classes.length === 0 ? (
 <tr>
 <td colSpan={6} className={`px-4 py-6 text-center font-mono ${mutedTextClass}`}>
 No class records found.
 </td>
 </tr>
 ) : (
 classes.map((c) => (
 <tr key={c.id} className="border-b last:border-b-0 border-zinc-200/60 hover:bg-zinc-50/80 transition-colors">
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
 className="inline-flex items-center rounded border border-zinc-300 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100"
 >
 Edit
 </button>
 <button
 type="button"
 onClick={() => void handleDeleteCohort(c.id, c.title)}
 className="inline-flex items-center rounded border border-red-200 px-2.5 py-1 text-[11px] font-mono font-medium text-red-600 hover:bg-red-50"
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

 {activeTab === "levels" && (
 <div className={`rounded-xl border overflow-x-auto ${surfaceClass}`}>
 <table className="w-full text-left text-[13px] font-sans tabular-nums">
 <thead className={`border-b text-[11px] font-medium tracking-[0.06em] uppercase ${mutedTextClass}`}>
 <tr>
 <th className="px-4 py-3.5">Code</th>
 <th className="px-4 py-3.5">Level</th>
 <th className="px-4 py-3.5">Stage</th>
 <th className="px-4 py-3.5">Order</th>
 <th className="px-4 py-3.5">Classes</th>
 <th className="px-4 py-3.5">Students</th>
 <th className="px-4 py-3.5 text-right text-xs font-medium">Action</th>
 </tr>
 </thead>
 <tbody>
 {levels.filter((l) => Boolean(l.id)).length === 0 ? (
 <tr>
 <td colSpan={7} className={`px-4 py-6 text-center font-mono ${mutedTextClass}`}>
 No level records found.
 </td>
 </tr>
 ) : (
 levels
 .filter((l) => Boolean(l.id))
 .map((lvl) => (
 <tr key={lvl.id} className="border-b last:border-b-0 border-zinc-200/60 hover:bg-zinc-50/80 transition-colors">
 <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">{lvl.levelCode || lvl.code || "-"}</td>
 <td className="px-4 py-3.5 font-medium">{lvl.title}</td>
 <td className="px-4 py-3.5">{lvl.stage || "-"}</td>
 <td className="px-4 py-3.5 font-mono text-xs">{typeof lvl.sortOrder === "number" ? lvl.sortOrder : "-"}</td>
 <td className="px-4 py-3.5 font-mono text-xs">{lvl._count?.classes ?? 0}</td>
 <td className="px-4 py-3.5 font-mono text-xs">{lvl._count?.students ?? 0}</td>
 <td className="px-4 py-3.5 text-right text-xs font-medium">
 <div className="inline-flex items-center gap-3">
 <button
 type="button"
 onClick={() => startEditLevel(lvl)}
 className="inline-flex items-center rounded border border-zinc-300 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100"
 >
 Edit
 </button>
 <button
 type="button"
 onClick={() => void handleDeleteLevel(lvl.id, lvl.title)}
 className="inline-flex items-center rounded border border-red-200 px-2.5 py-1 text-[11px] font-mono font-medium text-red-600 hover:bg-red-50"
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

 {activeTab === "majors" && (
 <div className={`rounded-xl border overflow-x-auto ${surfaceClass}`}>
 <table className="w-full text-left text-[13px] font-sans tabular-nums">
 <thead className={`border-b text-[11px] font-medium tracking-[0.06em] uppercase ${mutedTextClass}`}>
 <tr>
 <th className="px-4 py-3.5">Code</th>
 <th className="px-4 py-3.5">Major</th>
 <th className="px-4 py-3.5">Level</th>
 <th className="px-4 py-3.5">Included Subjects</th>
 <th className="px-4 py-3.5">Students</th>
 <th className="px-4 py-3.5 text-right text-xs font-medium">Action</th>
 </tr>
 </thead>
 <tbody>
 {majors.length === 0 ? (
 <tr>
 <td colSpan={6} className={`px-4 py-6 text-center font-mono ${mutedTextClass}`}>
 No major records found.
 </td>
 </tr>
 ) : (
 majors.map((m) => (
 <tr key={m.id} className="border-b last:border-b-0 border-zinc-200/60 hover:bg-zinc-50/80 transition-colors">
 <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">{m.majorCode || "-"}</td>
 <td className="px-4 py-3.5 font-medium">
   <div>{m.title}</div>
   {m.description && (
     <div className={`text-[11px] font-normal ${mutedTextClass}`}>{m.description}</div>
   )}
 </td>
 <td className="px-4 py-3.5">{m.level?.title || "-"}</td>
 <td className="px-4 py-3.5">
   {Array.isArray(m.courses) && m.courses.length > 0 ? (
     <div className="flex flex-wrap gap-1">
       {m.courses.map((c) => (
         <span
           key={c.id}
           className="inline-flex items-center rounded border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-800"
         >
           {c.title}
         </span>
       ))}
     </div>
   ) : (
     "-"
   )}
 </td>
 <td className="px-4 py-3.5 font-mono text-xs">{m._count?.students ?? 0}</td>
 <td className="px-4 py-3.5 text-right text-xs font-medium">
 <div className="inline-flex items-center gap-3">
 <button
 type="button"
 onClick={() => startEditMajor(m)}
 className="inline-flex items-center rounded border border-zinc-300 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100"
 >
 Edit
 </button>
 <button
 type="button"
 onClick={() => void handleDeleteMajor(m.id, m.title)}
 className="inline-flex items-center rounded border border-red-200 px-2.5 py-1 text-[11px] font-mono font-medium text-red-600 hover:bg-red-50"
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

 {activeTab === "parents" && listStep === "table" && (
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
 {filteredParentsList.length === 0 ? (
 <tr>
 <td colSpan={6} className={`px-4 py-6 text-center font-mono ${mutedTextClass}`}>
 No guardian records found.
 </td>
 </tr>
 ) : (
 filteredParentsList.map((p) => (
 <tr key={p.id} className="border-b last:border-b-0 border-zinc-200/60 hover:bg-zinc-50/80 transition-colors">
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
 className="inline-flex items-center rounded border border-zinc-300 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100"
 >
 Edit
 </button>
 <button
 type="button"
 onClick={() => void handleDeleteParent(p.id)}
 className="inline-flex items-center rounded border border-red-200 px-2.5 py-1 text-[11px] font-mono font-medium text-red-600 hover:bg-red-50"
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
 <th className="px-4 py-3.5">Level</th>
 <th className="px-4 py-3.5">Description</th>
 <th className="px-4 py-3.5">Status</th>
 <th className="px-4 py-3.5 text-right text-xs font-medium">Action</th>
 </tr>
 </thead>
 <tbody>
 {subjects.length === 0 ? (
 <tr>
 <td colSpan={6} className={`px-4 py-6 text-center font-mono ${mutedTextClass}`}>
 No subject records found.
 </td>
 </tr>
 ) : (
 subjects.map((sub) => (
 <tr key={sub.id} className="border-b last:border-b-0 border-zinc-200/60 hover:bg-zinc-50/80 transition-colors">
 <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">{sub.courseCode || "-"}</td>
 <td className="px-4 py-3.5 font-medium">{sub.title}</td>
 <td className="px-4 py-3.5">{sub.level?.title || "-"}</td>
 <td className="px-4 py-3.5">{sub.description || "-"}</td>
 <td className="px-4 py-3.5 font-mono text-xs font-medium tracking-normal">{sub.status || "ACTIVE"}</td>
 <td className="px-4 py-3.5 text-right text-xs font-medium">
 <div className="inline-flex items-center gap-3">
 <button
 type="button"
 onClick={() => startEditSubject(sub)}
 className="inline-flex items-center rounded border border-zinc-300 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100"
 >
 Edit
 </button>
 <button
 type="button"
 onClick={() => void handleDeleteSubject(sub.id, sub.title)}
 className="inline-flex items-center rounded border border-red-200 px-2.5 py-1 text-[11px] font-mono font-medium text-red-600 hover:bg-red-50"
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

 {activeTab === "campuses" && (
 <div className={`rounded-xl border overflow-x-auto ${surfaceClass}`}>
 <table className="w-full text-left text-[13px] font-sans tabular-nums">
 <thead className={`border-b text-[11px] font-medium tracking-[0.06em] uppercase ${mutedTextClass}`}>
 <tr>
 <th className="px-4 py-3.5">Code</th>
 <th className="px-4 py-3.5">Campus Name</th>
 <th className="px-4 py-3.5">Address / Phone</th>
 <th className="px-4 py-3.5">Classes</th>
 <th className="px-4 py-3.5">Students</th>
 <th className="px-4 py-3.5">Guides</th>
 <th className="px-4 py-3.5 text-right text-xs font-medium">Action</th>
 </tr>
 </thead>
 <tbody>
 {campuses.length === 0 ? (
 <tr>
 <td colSpan={7} className={`px-4 py-6 text-center font-mono ${mutedTextClass}`}>
 No campus records found.
 </td>
 </tr>
 ) : (
 campuses.map((cmp) => (
 <tr key={cmp.id} className="border-b last:border-b-0 border-zinc-200/60 hover:bg-zinc-50/80 transition-colors">
 <td className="px-4 py-3.5 font-mono text-xs font-medium">{cmp.campusCode}</td>
 <td className="px-4 py-3.5 font-medium">{cmp.name}</td>
 <td className="px-4 py-3.5 text-xs text-zinc-600">
   <div>{cmp.address || "-"}</div>
   {cmp.phone && <div className="font-mono">{cmp.phone}</div>}
 </td>
 <td className="px-4 py-3.5 font-mono text-xs">{cmp._count?.classes ?? 0}</td>
 <td className="px-4 py-3.5 font-mono text-xs">{cmp._count?.students ?? 0}</td>
 <td className="px-4 py-3.5 font-mono text-xs">{cmp._count?.guides ?? 0}</td>
 <td className="px-4 py-3.5 text-right text-xs font-medium">
 <div className="inline-flex items-center gap-3">
 <button
 type="button"
 onClick={() => startEditCampus(cmp)}
 className="inline-flex items-center rounded border border-zinc-300 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100"
 >
 Edit
 </button>
 <button
 type="button"
 onClick={() => void handleDeleteCampus(cmp.id, cmp.name)}
 className="inline-flex items-center rounded border border-red-200 px-2.5 py-1 text-[11px] font-mono font-medium text-red-600 hover:bg-red-50"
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

 {activeTab === "guides" && (
 <div className={`rounded-xl border overflow-x-auto ${surfaceClass}`}>
 <table className="w-full text-left text-[13px] font-sans tabular-nums">
 <thead className={`border-b text-[11px] font-medium tracking-[0.06em] uppercase ${mutedTextClass}`}>
 <tr>
 <th className="px-4 py-3.5">Code</th>
 <th className="px-4 py-3.5">Guide Name</th>
 <th className="px-4 py-3.5">Campus</th>
 <th className="px-4 py-3.5">Specialty</th>
 <th className="px-4 py-3.5">Phone / Email</th>
 <th className="px-4 py-3.5">Sessions</th>
 <th className="px-4 py-3.5 text-right text-xs font-medium">Action</th>
 </tr>
 </thead>
 <tbody>
 {guides.length === 0 ? (
 <tr>
 <td colSpan={7} className={`px-4 py-6 text-center font-mono ${mutedTextClass}`}>
 No guide records found.
 </td>
 </tr>
 ) : (
 guides.map((g) => (
 <tr key={g.id} className="border-b last:border-b-0 border-zinc-200/60 hover:bg-zinc-50/80 transition-colors">
 <td className="px-4 py-3.5 font-mono text-xs font-medium">{g.guideCode}</td>
 <td className="px-4 py-3.5 font-medium">{g.fullName}</td>
 <td className="px-4 py-3.5">{g.campus?.name || "-"}</td>
 <td className="px-4 py-3.5">{g.specialty || "-"}</td>
 <td className="px-4 py-3.5 text-xs text-zinc-600">
   <div>{g.phone || "-"}</div>
   {g.email && <div>{g.email}</div>}
 </td>
 <td className="px-4 py-3.5 font-mono text-xs">{g._count?.attendances ?? 0}</td>
 <td className="px-4 py-3.5 text-right text-xs font-medium">
 <div className="inline-flex items-center gap-3">
 <button
 type="button"
 onClick={() => startEditGuide(g)}
 className="inline-flex items-center rounded border border-zinc-300 px-2.5 py-1 text-[11px] font-mono font-medium hover:bg-zinc-100"
 >
 Edit
 </button>
 <button
 type="button"
 onClick={() => void handleDeleteGuide(g.id, g.fullName)}
 className="inline-flex items-center rounded border border-red-200 px-2.5 py-1 text-[11px] font-mono font-medium text-red-600 hover:bg-red-50"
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
 <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
 <div
 className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
 onClick={() => setDrawerOpen(false)}
 />
 <div
 role="dialog"
 aria-modal="true"
 className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-zinc-200 bg-white p-6 text-zinc-900 shadow-2xl space-y-4"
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
 aria-label="Close modal"
 className="h-8 w-8 flex items-center justify-center rounded-md border border-zinc-300 bg-white text-sm font-medium text-zinc-700 hover:bg-zinc-100"
 >
 &times;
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
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Student Code
 </label>
 <input
 value={studentForm.uniqueCode}
 onChange={(e) =>
 setStudentForm({ ...studentForm, uniqueCode: e.target.value })
 }
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Email
 </label>
 <input
 type="email"
 value={studentForm.email}
 onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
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
              className={inputClass}
            />
          </div>
          <div>
            <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
              Linked Guardian
            </label>
            <select
              value={studentForm.parentId}
              onChange={(e) => {
                const pid = e.target.value;
                const matchedParent = parents.find((p) => p.id === pid);
                setStudentForm((prev) => ({
                  ...prev,
                  parentId: pid,
                  guardianContact: matchedParent?.phone || matchedParent?.name || prev.guardianContact,
                }));
              }}
              className={inputClass}
            >
              <option value="">-- Optional / Select Guardian --</option>
              {parents.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.parentCode}){p.phone ? ` · ${p.phone}` : ""}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
              Guardian Contact
            </label>
            <input
              value={studentForm.guardianContact ?? ""}
              onChange={(e) => setStudentForm({ ...studentForm, guardianContact: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
              Campus
            </label>
            <select
              value={studentForm.campusId}
              onChange={(e) => setStudentForm({ ...studentForm, campusId: e.target.value })}
              className={inputClass}
            >
              <option value="">-- Select Campus --</option>
              {campuses.map((cmp) => (
                <option key={cmp.id} value={cmp.id}>
                  {cmp.name} ({cmp.campusCode})
                </option>
              ))}
            </select>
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
              className={inputClass}
            />
          </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Academic Year
 </label>
 <select
 value={studentForm.academicYear}
 onChange={(e) =>
 setStudentForm((prev) => ({
 ...prev,
 academicYear: e.target.value,
 className: "",
 }))
 }
 className={inputClass}
 >
 <option value="">-- Select Academic Year --</option>
 {academicYears.map((y) => (
 <option key={y.id} value={y.label}>
 {y.label}
 </option>
 ))}
 {studentForm.academicYear &&
 !academicYears.some((y) => y.label === studentForm.academicYear) && (
 <option value={studentForm.academicYear}>
 {studentForm.academicYear}
 </option>
 )}
 </select>
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Level
 </label>
 <select
 value={studentForm.levelId}
 onChange={(e) =>
 setStudentForm((prev) => ({
 ...prev,
 levelId: e.target.value,
 className: "",
 }))
 }
 className={inputClass}
 >
 <option value="">-- Select Level --</option>
 {levels
 .filter((l) => Boolean(l.id))
 .map((l) => (
 <option key={l.id} value={l.id}>
 {l.title}
 </option>
 ))}
 </select>
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Class
 </label>
 <select
 value={studentForm.className}
 onChange={(e) =>
 setStudentForm({ ...studentForm, className: e.target.value })
 }
 className={inputClass}
 >
 <option value="">-- Select created class --</option>
 {classes
 .filter((c) => {
 const yr = (studentForm.academicYear || "").trim().toLowerCase();
 if (yr) {
 const cYear = (c.academicYear?.label || "").toLowerCase();
 if (!cYear || (cYear !== yr && !cYear.includes(yr))) return false;
 }
 if (studentForm.levelId) {
 const cLevelId = c.levelId || c.level?.id || "";
 if (cLevelId !== studentForm.levelId) return false;
 }
 return true;
 })
 .map((c) => (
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
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Major
 </label>
 <select
 value={studentForm.majorId}
 onChange={(e) => handleStudentMajorChange(e.target.value)}
 className={inputClass}
 >
 <option value="">-- Optional / No Major --</option>
 {majors
 .filter((m) => {
 if (!studentForm.levelId || showAllStudentOptions) return true;
 if (m.id === studentForm.majorId) return true;
 const mLevelId = m.levelId || m.level?.id || "";
 return !mLevelId || mLevelId === studentForm.levelId;
 })
 .map((m) => (
 <option key={m.id} value={m.id}>
 {m.title} ({m.majorCode})
 </option>
 ))}
 </select>
 </div>
 <div>
 <div className="flex items-center justify-between mb-1.5">
 <label className={`block text-xs font-mono ${mutedTextClass}`}>
 Subjects
 </label>
 <div className="flex items-center gap-2">
 {studentForm.levelId && (
 <button
 type="button"
 onClick={() => setShowAllStudentOptions((prev) => !prev)}
 className="text-[11px] font-mono underline text-zinc-600 hover:text-zinc-900"
 >
 {showAllStudentOptions ? "Filter by level" : "Show all levels"}
 </button>
 )}
 <span className={`text-[11px] font-mono ${mutedTextClass}`}>
 {studentForm.courseIds.length} selected
 </span>
 </div>
 </div>
 {subjects.length === 0 ? (
 <div className="rounded-md border border-dashed border-zinc-300 px-3 py-2 text-xs text-zinc-500">
 No subjects created yet.
 </div>
 ) : (
 <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto rounded-md border border-zinc-200 p-2 bg-zinc-50">
 {subjects
 .filter((sub) => {
 if (!studentForm.levelId || showAllStudentOptions) return true;
 if (studentForm.courseIds.includes(sub.id)) return true;
 const sLevelId = sub.levelId || sub.level?.id || "";
 return !sLevelId || sLevelId === studentForm.levelId;
 })
 .map((sub) => {
 const checked = studentForm.courseIds.includes(sub.id);
 const selectedMajor = majors.find((m) => m.id === studentForm.majorId);
 const inMajor = Boolean(selectedMajor?.courses?.some((c) => c.id === sub.id));
 return (
 <label
 key={sub.id}
 className={`flex items-center justify-between gap-1.5 rounded border px-2 py-1.5 text-xs cursor-pointer transition ${
 checked
 ? "border-zinc-900 bg-zinc-900 text-white"
 : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400"
 }`}
 >
 <span className="flex items-center gap-1.5 min-w-0">
 <input
 type="checkbox"
 checked={checked}
 onChange={() =>
 setStudentForm((prev) => ({
 ...prev,
 courseIds: toggleCourseId(prev.courseIds, sub.id),
 }))
 }
 className="sr-only"
 />
 <span className="truncate font-medium">{sub.title}</span>
 </span>
 {inMajor && (
 <span
 className={`shrink-0 rounded px-1 py-0.5 text-[9px] font-mono uppercase ${
 checked ? "bg-white/20 text-white" : "bg-zinc-100 text-zinc-600"
 }`}
 >
 Major
 </span>
 )}
 </label>
 );
 })}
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
 {saving ? "Saving..." : editingId !== null ? "Save Student" : "+ Create Student"}
 </button>
 </div>
 </form>
 )}

 {activeTab === "classes" && (
          <form onSubmit={editingId !== null ? handleUpdateCohort : handleCreateCohort} className="space-y-5">
            <div className="border-b border-zinc-200 pb-3">
              <h3 className="text-base font-semibold text-zinc-900">
                {editingId !== null ? "Update Academic Class" : "Create Academic Class"}
              </h3>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">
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
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                CLASS LETTER <span className="text-zinc-400">*</span>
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
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                SUB-CLASS NUMBER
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
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                CAMPUS
              </label>
              <select
                value={cohortForm.campusId}
                onChange={(e) => {
                  const cid = e.target.value;
                  const cmp = campuses.find((c) => c.id === cid);
                  setCohortForm({
                    ...cohortForm,
                    campusId: cid,
                    room: cmp?.name || cohortForm.room,
                  });
                }}
                className={inputClass}
              >
                <option value="">-- Select Campus --</option>
                {campuses.map((cmp) => (
                  <option key={cmp.id} value={cmp.id}>
                    {cmp.name} ({cmp.campusCode})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 text-xs">
              <span className="font-medium text-zinc-500">
                RESULTING IDENTIFIER:
              </span>
              <span className="border-l border-zinc-300 pl-3 font-medium text-zinc-700">
                {resultingIdentifier || "?"}
              </span>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-zinc-200">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setEditingId(null);
                }}
                className="border border-zinc-300 bg-transparent px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
              >
                CANCEL
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-zinc-800 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-700 disabled:opacity-50"
              >
                {saving
                  ? "SAVING..."
                  : editingId !== null
                    ? "UPDATE CLASS"
                    : "CREATE CLASS"}
              </button>
            </div>
          </form>
 )}

 {activeTab === "levels" && (
 <form onSubmit={(e) => void submitLevel(e, editingId !== null)} className="space-y-4">
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Level Title *
 </label>
 <input
 required
 placeholder="e.g. IGCSE O Level"
 value={levelForm.title}
 onChange={(e) => setLevelForm({ ...levelForm, title: e.target.value })}
 className={inputClass}
 />
 </div>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Level Code
 </label>
 <input
 placeholder="e.g. LVL-IGCSE"
 value={levelForm.levelCode}
 onChange={(e) => setLevelForm({ ...levelForm, levelCode: e.target.value })}
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Sort Order
 </label>
 <input
 type="number"
 value={levelForm.sortOrder}
 onChange={(e) => setLevelForm({ ...levelForm, sortOrder: e.target.value })}
 className={inputClass}
 />
 </div>
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Stage (Optional)
 </label>
 <input
 placeholder="e.g. Secondary, Sixth Form"
 value={levelForm.stage}
 onChange={(e) => setLevelForm({ ...levelForm, stage: e.target.value })}
 className={inputClass}
 />
 </div>
 <button type="submit" disabled={saving} className={`w-full ${primaryBtnClass}`}>
 {saving ? "Saving..." : editingId !== null ? "Update Level" : "Save Level"}
 </button>
 </form>
 )}

 {activeTab === "majors" && (
 <form onSubmit={(e) => void submitMajor(e, editingId !== null)} className="space-y-4">
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Major Title *
 </label>
 <input
 required
 value={majorForm.title}
 onChange={(e) => setMajorForm({ ...majorForm, title: e.target.value })}
 className={inputClass}
 />
 </div>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Major Code
 </label>
 <input
 value={majorForm.majorCode}
 onChange={(e) => setMajorForm({ ...majorForm, majorCode: e.target.value })}
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Description
 </label>
 <input
 value={majorForm.description}
 onChange={(e) => setMajorForm({ ...majorForm, description: e.target.value })}
 className={inputClass}
 />
 </div>
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Level (Optional)
 </label>
 <select
 value={majorForm.levelId}
 onChange={(e) => setMajorForm({ ...majorForm, levelId: e.target.value })}
 className={inputClass}
 >
 <option value="">-- All / Any Level --</option>
 {levels
 .filter((l) => Boolean(l.id))
 .map((l) => (
 <option key={l.id} value={l.id}>
 {l.title}
 </option>
 ))}
 </select>
 </div>
 <div>
 <div className="flex items-center justify-between mb-1.5">
 <label className={`block text-xs font-mono ${mutedTextClass}`}>
 Included Subjects
 </label>
 <span className={`text-[11px] font-mono ${mutedTextClass}`}>
 {majorForm.courseIds.length} selected
 </span>
 </div>
 {subjects.length === 0 ? (
 <div className="rounded-md border border-dashed border-zinc-300 px-3 py-2 text-xs text-zinc-500">
 No subjects created yet.
 </div>
 ) : (
 <div className="grid grid-cols-2 gap-1.5 max-h-44 overflow-y-auto rounded-md border border-zinc-200 p-2 bg-zinc-50">
 {subjects.map((sub) => {
 const checked = majorForm.courseIds.includes(sub.id);
 return (
 <label
 key={sub.id}
 className={`flex items-center justify-between gap-1.5 rounded border px-2 py-1.5 text-xs cursor-pointer transition ${
 checked
 ? "border-zinc-900 bg-zinc-900 text-white"
 : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400"
 }`}
 >
 <input
 type="checkbox"
 checked={checked}
 onChange={() =>
 setMajorForm((prev) => ({
 ...prev,
 courseIds: toggleCourseId(prev.courseIds, sub.id),
 }))
 }
 className="sr-only"
 />
 <span className="truncate font-medium">{sub.title}</span>
 <span
 className={`shrink-0 font-mono text-[10px] ${
 checked ? "text-zinc-300" : "text-zinc-500"
 }`}
 >
 {sub.courseCode}
 </span>
 </label>
 );
 })}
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
 {saving ? "Saving..." : editingId !== null ? "Save Major" : "+ Create Major"}
 </button>
 </div>
 </form>
 )}

 {activeTab === "parents" && (
 <form onSubmit={editingId !== null ? handleUpdateParent : handleCreateParent} className="space-y-4">
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Guardian Name *
 </label>
 <input
 required
 value={parentForm.name}
 onChange={(e) => setParentForm({ ...parentForm, name: e.target.value })}
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Guardian ID
 </label>
 <input
 value={parentForm.parentCode}
 onChange={(e) =>
 setParentForm({ ...parentForm, parentCode: e.target.value })
 }
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Phone
 </label>
 <input
 value={parentForm.phone}
 onChange={(e) => setParentForm({ ...parentForm, phone: e.target.value })}
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Email
 </label>
 <input
 type="email"
 value={parentForm.email}
 onChange={(e) => setParentForm({ ...parentForm, email: e.target.value })}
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
 {saving ? "Saving..." : editingId !== null ? "Save Guardian" : "+ Create Guardian"}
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
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Subject Code
 </label>
 <input
 value={subjectForm.courseCode}
 onChange={(e) =>
 setSubjectForm({ ...subjectForm, courseCode: e.target.value })
 }
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Level (Optional)
 </label>
 <select
 value={subjectForm.levelId}
 onChange={(e) =>
 setSubjectForm({ ...subjectForm, levelId: e.target.value })
 }
 className={inputClass}
 >
 <option value="">-- All / Any Level --</option>
 {levels
 .filter((l) => Boolean(l.id))
 .map((l) => (
 <option key={l.id} value={l.id}>
 {l.title}
 </option>
 ))}
 </select>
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

 {activeTab === "campuses" && (
 <form onSubmit={(e) => void submitCampus(e, editingId !== null)} className="space-y-4">
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Campus Name *
 </label>
 <input
 required
 placeholder="e.g. Shwe Padauk"
 value={campusForm.name}
 onChange={(e) => setCampusForm({ ...campusForm, name: e.target.value })}
 className={inputClass}
 />
 </div>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Campus Code
 </label>
 <input
 placeholder="e.g. CMP-SP"
 value={campusForm.campusCode}
 onChange={(e) => setCampusForm({ ...campusForm, campusCode: e.target.value })}
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Phone
 </label>
 <input
 value={campusForm.phone}
 onChange={(e) => setCampusForm({ ...campusForm, phone: e.target.value })}
 className={inputClass}
 />
 </div>
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Address
 </label>
 <input
 value={campusForm.address}
 onChange={(e) => setCampusForm({ ...campusForm, address: e.target.value })}
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Notes
 </label>
 <input
 value={campusForm.notes}
 onChange={(e) => setCampusForm({ ...campusForm, notes: e.target.value })}
 className={inputClass}
 />
 </div>
 <button type="submit" disabled={saving} className={`w-full ${primaryBtnClass}`}>
 {saving ? "Saving..." : editingId !== null ? "Update Campus" : "Save Campus"}
 </button>
 </form>
 )}

 {activeTab === "guides" && (
 <form onSubmit={(e) => void submitGuide(e, editingId !== null)} className="space-y-4">
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Guide Full Name *
 </label>
 <input
 required
 value={guideForm.fullName}
 onChange={(e) => setGuideForm({ ...guideForm, fullName: e.target.value })}
 className={inputClass}
 />
 </div>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Guide Code
 </label>
 <input
 placeholder="e.g. GDE-001"
 value={guideForm.guideCode}
 onChange={(e) => setGuideForm({ ...guideForm, guideCode: e.target.value })}
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Campus
 </label>
 <select
 value={guideForm.campusId}
 onChange={(e) => setGuideForm({ ...guideForm, campusId: e.target.value })}
 className={inputClass}
 >
 <option value="">-- Select Campus --</option>
 {campuses.map((cmp) => (
 <option key={cmp.id} value={cmp.id}>
 {cmp.name}
 </option>
 ))}
 </select>
 </div>
 </div>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Phone
 </label>
 <input
 value={guideForm.phone}
 onChange={(e) => setGuideForm({ ...guideForm, phone: e.target.value })}
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Email
 </label>
 <input
 type="email"
 value={guideForm.email}
 onChange={(e) => setGuideForm({ ...guideForm, email: e.target.value })}
 className={inputClass}
 />
 </div>
 </div>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Specialty / Role
 </label>
 <input
 value={guideForm.specialty}
 onChange={(e) => setGuideForm({ ...guideForm, specialty: e.target.value })}
 className={inputClass}
 />
 </div>
 <div>
 <label className={`block text-xs font-mono mb-1 ${mutedTextClass}`}>
 Hourly Rate (MMK)
 </label>
 <input
 type="number"
 min={0}
 value={guideForm.hourlyRate}
 onChange={(e) => setGuideForm({ ...guideForm, hourlyRate: e.target.value })}
 className={inputClass}
 />
 </div>
 </div>
 <button type="submit" disabled={saving} className={`w-full ${primaryBtnClass}`}>
 {saving ? "Saving..." : editingId !== null ? "Update Guide" : "Save Guide"}
 </button>
 </form>
 )}
 </div>
 </div>
 )}
 {qrModal && (
 <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
 <div
 className={`w-full max-w-sm rounded-xl border p-6 shadow-2xl space-y-4 ${
 "bg-white text-zinc-900 border-zinc-200"
 }`}
 >
 <div className="flex items-center justify-between border-b border-zinc-200/60 pb-3">
 <div>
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

 {promoteOpen && (
   <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
     <form
       onSubmit={handlePromoteStudents}
       className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl space-y-4"
     >
       <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
         <div>
           <h3 className="text-base font-bold text-zinc-900">Promote Students</h3>
           <p className="text-xs text-zinc-500">
             Creates a new year enrollment while preserving previous academic year history.
           </p>
         </div>
         <button
           type="button"
           onClick={() => setPromoteOpen(false)}
           className="rounded border border-zinc-300 px-2.5 py-1 text-xs text-zinc-700 hover:bg-zinc-100"
         >
           ✕
         </button>
       </div>

       <div className="grid gap-3 sm:grid-cols-2">
         <div>
           <label className="mb-1 block text-xs font-medium text-zinc-600">
             Target Academic Year *
           </label>
           <select
             required
             value={promoteForm.targetAcademicYearId}
             onChange={(e) =>
               setPromoteForm({ ...promoteForm, targetAcademicYearId: e.target.value })
             }
             className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
           >
             <option value="">-- Select Year --</option>
             {academicYears.map((y) => (
               <option key={y.id} value={y.id}>
                 {y.label}
               </option>
             ))}
           </select>
         </div>
         <div>
           <label className="mb-1 block text-xs font-medium text-zinc-600">
             Target Class (Optional)
           </label>
           <select
             value={promoteForm.targetClassId}
             onChange={(e) =>
               setPromoteForm({ ...promoteForm, targetClassId: e.target.value })
             }
             className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
           >
             <option value="">Keep current class</option>
             {classes.map((c) => (
               <option key={c.id} value={c.id}>
                 {c.title}
               </option>
             ))}
           </select>
         </div>
         <div>
           <label className="mb-1 block text-xs font-medium text-zinc-600">
             Target Campus (Optional)
           </label>
           <select
             value={promoteForm.targetCampusId}
             onChange={(e) =>
               setPromoteForm({ ...promoteForm, targetCampusId: e.target.value })
             }
             className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
           >
             <option value="">Keep current campus</option>
             {campuses.map((c) => (
               <option key={c.id} value={c.id}>
                 {c.name}
               </option>
             ))}
           </select>
         </div>
         <div>
           <label className="mb-1 block text-xs font-medium text-zinc-600">Note</label>
           <input
             value={promoteForm.notes}
             onChange={(e) => setPromoteForm({ ...promoteForm, notes: e.target.value })}
             placeholder="e.g. Promoted for 2027-2028"
             className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900"
           />
         </div>
       </div>

       <div>
         <div className="mb-1.5 flex items-center justify-between text-xs">
           <span className="font-semibold text-zinc-700">
             Students Selected ({promoteIds.length})
           </span>
           <button
             type="button"
             onClick={() => {
               const activeIds = filteredStudentsList.filter((s) => !s.isFrozen).map((s) => s.id);
               setPromoteIds(promoteIds.length === activeIds.length ? [] : activeIds);
             }}
             className="text-zinc-600 underline hover:text-zinc-900"
           >
             Toggle All
           </button>
         </div>
         <div className="max-h-48 overflow-y-auto rounded-lg border border-zinc-200 divide-y divide-zinc-100">
           {filteredStudentsList
             .filter((s) => !s.isFrozen)
             .map((s) => {
               const checked = promoteIds.includes(s.id);
               return (
                 <label
                   key={s.id}
                   className="flex items-center justify-between px-3 py-2 text-xs hover:bg-zinc-50 cursor-pointer"
                 >
                   <span className="flex items-center gap-2">
                     <input
                       type="checkbox"
                       checked={checked}
                       onChange={() =>
                         setPromoteIds((prev) =>
                           checked ? prev.filter((id) => id !== s.id) : [...prev, s.id],
                         )
                       }
                     />
                     <span className="font-medium text-zinc-900">{s.name}</span>
                     <span className="font-mono text-zinc-400">{s.uniqueCode}</span>
                   </span>
                   <span className="text-zinc-500">{s.className || "-"}</span>
                 </label>
               );
             })}
         </div>
       </div>

       <div className="flex justify-end gap-2 border-t border-zinc-200 pt-3">
         <button
           type="button"
           onClick={() => setPromoteOpen(false)}
           className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
         >
           Cancel
         </button>
         <button
           type="submit"
           disabled={saving || promoteIds.length === 0}
           className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-black disabled:opacity-50"
         >
           {saving ? "Promoting..." : `Promote (${promoteIds.length})`}
         </button>
       </div>
     </form>
   </div>
 )}

 </div>
 </AdminShell>
  );
}


