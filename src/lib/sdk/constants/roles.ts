export const STAFF_ROLES = [
  "SUPER_ADMIN",
  "ADMIN",
  "STUDENT_SERVICE_ADMIN",
  "ACADEMIC_ADMIN",
  "FINANCE_ADMIN",
  "RECEPTION",
  "GATE_KIOSK",
  "TEACHER",
  "STAFF",
] as const;

export type StaffRole = (typeof STAFF_ROLES)[number];

/**
 * Roles allowed in Place 1 (/staff-accounts -> POST /auth/staff).
 * SUPER_ADMIN is intentionally excluded and isolated in /super-admins.
 */
export const ASSIGNABLE_STAFF_ROLES = [
  "ADMIN",
  "STUDENT_SERVICE_ADMIN",
  "ACADEMIC_ADMIN",
  "FINANCE_ADMIN",
  "RECEPTION",
  "GATE_KIOSK",
] as const;

export type AssignableStaffRole = (typeof ASSIGNABLE_STAFF_ROLES)[number];

export const PORTAL_ROLES = ["STUDENT", "GUARDIAN", "TEACHER"] as const;
export type PortalRole = (typeof PORTAL_ROLES)[number];

export const DELIVERY_MODES = ["IN_PERSON", "ONLINE"] as const;
export type DeliveryMode = (typeof DELIVERY_MODES)[number];

export const PUSH_PLATFORMS = ["ANDROID", "IOS", "WEB"] as const;
export type PushPlatform = (typeof PUSH_PLATFORMS)[number];

export const PUSH_PROVIDERS = ["EXPO", "FCM", "APNS", "WEBPUSH"] as const;
export type PushProvider = (typeof PUSH_PROVIDERS)[number];

export const DEFAULT_CAMPUS = {
  code: "CMP-SP",
  name: "Shwe Padauk",
} as const;
