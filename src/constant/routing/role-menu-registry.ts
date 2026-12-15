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
  | "shield";

export interface NavMenuItem {
  href: string;
  label: string;
  icon: CoreNavIcon;
  allowedRoles: readonly StaffRoleCode[];
}

const FULL_ADMIN_ROLES: readonly StaffRoleCode[] = ["SUPER_ADMIN", "ADMIN"];

export const CORE_MENU_REGISTRY: readonly NavMenuItem[] = [
  {
    href: "/",
    label: "Admin Hub",
    icon: "hub",
    allowedRoles: [
      "SUPER_ADMIN",
      "ADMIN",
      "STUDENT_SERVICE_ADMIN",
      "ACADEMIC_ADMIN",
      "FINANCE_ADMIN",
      "STAFF",
    ],
  },
  {
    href: "/academic-setup",
    label: "Directory",
    icon: "directory",
    allowedRoles: [
      ...FULL_ADMIN_ROLES,
      "STUDENT_SERVICE_ADMIN",
      "ACADEMIC_ADMIN",
      "FINANCE_ADMIN",
    ],
  },
  {
    href: "/frozen-students",
    label: "Frozen Students",
    icon: "snowflake",
    allowedRoles: [...FULL_ADMIN_ROLES, "STUDENT_SERVICE_ADMIN"],
  },
  {
    href: "/schedule",
    label: "Schedules",
    icon: "schedule",
    allowedRoles: [...FULL_ADMIN_ROLES, "ACADEMIC_ADMIN"],
  },
  {
    href: "/teachers",
    label: "Teachers",
    icon: "teachers",
    allowedRoles: [...FULL_ADMIN_ROLES, "ACADEMIC_ADMIN"],
  },
  {
    href: "/attendance",
    label: "Student Attendance",
    icon: "attendance",
    allowedRoles: [...FULL_ADMIN_ROLES, "STUDENT_SERVICE_ADMIN"],
  },
  {
    href: "/teacher-attendance",
    label: "Teacher Attendance",
    icon: "teacher-attendance",
    allowedRoles: [...FULL_ADMIN_ROLES, "ACADEMIC_ADMIN"],
  },
  {
    href: "/guide-attendance",
    label: "Guide Attendance",
    icon: "teacher-attendance",
    allowedRoles: [...FULL_ADMIN_ROLES, "ACADEMIC_ADMIN"],
  },
  {
    href: "/finance",
    label: "Finance",
    icon: "payroll",
    allowedRoles: [...FULL_ADMIN_ROLES, "FINANCE_ADMIN"],
  },
  {
    href: "/grading",
    label: "Exams & Grades",
    icon: "attendance",
    allowedRoles: [...FULL_ADMIN_ROLES, "ACADEMIC_ADMIN"],
  },
  {
    href: "/academic-year",
    label: "Academic Calendar",
    icon: "calendar",
    allowedRoles: [...FULL_ADMIN_ROLES, "ACADEMIC_ADMIN"],
  },
  {
    href: "/communications",
    label: "Notices & Events",
    icon: "megaphone",
    allowedRoles: [...FULL_ADMIN_ROLES, "STUDENT_SERVICE_ADMIN"],
  },
  {
    href: "/staff-accounts",
    label: "Staff Accounts",
    icon: "shield",
    allowedRoles: ["SUPER_ADMIN"],
  },
] as const;

export const FINANCE_SUBMODULES = [{ href: "/payroll", label: "Payroll" }] as const;

/**
 * Fail-closed role menu lookup. Unknown or empty roles return zero modules.
 */
export function getVisibleModulesForRole(rawRole?: string | null): NavMenuItem[] {
  const normalized = (rawRole || "").trim().toUpperCase() as StaffRoleCode;
  if (!normalized) return [];
  return CORE_MENU_REGISTRY.filter((item) => item.allowedRoles.includes(normalized));
}

export function canAccessFinanceSubmenu(rawRole?: string | null): boolean {
  const r = (rawRole || "").trim().toUpperCase();
  return r === "SUPER_ADMIN" || r === "ADMIN" || r === "FINANCE_ADMIN";
}

export function canAccessGateCheckIn(rawRole?: string | null): boolean {
  const r = (rawRole || "").trim().toUpperCase();
  return r === "SUPER_ADMIN" || r === "ADMIN" || r === "STUDENT_SERVICE_ADMIN";
}
