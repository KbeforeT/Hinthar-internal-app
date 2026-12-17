export interface SheetSubjectChip {
  courseId: string;
  courseCode: string;
  title: string;
}

export interface SheetSubjectHistoryRow {
  id: string;
  courseId: string;
  courseCode: string;
  title: string;
  startDate: string;
  endDate: string | null;
  status: string;
  changedBy: string | null;
  reason: string | null;
}

export interface SheetEnrollmentRow {
  no: number;
  classNo: number;
  enrollmentId: string;
  studentId: number;
  studentCode: string;
  studentName: string;
  classId: string | null;
  classCode: string;
  classTitle: string;
  classSortOrder: number;
  seatNo: number | null;
  subjects: SheetSubjectChip[];
  subjectHistory: SheetSubjectHistoryRow[];
  address: string;
  remark: string;
  guardianName: string;
  guardianPhone: string;
  status: "ACTIVE" | "FROZEN" | "INACTIVE";
  statusChangedAt: string | null;
  statusReason: string | null;
  statusChangedBy: string | null;
  inactiveAt: string | null;
  leftAt: string | null;
}

export interface SheetClassSummary {
  id: string;
  classCode: string;
  title: string;
  deliveryMode: string;
  sortOrder: number;
  total: number;
  active: number;
  frozen: number;
  inactive: number;
}

export interface SheetSubjectCatalogItem {
  id: string;
  courseCode: string;
  title: string;
  levelTitle: string | null;
}

export interface YearSheetPayload {
  academicYear: {
    id: string;
    label: string;
    batchSeries: string | null;
    startDate: string;
    endDate: string;
    isCurrent: boolean;
    isClosed: boolean;
    closedAt: string | null;
    closedBy: string | null;
    closeReason: string | null;
    dateWarnings: string[];
  };
  classes: SheetClassSummary[];
  subjectsCatalog: SheetSubjectCatalogItem[];
  dashboard: {
    totalStudents: number;
    activeStudents: number;
    frozenStudents: number;
    inactiveStudents: number;
    byClass: SheetClassSummary[];
    bySubject: Array<{
      courseId: string;
      courseCode: string;
      title: string;
      activeCount: number;
      totalCount: number;
    }>;
  };
  rows: SheetEnrollmentRow[];
}

export interface CloseYearPreviewPayload {
  academicYear: {
    id: string;
    label: string;
    batchSeries: string | null;
    startDate: string;
    endDate: string;
    isClosed: boolean;
  };
  today: string;
  cannotCloseBeforeStart: boolean;
  isEarlyClose: boolean;
  daysBeforeEnd: number;
  dateWarnings: string[];
  willLock: {
    classes: string[];
    classCount: number;
    totalEnrollments: number;
    activeStudents: number;
    frozenStudents: number;
    inactiveStudents: number;
    subjectEnrollmentRows: number;
    termCount: number;
    sessionCount: number;
    examCount: number;
    readOnlyItems: string[];
  };
}
