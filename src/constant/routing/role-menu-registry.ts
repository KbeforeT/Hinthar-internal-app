export type StaffRoleCode =
  | "SUPER_ADMIN"
  | "STUDENT_SERVICE"
  | "ACADEMIC"
  | "FINANCE"
  | "TEACHER"
  | "STUDENT"
  | "PARENT";

export type CoreNavIcon =
  | "hub"
  | "directory"
  | "snowflake"
  | "schedule"
  | "teachers"
  | "attendance"
  | "teacher-attendance"
  | "payroll"
  | "calendar"
  | "megaphone"
  | "shield"
  | "qr";

export type AppGroupKey =
  | "overview"
  | "student-service"
  | "academic"
  | "finance"
  | "governance";

export interface AppGroupMeta {
  key: AppGroupKey;
  label: string;
  hubHref?: string;
}

export const APP_GROUP_ORDER: readonly AppGroupMeta[] = [
  { key: "overview", label: "School Overview", hubHref: "/" },
  { key: "student-service", label: "Student Service App", hubHref: "/student-service" },
  { key: "academic", label: "Academic App", hubHref: "/academic" },
  { key: "finance", label: "Finance App", hubHref: "/finance" },
  { key: "governance", label: "Founder & Governance" },
] as const;

export interface NavMenuItem {
  href: string;
  label: string;
  icon: CoreNavIcon;
  appGroup: AppGroupKey;
  allowedRoles: readonly StaffRoleCode[];
}

const FULL_ADMIN_ROLES: readonly StaffRoleCode[] = ["SUPER_ADMIN"];
const SS_ROLES: readonly StaffRoleCode[] = ["STUDENT_SERVICE"];
const AC_ROLES: readonly StaffRoleCode[] = ["ACADEMIC"];
const FN_ROLES: readonly StaffRoleCode[] = ["FINANCE"];

export const PLANNED_FEATURES = [
  { label: "Guide Attendance", status: "Planned" },
  { label: "Frozen Students", status: "Planned" },
  { label: "Notices & Events", status: "Planned" },
  { label: "Data Imports", status: "Planned" },
  { label: "Invoices", status: "Planned" },
  { label: "Expenses", status: "Planned" },
] as const;

