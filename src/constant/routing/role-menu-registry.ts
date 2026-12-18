export type StaffRoleCode =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "STUDENT_SERVICE_ADMIN"
  | "ACADEMIC_ADMIN"
  | "FINANCE_ADMIN"
  | "RECEPTION"
  | "GATE_KIOSK"
  | "TEACHER"
  | "STAFF";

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

const FULL_ADMIN_ROLES: readonly StaffRoleCode[] = ["SUPER_ADMIN", "ADMIN"];

export const CORE_MENU_REGISTRY: readonly NavMenuItem[] = [
  {
    href: "/",
    label: "Admin Hub",
    icon: "hub",
    appGroup: "overview",
    allowedRoles: [
      "SUPER_ADMIN",
      "ADMIN",
      "STUDENT_SERVICE_ADMIN",
      "ACADEMIC_ADMIN",
      "FINANCE_ADMIN",
      "STAFF",
    ],
  },
  // ---- 1. Student Service App ----
  {
    href: "/student-service/students",
    label: "Student Information",
    icon: "directory",
    appGroup: "student-service",
    allowedRoles: [
      ...FULL_ADMIN_ROLES,
      "STUDENT_SERVICE_ADMIN",
      "ACADEMIC_ADMIN",
      "FINANCE_ADMIN",
    ],
  },
  {
    href: "/student-service/directory",
    label: "Directory",
    icon: "directory",
    appGroup: "student-service",
    allowedRoles: [
      ...FULL_ADMIN_ROLES,
      "STUDENT_SERVICE_ADMIN",
      "ACADEMIC_ADMIN",
      "FINANCE_ADMIN",
    ],
  },
  {
    href: "/student-service/student-attendance",
    label: "Student Attendance",
    icon: "attendance",
    appGroup: "student-service",
    allowedRoles: [...FULL_ADMIN_ROLES, "STUDENT_SERVICE_ADMIN"],
  },
  {
    href: "/student-service/teacher-attendance",
    label: "Teacher Attendance",
    icon: "teacher-attendance",
    appGroup: "student-service",
    allowedRoles: [...FULL_ADMIN_ROLES, "STUDENT_SERVICE_ADMIN", "ACADEMIC_ADMIN"],
  },
  {
    href: "/student-service/guide-attendance",
    label: "Guide Attendance",
    icon: "teacher-attendance",
    appGroup: "student-service",
    allowedRoles: [...FULL_ADMIN_ROLES, "STUDENT_SERVICE_ADMIN", "ACADEMIC_ADMIN"],
  },
  {
    href: "/student-service/teaching-hours",
    label: "Teaching Hours",
    icon: "teacher-attendance",
    appGroup: "student-service",
    allowedRoles: [
      ...FULL_ADMIN_ROLES,
      "STUDENT_SERVICE_ADMIN",
      "ACADEMIC_ADMIN",
      "FINANCE_ADMIN",
    ],
  },
  {
    href: "/student-service/frozen-students",
    label: "Frozen Students",
    icon: "snowflake",
    appGroup: "student-service",
    allowedRoles: [...FULL_ADMIN_ROLES, "STUDENT_SERVICE_ADMIN"],
  },
  {
    href: "/student-service/communications",
    label: "Notices & Events",
    icon: "megaphone",
    appGroup: "student-service",
    allowedRoles: [...FULL_ADMIN_ROLES, "STUDENT_SERVICE_ADMIN"],
  },
  {
    href: "/student-service/check-in",
    label: "Gate Check-In",
    icon: "qr",
    appGroup: "student-service",
    allowedRoles: [...FULL_ADMIN_ROLES, "STUDENT_SERVICE_ADMIN"],
  },
  // ---- 2. Academic App ----
  {
    href: "/academic/calendar",
    label: "Academic Calendar",
    icon: "calendar",
    appGroup: "academic",
    allowedRoles: [...FULL_ADMIN_ROLES, "ACADEMIC_ADMIN"],
  },
  {
    href: "/academic/years",
    label: "Academic Years",
    icon: "calendar",
    appGroup: "academic",
    allowedRoles: [...FULL_ADMIN_ROLES, "ACADEMIC_ADMIN"],
  },
  {
    href: "/academic/schedules",
    label: "Schedules",
    icon: "schedule",
    appGroup: "academic",
    allowedRoles: [...FULL_ADMIN_ROLES, "ACADEMIC_ADMIN"],
  },
  {
    href: "/academic/teacher-timetable",
    label: "Teacher Timetable",
    icon: "schedule",
    appGroup: "academic",
    allowedRoles: [...FULL_ADMIN_ROLES, "ACADEMIC_ADMIN"],
  },
  {
    href: "/academic/teachers",
    label: "Teachers",
    icon: "teachers",
    appGroup: "academic",
    allowedRoles: [...FULL_ADMIN_ROLES, "ACADEMIC_ADMIN"],
  },
  {
    href: "/academic/grading",
    label: "Exams & Grades",
    icon: "attendance",
    appGroup: "academic",
    allowedRoles: [...FULL_ADMIN_ROLES, "ACADEMIC_ADMIN"],
  },
  // ---- 3. Finance App ----
  {
    href: "/finance",
    label: "Finance",
    icon: "payroll",
    appGroup: "finance",
    allowedRoles: [...FULL_ADMIN_ROLES, "FINANCE_ADMIN"],
  },
  // ---- Founder / Governance ----
  {
    href: "/data-imports",
    label: "Data Imports",
    icon: "directory",
    appGroup: "governance",
    allowedRoles: ["SUPER_ADMIN", "ADMIN", "ACADEMIC_ADMIN", "STUDENT_SERVICE_ADMIN"],
  },
  {
    href: "/staff-accounts",
    label: "Staff Accounts",
    icon: "shield",
    appGroup: "governance",
    allowedRoles: ["SUPER_ADMIN"],
  },
  {
    href: "/people/audit-log",
    label: "Audit Log",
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
  return r === "SUPER_ADMIN" || r === "ADMIN" || r === "FINANCE_ADMIN";
}

export function canAccessGateCheckIn(rawRole?: string | null): boolean {
  const r = (rawRole || "").trim().toUpperCase();
  return (
    r === "SUPER_ADMIN" ||
    r === "ADMIN" ||
    r === "STUDENT_SERVICE_ADMIN" ||
    r === "GATE_KIOSK" ||
    r === "RECEPTION"
  );
}
