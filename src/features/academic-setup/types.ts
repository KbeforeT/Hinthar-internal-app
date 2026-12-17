export type TabKey =
  | "students"
  | "levels"
  | "classes"
  | "majors"
  | "parents"
  | "subjects"
  | "campuses"
  | "guides";

export type CampusItem = {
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

export type GuideItem = {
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

export type SubjectItem = {
  id: string;
  courseCode: string;
  title: string;
  description?: string | null;
  status?: string;
  levelId?: string | null;
  level?: { id: string; title: string } | null;
};

export type MajorItem = {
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

export type LevelOption = {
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

export type ClassItem = {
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

export type StudentItem = {
  id: number;
  uniqueCode: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  remark?: string | null;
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

export type ParentItem = {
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

export type QrModalState = {
  student: StudentItem;
  qrValue: string;
  qrImageUrl?: string;
  loading: boolean;
};

export type PromoteFormState = {
  targetAcademicYearId: string;
  targetClassId: string;
  targetCampusId: string;
  notes: string;
};

export const FALLBACK_LEVELS: LevelOption[] = [
  { id: "", title: "IAL", code: "IAL" },
  { id: "", title: "IGCSE O Level", code: "IGCSE" },
  { id: "", title: "Year 7", code: "Y7" },
  { id: "", title: "Year 8", code: "Y8" },
  { id: "", title: "Year 9", code: "Y9" },
];

export function levelPrefix(lvl: LevelOption): string {
  const raw = (lvl.code || lvl.title || "COH").trim().toUpperCase();
  const match = raw.match(/^[A-Z0-9]+/);
  return match ? match[0] : "COH";
}

export function resolveStudentLevelTitle(
  rawClassName: string | null | undefined,
  classes: ClassItem[],
): string {
  const val = (rawClassName || "").trim();
  if (!val) return "";
  const matched = classes.find((c) => c.title === val || c.classCode === val);
  return (matched?.level?.title || "").trim();
}

export function matchesLevelFilter(
  levelTitle: string,
  className: string | null | undefined,
  tab: string,
): boolean {
  if (tab === "All") return true;
  const target = tab.trim().toLowerCase();
  if (levelTitle.trim().toLowerCase() === target) return true;
  const combined = `${levelTitle} ${className || ""}`.toLowerCase();
  if (target === "igcse" || target === "igcse o level") {
    return (
      !combined.includes("a level") &&
      !combined.includes("ial") &&
      (combined.includes("igcse") || combined.includes("o level"))
    );
  }
  if (target === "ial" || target === "a level") {
    return combined.includes("a level") || combined.includes("ial");
  }
  return combined.includes(target);
}
