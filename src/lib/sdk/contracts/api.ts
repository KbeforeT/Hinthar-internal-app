import type {
  DeliveryMode,
  PortalRole,
  PushPlatform,
  PushProvider,
  StaffRole,
} from "../constants/roles";

export interface ApiErrorShape {
  message: string;
  code: string;
  details?: unknown;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  skip: number;
  take: number;
}

export interface StaffAccountSummary {
  id: number;
  email: string;
  name: string | null;
  role: StaffRole;
  campusId: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface PortalSessionClaims {
  aud: "portal";
  portalRole: PortalRole;
  email: string;
  name: string;
  studentId?: number;
  parentId?: string;
  teacherId?: string;
}

export interface RegisterDevicePushTokenDto {
  token: string;
  platform: PushPlatform;
  provider: PushProvider;
  deviceName?: string;
}

export interface ExamScheduleContract {
  id: string;
  title: string;
  courseId: string;
  examDate: string;
  deliveryMode: DeliveryMode;
  isLocked: boolean;
}
