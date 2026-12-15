export const ANNOUNCEMENT_CATEGORIES = ["EVENT", "EXAM", "HOLIDAY", "GENERAL"] as const;
export type AnnouncementCategory = (typeof ANNOUNCEMENT_CATEGORIES)[number];

export const ANNOUNCEMENT_AUDIENCES = ["ALL_CAMPUS", "LEVEL", "CLASS"] as const;
export type AnnouncementAudience = (typeof ANNOUNCEMENT_AUDIENCES)[number];

export const ANNOUNCEMENT_STATUSES = ["DRAFT", "PUBLISHED"] as const;
export type AnnouncementStatus = (typeof ANNOUNCEMENT_STATUSES)[number];

export const STUDENT_NOTICE_CATEGORIES = [
  "ATTENDANCE_WARNING",
  "BEHAVIOR",
  "ACADEMIC",
  "GENERAL",
] as const;
export type StudentNoticeCategory = (typeof STUDENT_NOTICE_CATEGORIES)[number];

export const NOTICE_SEVERITIES = ["INFO", "WARNING", "URGENT"] as const;
export type NoticeSeverity = (typeof NOTICE_SEVERITIES)[number];

export const STUDENT_NOTICE_STATUSES = ["SENT", "ACKNOWLEDGED", "RESOLVED"] as const;
export type StudentNoticeStatus = (typeof STUDENT_NOTICE_STATUSES)[number];

export const ANNOUNCEMENT_TARGET_ROLES = ["STUDENT", "PARENT", "TEACHER"] as const;
export type AnnouncementTargetRole = (typeof ANNOUNCEMENT_TARGET_ROLES)[number];

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  category: AnnouncementCategory;
  audienceType: AnnouncementAudience;
  campusId?: string | null;
  levelId?: string | null;
  classId?: string | null;
  targetRoles: string[];
  eventDate?: string | null;
  status: AnnouncementStatus;
  publishedAt?: string | null;
  createdByName?: string | null;
  createdAt: string;
  campus?: { id: string; name: string } | null;
  level?: { id: string; title: string } | null;
  classGroup?: { id: string; title: string; classCode: string } | null;
}

export interface StudentNoticeItem {
  id: string;
  studentId: number;
  campusId?: string | null;
  category: StudentNoticeCategory;
  severity: NoticeSeverity;
  title: string;
  message: string;
  notifiedParent: boolean;
  status: StudentNoticeStatus;
  resolvedNote?: string | null;
  resolvedAt?: string | null;
  createdByName?: string | null;
  createdAt: string;
  student?: {
    id: number;
    uniqueCode: string;
    name: string;
    className?: string | null;
    parent?: { id: string; name: string; phone?: string | null } | null;
  } | null;
}
