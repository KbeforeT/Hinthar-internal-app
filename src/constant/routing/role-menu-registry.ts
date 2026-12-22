export type StaffRoleCode =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "STUDENT_SERVICE"
  | "STUDENT_SERVICE_ADMIN"
  | "ACADEMIC"
  | "ACADEMIC_ADMIN"
  | "FINANCE"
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
  { key: "student-service", label: "Student Service", hubHref: "/admissions" },
  { key: "academic", label: "Academic", hubHref: "/v2/resources" },
  { key: "finance", label: "Payroll", hubHref: "/v2/payroll" },
  { key: "governance", label: "Super Admin" },
] as const;

export interface NavMenuItem {
  href: string;
  label: string;
  icon: CoreNavIcon;
  appGroup: AppGroupKey;
  allowedRoles: readonly StaffRoleCode[];
}

const ADMIN_ROLES: readonly StaffRoleCode[] = ["SUPER_ADMIN", "ADMIN"];
const STUDENT_SERVICE_ROLES: readonly StaffRoleCode[] = [
  ...ADMIN_ROLES,
  "STUDENT_SERVICE",
  "STUDENT_SERVICE_ADMIN",
];
const ACADEMIC_ROLES: readonly StaffRoleCode[] = [
  ...ADMIN_ROLES,
  "ACADEMIC",
  "ACADEMIC_ADMIN",
];
const FINANCE_ROLES: readonly StaffRoleCode[] = [
  ...ADMIN_ROLES,
  "FINANCE",
  "FINANCE_ADMIN",
];

// All links point to live v2 SSOT Navy + Gold + White workspaces (Payment & Assignments deferred out of v1)
export const CORE_MENU_REGISTRY: readonly NavMenuItem[] = [
  {
    href: "/",
    label: "Admin Hub",
    icon: "hub",
    appGroup: "overview",
    allowedRoles: [
      "SUPER_ADMIN",
      "ADMIN",
      "STUDENT_SERVICE",
      "STUDENT_SERVICE_ADMIN",
      "ACADEMIC",
      "ACADEMIC_ADMIN",
      "FINANCE",
      "FINANCE_ADMIN",
      "STAFF",
    ],
  },
  {
    href: "/admissions",
    label: "Admissions & Placement Test",
    icon: "directory",
    appGroup: "student-service",
    allowedRoles: [...STUDENT_SERVICE_ROLES, "ACADEMIC", "ACADEMIC_ADMIN"],
  },
  {
    href: "/v2/operations",
    label: "Schedule, Attendance & QR",
    icon: "qr",
    appGroup: "student-service",
    allowedRoles: [...STUDENT_SERVICE_ROLES, "ACADEMIC", "ACADEMIC_ADMIN"],
  },
  {
    href: "/v2/resources",
    label: "Resources & People",
    icon: "calendar",
    appGroup: "academic",
    allowedRoles: [...ACADEMIC_ROLES, "STUDENT_SERVICE", "STUDENT_SERVICE_ADMIN"],
  },
  {
    href: "/v2/exams",
    label: "Exams & Marks",
    icon: "attendance",
    appGroup: "academic",
    allowedRoles: [...ACADEMIC_ROLES, "STUDENT_SERVICE", "STUDENT_SERVICE_ADMIN"],
  },
  {
    href: "/v2/payroll",
    label: "Teacher Payroll",
    icon: "payroll",
    appGroup: "finance",
    allowedRoles: [...FINANCE_ROLES, "STUDENT_SERVICE", "STUDENT_SERVICE_ADMIN"],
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
    label: "Action Log",
    icon: "shield",
    appGroup: "governance",
    allowedRoles: ["SUPER_ADMIN"],
  },
] as const;

export const FINANCE_SUBMODULES = [{ href: "/v2/payroll", label: "Payroll" }] as const;

export const CHECKIN_SUBMODULES = [{ href: "/v2/operations", label: "QR Check-In" }] as const;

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
  return r === "SUPER_ADMIN" || r === "ADMIN" || r === "FINANCE" || r === "FINANCE_ADMIN";
}

export function canAccessGateCheckIn(rawRole?: string | null): boolean {
  const r = (rawRole || "").trim().toUpperCase();
  return (
    r === "SUPER_ADMIN" ||
    r === "ADMIN" ||
    r === "STUDENT_SERVICE" ||
    r === "STUDENT_SERVICE_ADMIN" ||
    r === "GATE_KIOSK" ||
    r === "RECEPTION"
  );
}