export const CORE_MENU_REGISTRY: readonly NavMenuItem[] = [
  {
    href: "/",
    label: "Admin Hub",
    icon: "hub",
    appGroup: "overview",
    allowedRoles: [...FULL_ADMIN_ROLES, ...SS_ROLES, ...AC_ROLES, ...FN_ROLES, "TEACHER"],
  },
  // ---- 1. Student Service App (v1 workflow, v2 roles) ----
  {
    href: "/student-service/students",
    label: "Students & Enrollments",
    icon: "directory",
    appGroup: "student-service",
    allowedRoles: [...FULL_ADMIN_ROLES, ...SS_ROLES, ...AC_ROLES, ...FN_ROLES],
  },
  {
    href: "/student-service/directory",
    label: "Directory & Parents",
    icon: "directory",
    appGroup: "student-service",
    allowedRoles: [...FULL_ADMIN_ROLES, ...SS_ROLES, ...AC_ROLES, ...FN_ROLES],
  },
  {
    href: "/student-service/student-attendance",
    label: "Student Attendance",
    icon: "attendance",
    appGroup: "student-service",
    allowedRoles: [...FULL_ADMIN_ROLES, ...SS_ROLES],
  },
  {
    href: "/student-service/teacher-attendance",
    label: "Teacher Attendance",
    icon: "teacher-attendance",
    appGroup: "student-service",
    allowedRoles: [...FULL_ADMIN_ROLES, ...SS_ROLES, ...AC_ROLES],
  },
  {
    href: "/student-service/teaching-hours",
    label: "Teaching Hours",
    icon: "teacher-attendance",
    appGroup: "student-service",
    allowedRoles: [...FULL_ADMIN_ROLES, ...SS_ROLES, ...AC_ROLES, ...FN_ROLES],
  },
  {
    href: "/student-service/check-in",
    label: "QR Check-In",
    icon: "qr",
    appGroup: "student-service",
    allowedRoles: [...FULL_ADMIN_ROLES, ...SS_ROLES],
  },
  {
    href: "/student-service/admissions",
    label: "Admissions & Enrollment",
    icon: "directory",
    appGroup: "student-service",
    allowedRoles: [...FULL_ADMIN_ROLES, ...SS_ROLES],
  },
  // ---- 2. Academic App (v2 table names) ----
  {
    href: "/academic/calendar",
    label: "Academic Calendar",
    icon: "calendar",
    appGroup: "academic",
    allowedRoles: [...FULL_ADMIN_ROLES, ...AC_ROLES],
  },
  {
    href: "/academic/years",
    label: "Batches & Levels",
    icon: "calendar",
    appGroup: "academic",
    allowedRoles: [...FULL_ADMIN_ROLES, ...AC_ROLES],
  },
  {
    href: "/academic/schedules",
    label: "Schedules & ClassRooms",
    icon: "schedule",
    appGroup: "academic",
    allowedRoles: [...FULL_ADMIN_ROLES, ...AC_ROLES],
  },
  {
    href: "/academic/teacher-timetable",
    label: "Teacher Timetable",
    icon: "schedule",
    appGroup: "academic",
    allowedRoles: [...FULL_ADMIN_ROLES, ...AC_ROLES],
  },
  {
    href: "/academic/teachers",
    label: "Teachers & Subjects",
    icon: "teachers",
    appGroup: "academic",
    allowedRoles: [...FULL_ADMIN_ROLES, ...AC_ROLES],
  },
  {
    href: "/academic/grading",
    label: "Exam Timetable & Marks",
    icon: "attendance",
    appGroup: "academic",
    allowedRoles: [...FULL_ADMIN_ROLES, ...AC_ROLES, "TEACHER"],
  },
  {
    href: "/teacher-students",
    label: "My Students",
    icon: "directory",
    appGroup: "academic",
    allowedRoles: [...FULL_ADMIN_ROLES, ...AC_ROLES, "TEACHER"],
  },
  {
    href: "/academic/admissions",
    label: "Admissions & Quizzes",
    icon: "directory",
    appGroup: "academic",
    allowedRoles: [...FULL_ADMIN_ROLES, ...AC_ROLES],
  },
  // ---- 3. Finance App ----
  {
    href: "/finance",
    label: "Finance & Payment",
    icon: "payroll",
    appGroup: "finance",
    allowedRoles: [...FULL_ADMIN_ROLES, ...FN_ROLES],
  },
  // ---- Founder / Governance ----
  {
    href: "/staff-accounts",
    label: "Staff Accounts",
    icon: "shield",
    appGroup: "governance",
    allowedRoles: ["SUPER_ADMIN"],
  },
  {
    href: "/people/audit-log",
    label: "Action Log",
    icon: "shield",
    appGroup: "governance",
    allowedRoles: ["SUPER_ADMIN"],
  },
] as const;

export const FINANCE_SUBMODULES = [{ href: "/finance/payroll", label: "Payroll" }] as const;

export const CHECKIN_SUBMODULES = [
  { href: "/terminal", label: "Scanner" },
  { href: "/pending", label: "Pending" },
] as const;

/**
 * Fail-closed role menu lookup. Unknown or empty roles return zero modules.
 */
export function getVisibleModulesForRole(rawRole?: string | null): NavMenuItem[] {
  const normalized = (rawRole || "").trim().toUpperCase() as StaffRoleCode;
  if (!normalized) return [];
  return CORE_MENU_REGISTRY.filter((item) => item.allowedRoles.includes(normalized));
}

export function getGroupedVisibleModulesForRole(rawRole?: string | null): Array<{
  key: AppGroupKey;
  label: string;
  hubHref?: string;
  items: NavMenuItem[];
}> {
  const items = getVisibleModulesForRole(rawRole);
  return APP_GROUP_ORDER.map((group) => ({
    key: group.key,
    label: group.label,
    hubHref: group.hubHref,
    items: items.filter((item) => item.appGroup === group.key),
  })).filter((group) => group.items.length > 0);
}

export function canAccessFinanceSubmenu(rawRole?: string | null): boolean {
  const r = (rawRole || "").trim().toUpperCase();
  return r === "SUPER_ADMIN" || r === "FINANCE";
}

export function canAccessGateCheckIn(rawRole?: string | null): boolean {
  const r = (rawRole || "").trim().toUpperCase();
  return r === "SUPER_ADMIN" || r === "STUDENT_SERVICE";
}
