"use client";

import React, { useEffect, useState, useMemo } from "react";
import QRCode from "qrcode";
import { AdminShell } from "@/components/AdminShell";
import { ImportDrawer } from "@/components/ImportDrawer";
import { useAuth } from "@/components/AuthProvider";
import { CoverCard, type CoverPresetId } from "@/components/CoverCard";
import { useBrowserSyncStore } from "@/components/BrowserSyncStoreProvider";
import {
  levelPrefix,
  matchesLevelFilter,
  resolveStudentLevelTitle,
  type CampusItem,
  type ClassItem,
  type GuideItem,
  type LevelOption,
  type MajorItem,
  type ParentItem,
  type PromoteFormState,
  type QrModalState,
  type StudentItem,
  type SubjectItem,
  type TabKey,
} from "@/features/academic-setup/types";
import { QrPreviewModal } from "@/features/academic-setup/components/QrPreviewModal";
import { PromoteStudentsModal } from "@/features/academic-setup/components/PromoteStudentsModal";
import {
  FreezeStudentModal,
  type FreezeFormState,
} from "@/features/academic-setup/components/FreezeStudentModal";
import {
  InactiveStudentModal,
  type InactiveFormPayload,
} from "@/features/academic-setup/components/InactiveStudentModal";
import { StudentsTable } from "@/features/academic-setup/components/tables/StudentsTable";
import { ClassesTable } from "@/features/academic-setup/components/tables/ClassesTable";
import { LevelsTable } from "@/features/academic-setup/components/tables/LevelsTable";
import { MajorsTable } from "@/features/academic-setup/components/tables/MajorsTable";
import { ParentsTable } from "@/features/academic-setup/components/tables/ParentsTable";
import { SubjectsTable } from "@/features/academic-setup/components/tables/SubjectsTable";
import { CampusesTable } from "@/features/academic-setup/components/tables/CampusesTable";
import { GuidesTable } from "@/features/academic-setup/components/tables/GuidesTable";
import { StudentForm } from "@/features/academic-setup/components/forms/StudentForm";
import { ClassForm } from "@/features/academic-setup/components/forms/ClassForm";
import { LevelForm } from "@/features/academic-setup/components/forms/LevelForm";
import { MajorForm } from "@/features/academic-setup/components/forms/MajorForm";
import { ParentForm } from "@/features/academic-setup/components/forms/ParentForm";
import { SubjectForm } from "@/features/academic-setup/components/forms/SubjectForm";
import { CampusForm } from "@/features/academic-setup/components/forms/CampusForm";
import { GuideForm } from "@/features/academic-setup/components/forms/GuideForm";

export default function AcademicSetupPage() {
  const { user } = useAuth();
  const [bulkImportTarget, setBulkImportTarget] = useState<null | {
    mode: "years" | "classes" | "courses" | "students";
    endpoint: string;
    title: string;
  }>(null);
  const canManageInactive =
    user?.role === "ADMIN" || user?.role === "SUPER_ADMIN";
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
  const [freezeTarget, setFreezeTarget] = useState<StudentItem | null>(null);
  const [inactiveTarget, setInactiveTarget] = useState<{
    student: StudentItem;
    mode: "deactivate" | "reactivate";
  } | null>(null);

  const [students, setStudents] = useState<StudentItem[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [majors, setMajors] = useState<MajorItem[]>([]);
  const [levels, setLevels] = useState<LevelOption[]>([]);
  const [academicYears, setAcademicYears] = useState<{ id: string; label: string }[]>([]);
  const [parents, setParents] = useState<ParentItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [campuses, setCampuses] = useState<CampusItem[]>([]);
  const [guides, setGuides] = useState<GuideItem[]>([]);
  const [showFrozenStudents, setShowFrozenStudents] = useState(false);
  const [showInactiveStudents, setShowInactiveStudents] = useState(false);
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
 address: "",
 remark: "",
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
 selectedLevelKey: "",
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
    return levels[0] || { id: "", title: key };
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
    const [studentsRes, yearsRes, levelsRes, classesRes, majorsRes, coursesRes, campusesRes, parentsRes] =
      await Promise.all([
        fetch("/api/students", { cache: "no-store" }),
        fetch("/api/academics/years", { cache: "no-store" }),
        fetch("/api/levels", { cache: "no-store" }),
        fetch("/api/classes", { cache: "no-store" }),
        fetch("/api/majors", { cache: "no-store" }),
        fetch("/api/courses", { cache: "no-store" }),
        fetch("/api/campuses", { cache: "no-store" }),
        fetch("/api/parents", { cache: "no-store" }),
      ]);
    const [studentsData, yearsData, levelsData, classesData, majorsData, coursesData, campusesData, parentsData] =
      await Promise.all([
        studentsRes.json().catch(() => ({})),
        yearsRes.ok ? yearsRes.json().catch(() => []) : [],
        levelsRes.ok ? levelsRes.json().catch(() => []) : [],
        classesRes.ok ? classesRes.json().catch(() => []) : [],
        majorsRes.ok ? majorsRes.json().catch(() => []) : [],
        coursesRes.ok ? coursesRes.json().catch(() => []) : [],
        campusesRes.ok ? campusesRes.json().catch(() => []) : [],
        parentsRes.ok ? parentsRes.json().catch(() => []) : [],
      ]);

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

    const meta =
      !Array.isArray(studentsData) && studentsData && typeof studentsData === "object"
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

    const majorList: MajorItem[] = Array.isArray(majorsData)
      ? majorsData
      : Array.isArray(meta?.majors)
        ? meta.majors
        : [];
    setMajors(majorList);

    const classList: ClassItem[] = Array.isArray(classesData)
      ? classesData
      : Array.isArray(meta?.classes)
        ? meta.classes
        : [];
    setClasses(classList);

    const metaLevels: LevelOption[] = Array.isArray(levelsData)
      ? levelsData
      : Array.isArray(meta?.levels)
        ? meta.levels
        : [];
    setLevels(metaLevels);
    setCohortForm((prev) => {
      if (metaLevels.length === 0) return { ...prev, selectedLevelKey: "" };
      const exists = metaLevels.some((l) => (l.id || l.title) === prev.selectedLevelKey);
      return exists ? prev : { ...prev, selectedLevelKey: metaLevels[0].id || metaLevels[0].title };
    });

    setParents(
      Array.isArray(parentsData) ? parentsData : Array.isArray(meta?.parents) ? meta.parents : [],
    );
    setSubjects(
      Array.isArray(coursesData) ? coursesData : Array.isArray(meta?.courses) ? meta.courses : [],
    );
    setCampuses(
      Array.isArray(campusesData) ? campusesData : Array.isArray(meta?.campuses) ? meta.campuses : [],
    );
    setGuides(Array.isArray(meta?.guides) ? meta.guides : []);
  }

  const syncDirectoryUrl = React.useCallback(
    (
      next: {
        hub: boolean;
        tab: TabKey;
        step: "levels" | "table";
        year: string;
        level: string;
      },
      mode: "push" | "replace" = "push"
    ) => {
      if (typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search);
      if (next.hub) {
        params.delete("tab");
        params.delete("step");
        params.delete("year");
        params.delete("level");
      } else {
        params.set("tab", next.tab);
        if (next.tab === "students" || next.tab === "parents") {
          params.set("step", next.step);
          if (next.year && next.year !== "ALL") {
            params.set("year", next.year);
          } else {
            params.delete("year");
          }
          if (next.step === "table" && next.level && next.level !== "All") {
            params.set("level", next.level);
          } else {
            params.delete("level");
          }
        } else {
          params.delete("step");
          params.delete("year");
          params.delete("level");
        }
      }
      const qs = params.toString();
      const targetUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (targetUrl === currentUrl) return;
      if (mode === "replace") {
        window.history.replaceState(null, "", targetUrl);
      } else {
        window.history.pushState(null, "", targetUrl);
      }
    },
    []
  );

  useEffect(() => {
    const validTabs = new Set<TabKey>([
      "students",
      "levels",
      "classes",
      "majors",
      "parents",
      "subjects",
      "campuses",
      "guides",
    ]);
    const applyUrlState = () => {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab") as TabKey | null;
      if (tabParam && validTabs.has(tabParam)) {
        setSetupHubView(false);
        setActiveTab(tabParam);
        const stepParam = params.get("step") === "table" ? "table" : "levels";
        setListStep(stepParam);
        setSelectedYearFilter(params.get("year") || "ALL");
        setSelectedLevelFilter(params.get("level") || "All");
      } else {
        setSetupHubView(true);
      }
    };

    applyUrlState();
    window.addEventListener("popstate", applyUrlState);

    let syncTimer: ReturnType<typeof setTimeout> | null = null;
    const timer = setTimeout(() => {
      void loadAll();
    }, 0);
    const onSync = (e: Event) => {
      const entity = (e as CustomEvent<{ entity?: string }>).detail?.entity || "";
      if (["students", "classes", "majors", "courses", "parents", "levels"].includes(entity)) {
        if (syncTimer) clearTimeout(syncTimer);
        syncTimer = setTimeout(() => {
          void loadAll();
        }, 350);
      }
    };
    window.addEventListener("hinthar:sync", onSync);
    return () => {
      clearTimeout(timer);
      if (syncTimer) clearTimeout(syncTimer);
      window.removeEventListener("popstate", applyUrlState);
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
    syncDirectoryUrl(
      { hub: false, tab, step: "levels", year: "ALL", level: "All" },
      "push"
    );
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
     address: "",
     remark: "",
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
 address: (studentForm.address ?? "").trim() || undefined,
 remark: (studentForm.remark ?? "").trim() || undefined,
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
 address: "",
 remark: "",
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
 if (!activeLevelObj.id) {
 setError("Please select a configured education level (add one in the Levels tab first).");
 return;
 }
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
    if (nextFrozen) {
      setError("");
      setBanner("");
      setFreezeTarget(s);
      return;
    }
    if (!confirm(`Unfreeze student "${s.name}"? They will return to active attendance and check-in rosters.`)) {
      return;
    }
    await submitFreezeStatus(s, { isFrozen: false });
  }

  async function submitFreezeStatus(
    s: StudentItem,
    payload: { isFrozen: boolean } & Partial<FreezeFormState>
  ) {
    setError("");
    setBanner("");
    setSaving(true);
    try {
      const res = await fetch(`/api/students/${encodeURIComponent(String(s.id))}/freeze`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data?.message || "Could not update student status.");
        return;
      }
      setBanner(
        payload.isFrozen
          ? `Student "${s.name}" marked as left (frozen) for this academic year.`
          : `Student "${s.name}" is active again.`
      );
      setFreezeTarget(null);
      await loadAll();
    } finally {
      setSaving(false);
    }
  }

  async function handleFreezeSubmit(form: FreezeFormState) {
    if (!freezeTarget) return;
    await submitFreezeStatus(freezeTarget, { isFrozen: true, ...form });
  }

  function handleToggleInactiveStudent(s: StudentItem) {
    setError("");
    setBanner("");
    const isInactive = !s.isFrozen && s.accountStatus === "INACTIVE";
    setInactiveTarget({
      student: s,
      mode: isInactive ? "reactivate" : "deactivate",
    });
  }

  async function handleInactiveSubmit(payload: InactiveFormPayload) {
    if (!inactiveTarget) return;
    setError("");
    setBanner("");
    setSaving(true);
    try {
      const res = await fetch(
        `/api/students/${encodeURIComponent(String(inactiveTarget.student.id))}/inactive`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.message || "Could not update Inactive status.");
        return;
      }
      setBanner(
        payload.isInactive
          ? `Student "${inactiveTarget.student.name}" marked as Inactive (left school on ${payload.date}).`
          : `Student "${inactiveTarget.student.name}" reactivated to Active.`,
      );
      setInactiveTarget(null);
      await loadAll();
    } finally {
      setSaving(false);
    }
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
 address: s.address || "",
 remark: s.remark || "",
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
 const levelTitle = c.level?.title || "";
 const prefix = levelPrefix({ id: c.level?.id || "", title: levelTitle });
 const rawTitle = (c.title || "").trim();
 const withoutPrefix = rawTitle.toUpperCase().startsWith(prefix + " ")
 ? rawTitle.slice(prefix.length).trim()
 : rawTitle;
 const match = withoutPrefix.match(/^([A-Za-z])(\d*)$/);
 setCohortForm({
 selectedLevelKey: c.level?.id || levelTitle,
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
 address: (studentForm.address ?? "").trim() || undefined,
 remark: (studentForm.remark ?? "").trim() || undefined,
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

  const surfaceClass = "hinthar-card text-[var(--hinthar-text)]";
  const mutedTextClass = "text-[var(--hinthar-muted)]";
  const inputClass = "w-full rounded-none border border-[var(--hinthar-border)] bg-white px-3 py-2 text-base text-[var(--hinthar-navy)] placeholder:text-[var(--hinthar-muted)]/60 outline-none focus:border-[var(--hinthar-gold)]";
  const primaryBtnClass = "hinthar-btn-primary px-4 py-2 text-xs uppercase tracking-wide disabled:opacity-50";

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

  const inactiveCount = useMemo(
    () =>
      students.filter(
        (s) => !s.isFrozen && s.accountStatus === "INACTIVE",
      ).length,
    [students],
  );

  const filteredStudentsList = students.filter((s) => {
    const isFrozen = Boolean(s.isFrozen || s.accountStatus === "FROZEN");
    const isInactive = !isFrozen && s.accountStatus === "INACTIVE";
    if (!showFrozenStudents && isFrozen) return false;
    if (!showInactiveStudents && isInactive) return false;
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
              <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-4 py-3 text-sm text-red-700 max-w-6xl mx-auto">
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
                      syncDirectoryUrl(
                        {
                          hub: false,
                          tab: activeTab,
                          step: "levels",
                          year: selectedYearFilter,
                          level: "All",
                        },
                        "push"
                      );
                    } else {
                      setSetupHubView(true);
                      syncDirectoryUrl(
                        {
                          hub: true,
                          tab: activeTab,
                          step: "levels",
                          year: "ALL",
                          level: "All",
                        },
                        "push"
                      );
                    }
                  }}
                  aria-label="Back"
                  title="Back"
                  className="hinthar-btn-secondary min-h-[44px] min-w-[44px] text-sm"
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
                    className="hinthar-btn-primary px-4 py-2 text-xs"
                  >
                    + Add {t.label}
                  </button>
                ))}
              {activeTab === "students" && listStep === "table" && (
                <button
                  type="button"
                  onClick={() => {
                    const activeFiltered = filteredStudentsList
                      .filter((s) => !s.isFrozen && s.accountStatus !== "INACTIVE")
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
                  className="hinthar-btn-secondary px-3.5 py-2 text-xs"
                >
                  Promote Students
                </button>
              )}
            </div>
 {error && (
 <div className="rounded-none border border-[var(--hinthar-red)] bg-[var(--hinthar-red-light)] px-4 py-3 text-sm text-red-700">
 {error}
 </div>
 )}
 {banner && (
 <div className="rounded-none border border-[var(--hinthar-green)] bg-[var(--hinthar-green-light)] px-4 py-3 text-sm text-emerald-800">
 {banner}
 </div>
 )}

 {(activeTab === "students" || activeTab === "parents") && listStep === "levels" && (
  <div className="space-y-4">
    {availableYears.length > 0 && (
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setSelectedYearFilter("ALL");
            syncDirectoryUrl(
              {
                hub: false,
                tab: activeTab,
                step: listStep,
                year: "ALL",
                level: selectedLevelFilter,
              },
              "replace"
            );
          }}
          className={`rounded-none px-3 py-1.5 text-xs font-semibold transition ${
            selectedYearFilter === "ALL"
              ? "hinthar-btn-primary"
              : "hinthar-btn-secondary"
          }`}
        >
          All Years
        </button>
        {availableYears.map((yr) => (
          <button
            key={yr}
            type="button"
            onClick={() => {
              setSelectedYearFilter(yr);
              syncDirectoryUrl(
                {
                  hub: false,
                  tab: activeTab,
                  step: listStep,
                  year: yr,
                  level: selectedLevelFilter,
                },
                "replace"
              );
            }}
            className={`rounded-none px-3 py-1.5 text-xs font-semibold transition ${
              selectedYearFilter === yr
                ? "hinthar-btn-primary"
                : "hinthar-btn-secondary"
            }`}
          >
            {yr}
          </button>
        ))}
      </div>
    )}

    <div className="hinthar-card w-full overflow-hidden">
      <div className="flex items-center justify-between border-b border-[var(--hinthar-border)] bg-[var(--hinthar-navy-light)] px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[var(--hinthar-navy)]">
        <span>Education Levels / Year Filter</span>
        <span>{activeTab === "students" ? "Students" : "Guardians"}</span>
      </div>

      <div className="divide-y divide-[var(--hinthar-border)]">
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
                syncDirectoryUrl(
                  {
                    hub: false,
                    tab: activeTab,
                    step: "table",
                    year: selectedYearFilter,
                    level: tab,
                  },
                  "push"
                );
              }}
              className={`flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold transition ${
                active
                  ? "bg-[var(--hinthar-navy)] text-white"
                  : "bg-white text-[var(--hinthar-navy)] hover:bg-[var(--hinthar-gold-light)]/50"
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
   <StudentsTable
     students={filteredStudentsList}
     classes={classes}
     studentSearch={studentSearch}
     showFrozenStudents={showFrozenStudents}
     frozenCount={frozenCount}
     showInactiveStudents={showInactiveStudents}
     inactiveCount={inactiveCount}
     canManageInactive={canManageInactive}
     surfaceClass={surfaceClass}
     mutedTextClass={mutedTextClass}
     onSearchChange={setStudentSearch}
     onToggleShowFrozen={() => setShowFrozenStudents((prev) => !prev)}
     onToggleShowInactive={() => setShowInactiveStudents((prev) => !prev)}
     onViewQr={(s) => void handleViewOrGenerateQr(s, false)}
     onEdit={startEditStudent}
     onToggleFreeze={(s) => void handleToggleFreezeStudent(s)}
     onToggleInactive={handleToggleInactiveStudent}
   />
 )}

 {activeTab === "classes" && (
   <ClassesTable
     classes={classes}
     surfaceClass={surfaceClass}
     mutedTextClass={mutedTextClass}
     onEdit={startEditCohort}
     onDelete={(id, title) => void handleDeleteCohort(id, title)}
   />
 )}

 {activeTab === "levels" && (
   <LevelsTable
     levels={levels}
     surfaceClass={surfaceClass}
     mutedTextClass={mutedTextClass}
     onEdit={startEditLevel}
     onDelete={(id, title) => void handleDeleteLevel(id, title)}
   />
 )}

 {activeTab === "majors" && (
   <MajorsTable
     majors={majors}
     surfaceClass={surfaceClass}
     mutedTextClass={mutedTextClass}
     onEdit={startEditMajor}
     onDelete={(id, title) => void handleDeleteMajor(id, title)}
   />
 )}

 {activeTab === "parents" && listStep === "table" && (
   <ParentsTable
     parents={filteredParentsList}
     surfaceClass={surfaceClass}
     mutedTextClass={mutedTextClass}
     onEdit={startEditParent}
     onDelete={(id) => void handleDeleteParent(id)}
   />
 )}

 {activeTab === "subjects" && (
   <SubjectsTable
     subjects={subjects}
     surfaceClass={surfaceClass}
     mutedTextClass={mutedTextClass}
     onEdit={startEditSubject}
     onDelete={(id, title) => void handleDeleteSubject(id, title)}
   />
 )}

 {activeTab === "campuses" && (
   <CampusesTable
     campuses={campuses}
     surfaceClass={surfaceClass}
     mutedTextClass={mutedTextClass}
     onEdit={startEditCampus}
     onDelete={(id, name) => void handleDeleteCampus(id, name)}
   />
 )}

 {activeTab === "guides" && (
   <GuidesTable
     guides={guides}
     surfaceClass={surfaceClass}
     mutedTextClass={mutedTextClass}
     onEdit={startEditGuide}
     onDelete={(id, fullName) => void handleDeleteGuide(id, fullName)}
   />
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
 className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-none border border-zinc-200 bg-white p-6 text-zinc-900 shadow-2xl space-y-4"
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
 className="h-8 w-8 flex items-center justify-center rounded-none border border-zinc-300 bg-white text-sm font-medium text-zinc-700 hover:bg-zinc-100"
 >
 &times;
 </button>
 </div>

 {activeTab === "students" && (
   <StudentForm
     form={studentForm}
     parents={parents}
     campuses={campuses}
     academicYears={academicYears}
     levels={levels}
     classes={classes}
     majors={majors}
     subjects={subjects}
     showAllOptions={showAllStudentOptions}
     isEditing={editingId !== null}
     saving={saving}
     inputClass={inputClass}
     mutedTextClass={mutedTextClass}
     primaryBtnClass={primaryBtnClass}
     onChange={setStudentForm}
     onMajorChange={handleStudentMajorChange}
     onToggleCourse={(courseId) => setStudentForm((prev) => ({ ...prev, courseIds: toggleCourseId(prev.courseIds, courseId) }))}
     onToggleShowAllOptions={() => setShowAllStudentOptions((prev) => !prev)}
     onCancel={() => setDrawerOpen(false)}
     onSubmit={editingId !== null ? handleUpdateStudent : handleCreateStudent}
   />
 )}

 {activeTab === "classes" && (
   <ClassForm
     form={cohortForm}
     levels={levels}
     campuses={campuses}
     resultingIdentifier={resultingIdentifier}
     isEditing={editingId !== null}
     saving={saving}
     inputClass={inputClass}
     onChange={setCohortForm}
     onCancel={() => { setDrawerOpen(false); setEditingId(null); }}
     onSubmit={editingId !== null ? handleUpdateCohort : handleCreateCohort}
   />
 )}

 {activeTab === "levels" && (
   <LevelForm
     form={levelForm}
     isEditing={editingId !== null}
     saving={saving}
     inputClass={inputClass}
     mutedTextClass={mutedTextClass}
     primaryBtnClass={primaryBtnClass}
     onChange={setLevelForm}
     onSubmit={(e) => void submitLevel(e, editingId !== null)}
   />
 )}

 {activeTab === "majors" && (
   <MajorForm
     form={majorForm}
     levels={levels}
     subjects={subjects}
     isEditing={editingId !== null}
     saving={saving}
     inputClass={inputClass}
     mutedTextClass={mutedTextClass}
     primaryBtnClass={primaryBtnClass}
     onChange={setMajorForm}
     onToggleCourse={(courseId) => setMajorForm((prev) => ({ ...prev, courseIds: toggleCourseId(prev.courseIds, courseId) }))}
     onCancel={() => setDrawerOpen(false)}
     onSubmit={(e) => void submitMajor(e, editingId !== null)}
   />
 )}

 {activeTab === "parents" && (
   <ParentForm
     form={parentForm}
     students={students}
     selectedStudentId={selectedStudentId}
     selectedParentStudents={selectedParentStudents}
     isEditing={editingId !== null}
     saving={saving}
     inputClass={inputClass}
     mutedTextClass={mutedTextClass}
     primaryBtnClass={primaryBtnClass}
     onChange={setParentForm}
     onSelectedStudentIdChange={setSelectedStudentId}
     onAddStudent={addStudentToParent}
     onRemoveStudent={removeStudentFromParent}
     onCancel={() => setDrawerOpen(false)}
     onSubmit={editingId !== null ? handleUpdateParent : handleCreateParent}
   />
 )}

 {activeTab === "subjects" && (
   <SubjectForm
     form={subjectForm}
     levels={levels}
     isEditing={editingId !== null}
     saving={saving}
     inputClass={inputClass}
     mutedTextClass={mutedTextClass}
     primaryBtnClass={primaryBtnClass}
     onChange={setSubjectForm}
     onCancel={() => setDrawerOpen(false)}
     onSubmit={editingId !== null ? handleUpdateSubject : handleCreateSubject}
   />
 )}

 {activeTab === "campuses" && (
   <CampusForm
     form={campusForm}
     isEditing={editingId !== null}
     saving={saving}
     inputClass={inputClass}
     mutedTextClass={mutedTextClass}
     primaryBtnClass={primaryBtnClass}
     onChange={setCampusForm}
     onSubmit={(e) => void submitCampus(e, editingId !== null)}
   />
 )}

 {activeTab === "guides" && (
   <GuideForm
     form={guideForm}
     campuses={campuses}
     isEditing={editingId !== null}
     saving={saving}
     inputClass={inputClass}
     mutedTextClass={mutedTextClass}
     primaryBtnClass={primaryBtnClass}
     onChange={setGuideForm}
     onSubmit={(e) => void submitGuide(e, editingId !== null)}
   />
 )}
 </div>
 </div>
 )}
 {qrModal && (
   <QrPreviewModal
     qrModal={qrModal}
     mutedTextClass={mutedTextClass}
     primaryBtnClass={primaryBtnClass}
     onClose={() => setQrModal(null)}
     onRegenerate={(student) => void handleViewOrGenerateQr(student, true)}
   />
 )}

 {freezeTarget && (
   <FreezeStudentModal
     student={freezeTarget}
     saving={saving}
     onClose={() => setFreezeTarget(null)}
     onSubmit={handleFreezeSubmit}
   />
 )}

 {inactiveTarget && (
   <InactiveStudentModal
     student={inactiveTarget.student}
     mode={inactiveTarget.mode}
     saving={saving}
     onClose={() => setInactiveTarget(null)}
     onSubmit={handleInactiveSubmit}
   />
 )}

 {promoteOpen && (
   <PromoteStudentsModal
     saving={saving}
     promoteForm={promoteForm}
     promoteIds={promoteIds}
     academicYears={academicYears}
     classes={classes}
     campuses={campuses}
     students={filteredStudentsList}
     onClose={() => setPromoteOpen(false)}
     onSubmit={handlePromoteStudents}
     onFormChange={setPromoteForm}
     onPromoteIdsChange={setPromoteIds}
   />
 )}

 {bulkImportTarget && (
   <ImportDrawer
     open={Boolean(bulkImportTarget)}
     kind={
       bulkImportTarget.mode === "years"
         ? "ACADEMIC_YEARS"
         : bulkImportTarget.mode === "classes"
           ? "CLASSES"
           : bulkImportTarget.mode === "courses"
             ? "COURSES"
             : "STUDENTS"
     }
     endpoint={bulkImportTarget.endpoint}
     title={bulkImportTarget.title}
     onClose={() => setBulkImportTarget(null)}
     onImported={() => {
       setBulkImportTarget(null);
       void loadAll();
     }}
   />
 )}

 </div>
 </AdminShell>
  );
}


