# Current State

Last synchronized: 2026-12-16

Authoritative record of what is implemented, verified, incomplete, or `unverified` across the two standalone Hinthar repositories: **`Hinthar-core-backend`** (NestJS 11 + Prisma 6 + PostgreSQL) and **`internal-app`** (Next.js 16 App Router BFF + internal staff console).

## Repository Layout

- **`Hinthar-core-backend`**: Standalone NestJS 11 API (`:8000`, `/api/v1`) with its own `package-lock.json`, `prisma/`, `scripts/`, `deploy/`, and `.github/workflows/ci.yml`.
- **`hinthar-student-service-admin`**: Standalone Next.js 16 admin console (`:3000`) with shared SDK contracts inlined under `src/lib/sdk/`. The folder is now named `internal-app` (GitHub `KbeforeT/Hinthar-internal-app`); `package.json` `name` is unchanged for compatibility.
- Both repos have separate `JWT_SECRET` values (frontend `.env.local` rotated to a distinct 96-character hex secret on 2026-12-14).

## Database & Seeded Shwe Padauk Dataset (`Hinthar-core-backend/prisma/`)

- **Migrations (`prisma/migrations/`)**:
  1. `20261212000000_baseline`
  2. `20261212035929_teacher_campus`
  3. `20261213181931_superadmin_zero_loss_course_unification` (`StaffRole.SUPER_ADMIN`, `onDelete: Restrict` + `deletedAt` soft-delete columns on historical evidence models, removal of unused `Subject`/`ClassSubject`, addition of `StudentSubjectEnrollment`, `Notification`, and `DevicePushToken`).
  4. `20261214054658_communications_announcements_student_notices` (`Announcement` and `StudentNotice` models with `deletedAt` soft-deletes).
  5. `20261214142655_add_staff_token_version` (adds `StaffUser.tokenVersion Int @default(1)` for DB-backed session revocation).
  6. `20261215110000_add_report_snapshots` (adds immutable `ReportSnapshot` table with `payloadJson` + `sha256Hash` for official academic year snapshots).
  7. `20261215120000_add_enrollment_leave_fields` (Phase 0 Record & Seal: `leftAt`, `leftReason`, `leftRecordedBy`, `leftNote`, `leftDateEstimated` on `StudentEnrollment`).
  8. `20261215143000_add_period_records` (Phase 1 Record & Seal: `PeriodRecord` table storing row-level hashed `MONTH` / `YEAR` records for `SCHOOL`, `STUDENT`, and `TEACHER`).
  9. `20261216091000_student_database_sheets_and_snapshots` (`Student.address/remark/statusChangedAt/statusReason/statusChangedBy`, `ClassGroup.sortOrder` + `academicYearId` index, `StudentEnrollment` `seatNo/remark/inactiveAt/inactiveReason/statusChangedAt/statusChangedBy` + indexes, `StudentSubjectEnrollment.enrollmentId` + `1,044` backfilled subject rows + partial active unique index, immutable `EnrollmentSnapshot` table, and PostgreSQL `BEFORE UPDATE/DELETE/INSERT` immutability triggers).
  10. `20261216091500_remove_empty_test_academic_year` (cleaned up empty test academic year `2026-2028` `2026-12-09 → 2029-11-09` and empty test classes `G2, G3, G4`).
  11. `20261216163000_add_teacher_level_rates` (`TeacherLevelRate` with `@@unique([teacherId, levelId])`, `hourlyRate Int`, `onDelete: Restrict` for per-person + per-level teacher payrates).
- **Staff Accounts (`StaffUser`)**:
  - **`admin@hinthar.edu.mm` Removed**: Deleted from PostgreSQL, removed from `prisma/seed.ts`, and blocked in `AuthService` (`RETIRED_EMAILS`).
  - **`kthu00415@gmail.com` (`id: 13`)**: `SUPER_ADMIN`.
  - **Shwe Padauk Operational Staff (`CMP-SP`)**: `student-service@hinthar.edu.mm`, `academic@hinthar.edu.mm`, `finance@hinthar.edu.mm`, `reception@hinthar.edu.mm`, `gate@hinthar.edu.mm`, `teacher@hinthar.edu.mm`.
- **Historical Seeded Dataset**: `162` students, `37` subjects (`Course`), `23` classes (`ClassGroup`), `41` teachers, `285` weekly `ClassSchedule`s, `1,903` `ScheduleSession`s, `9,140` `StudentSessionAttendance` rows (*not re-queried in the latest pass; from earlier verified DB check*).

## Implemented Backend Behavior (`Hinthar-core-backend`, Port `8000`)

- **Auth & Revocation (`src/modules/auth/`, `src/common/guards/`)**:
  - `POST /auth/login` issues internal staff JWTs (`aud: "internal"`) carrying `tokenVersion`.
  - `JwtAuthGuard` verifies signature, strictly requires `payload.aud === "internal"`, re-fetches live `StaffUser` (`isActive`, `role`, `campusId`, `tokenVersion`), rejects mismatched/missing `tokenVersion`, and rethrows explicit `UnauthorizedException` messages.
  - `AuthService` increments `tokenVersion` on `changePassword`, `resetStaffPassword`, `updateStaffStatus` (deactivate), and `updateSuperAdminStatus` (deactivate).
  - `PortalJwtGuard` verifies `aud: "portal"` AND checks live DB state (`STUDENT`: exists, `!deletedAt`, `!isFrozen`; `GUARDIAN`: exists, `!deletedAt`; `TEACHER`: exists, `!deletedAt`, `status !== "ARCHIVED"`).
  - Obsolete in-memory `SERVER_BOOT_ID` (`src/common/boot-id.ts`) has been removed so sessions survive restarts and scale across multiple instances.
  - Two-place `SUPER_ADMIN`-only account management (`/api/v1/auth/staff` and `/api/v1/auth/super-admins` with current-password re-verification + `AuditLog`).
- **Campus Scoping & DTO Validation**:
  - `ScopeGuard` + `BaseScopedRepository` default operational staff to `Shwe Padauk` (`CMP-SP`) and filter `deletedAt: null`.
  - `TeachersController` / `TeachersService`: guarded by `ScopeGuard`, validates updates with `UpdateTeacherDto extends PartialType(CreateTeacherDto)`, blocks cross-campus mutations, and blocks updating soft-deleted teachers.
  - `ParentsController` / `ParentsService`: guarded by `ScopeGuard`, scopes `findAll` / `getMeta` to the caller's campus, blocks linking students from another campus on `create`, and blocks deleting parents linked to another campus on `remove`.
- **Explicit `Asia/Yangon` Timezone (`src/common/utils/date.util.ts`)**:
  - Exports `schoolDate()` (`YYYY-MM-DD`), `schoolMonth()` (`YYYY-MM`), `toLocalDateString()`, and `getSchoolTimeParts()` pinned to `SCHOOL_TIME_ZONE` (default `"Asia/Yangon"`).
  - Used across `attendance.service.ts` (4:30 PM auto-archive check), `finance.controller.ts`, `finance.service.ts`, `grading.service.ts`, `schedules.service.ts` (today helper), `academics-teachers.service.ts`, and `academics-workflow.service.ts`.
  - `deploy/systemd/hinthar-api.service` and `hinthar-web.service` pin `Environment=TZ=Asia/Yangon` and reference the two-repo paths.
  - `CommitCheckInDto.date` and `ArchiveDailyDto.date` validate `@Matches(/^\d{4}-\d{2}-\d{2}$/)`.
- **Academics & Schedules Decomposition (`src/academics/`, `src/schedules/`)**:
  - Original 3,014-line `academics.service.ts` split into a thin facade (`~130` lines) delegating to `academics-shared.ts`, `academics-years.service.ts`, `academics-cohorts.service.ts`, `academics-teachers.service.ts` (facade of `88` lines delegating to `academics-teacher-attendance.service.ts` `516` lines + `academics-teacher-sessions.service.ts` `617` lines), `academics-reports.service.ts`, and `academics-workflow.service.ts`.
  - `schedules.service.ts` (`855` lines) split into `schedules-shared.ts` (shared include, date helpers, `resolveCourse`, `resolveOrCreateTeacher`), `schedules-sessions.service.ts` (`107` lines), `schedules-versioning.service.ts` (`241` lines), and core CRUD/facade `schedules.service.ts` (`565` lines).
- **Health Checks & Request ID (`src/health.controller.ts`, `src/common/middleware/request-id.middleware.ts`)**:
  - `GET /api/v1/health/live` (fast liveness, zero DB query), `GET /api/v1/health/ready` (`SELECT 1`, `dbLatencyMs`, `timeZone: "Asia/Yangon"`, `schoolDate`, `503` on DB down), and `GET /api/v1/health` (alias to `ready()`).
  - `requestIdMiddleware` registered in `src/main.ts` echoes `X-Request-Id` on every response (preserves safe incoming `x-request-id` or generates UUID).
- **Finance Hardening (`src/finance/finance.service.ts`)**:
  - Invoice numbers use `crypto.randomBytes(4)` hex suffix + `Asia/Yangon` year-month (`INV-YYYYMM-XXXXXXXX`).
  - `getMonthlySummary` scopes `outstandingMmk` to the requested month (matching payments/expenses) and also returns `allTimeOutstandingMmk`.
- **Communications & Gate Check-In**:
  - `POST /api/v1/attendance/commit` transactionally commits `CheckIn`, clears `PendingScan`, and inserts `Notification(type = "GATE_ARRIVAL")` for linked parents.
  - `CommunicationsModule` handles announcements (`DRAFT → PUBLISHED`) and student notices (notifying both Student and linked Parent); `TEACHER` rejected with `403`.
- **Startup Hygiene**:
  - `src/main.ts` logs the Swagger URL only when `!isProd`.
  - `src/app.module.ts` cleaned of stale `// FinanceModule` comment.
- **Role-Scoped Dashboard & Snapshot-Stamped PDF Reports (`src/reports/`)**:
  - `ReportsModule` registered in `src/app.module.ts` (guarded by `JwtAuthGuard`, `ScopeGuard`, `RolesGuard`; allowed roles: `SUPER_ADMIN`, `ADMIN`, `ACADEMIC_ADMIN`, `STUDENT_SERVICE_ADMIN`, `FINANCE_ADMIN`; no HR module).
  - `GET /api/v1/reports/dashboard?academicYearId=&campusId=` returns live DB KPIs, recent enrollments, `finance` totals (strictly `SUPER_ADMIN` / `ADMIN` / `FINANCE_ADMIN` only), and active `staffAccounts` by role (`SUPER_ADMIN` only).
  - `GET /api/v1/reports/academic-years/:academicYearId/classes/:classId/students/:studentId` returns consolidated per-year/class/student JSON record (with fallback to `student.courses` / `student.course` when `StudentSubjectEnrollment` is empty for legacy seeded students).
  - `GET /api/v1/reports/academic-years/:academicYearId/classes/:classId/students/:studentId/pdf`, `.../classes/:classId/pdf`, `.../archive`, and `.../archive/pdf` return full-year archive summaries (with combined-class teacher session deduplication) and real multi-page A4 `application/pdf` downloads stamped with `Asia/Yangon` timestamp, generator email, and academic-year lock state (`CLOSED` / `ACTIVE` / `OPEN`).
- **Closed-Year Write Lock (`src/common/utils/academic-year-lock.util.ts`)**:
  - `assertAcademicYearOpen`, `assertClassAcademicYearOpen`, and `assertSessionAcademicYearOpen` block mutations on `markTeacher`, `createTeacherCoverSession`, `updateSession`, `deleteSession`, `markStudents`, and `saveExamMarks` whenever `AcademicYear.isClosed === true` (reopening requires `SUPER_ADMIN`).
- **Record & Seal Phase 0 — Per-Year Freeze Truth (`src/common/utils/student-freeze.util.ts`)**:
  - Freeze (leave) is stored on the current `StudentEnrollment` row: `status = FROZEN`, `leftAt` (last day present, `YYYY-MM-DD`), `leftReason`, `leftRecordedBy`, optional `leftNote`, and `leftDateEstimated`.
  - Exactly one write path (`setStudentFrozen`) backs both `POST /students/:id/freeze` and `PATCH /student-management/:id/freeze`; the old raw update in `updateStudent` now returns `400` and points to the freeze endpoint.
  - Freezing requires a real date inside the academic year and a non-empty reason; closed years are rejected.
  - `Student.isFrozen` / `accountStatus` are still written for check-in, portal, and legacy roster filters, but reports read the per-year enrollment.
  - Student and academic-year reports read leave state from the enrollment (`isFrozen`, `enrollmentStatus`, `leftAt`, `leftReason`, `leftDateEstimated`) instead of today's `Student.isFrozen`.
  - Yearly student records reject a class that does not match the student's enrollment, and attendance rows after `leftAt` are excluded (earlier rows stay).
  - Class rosters, teacher monthly grids, and the attendance workflow accept a date and keep students whose `leftAt` is on/after that date, so pre-leave corrections remain possible.
  - Promotion skips frozen students (`skippedFrozen` in the response); a returning student is promoted into a new `ACTIVE` enrollment. Soft delete (`remove`) also marks the current enrollment `FROZEN` with `leftAt = today`.
- **Frozen-Student Backfill (`scripts/backfill-frozen-leavers.mjs`)**:
  - Dry-run by default (`npm run backfill:frozen`), writes with `--apply`.
  - Estimates `leftAt` from last attendance, then last check-in, then `updatedAt` (Asia/Yangon), clamps it into the academic year, and flags `leftDateEstimated = true` for staff correction.
  - Applied to the local dataset on 2026-12-15: **5** frozen students (HTK-005, HTK-034, HTK-036, HTK-048, HTL-055) estimated at `2026-12-12` and verified to have a `FROZEN` enrollment.
- **Google-Sheet Student Database Replacement (`src/academics/academics-sheets.service.ts`, `academics-sheet-export.service.ts`, `academics-sheet-import.service.ts`, `src/common/utils/student-inactive.util.ts`)**:
  - Per-year/per-class sheet endpoint (`GET /api/v1/academics/years/:id/sheet`), open-year row & subject-history editing (`ACADEMIC_ADMIN`), strict `ACADEMIC_ADMIN`-only year close (`POST /api/v1/academics/years/:id/close`) writing `EnrollmentSnapshot` rows locked by PostgreSQL triggers (reopen permanently disabled), separate `INACTIVE` ("left school") / `Reactivate` lifecycle (`ADMIN`, `PATCH /api/v1/student-management/:id/inactive`, keeping Frozen untouched), `exceljs` multi-tab `.xlsx` & single-class `.xlsx`/`.csv` exports, and dry-run Google Sheet `.xlsx`/`.csv` migration import (`POST /api/v1/academics/years/:id/import`, `ADMIN`). User guide: [`../docs/student-database-sheet-guide.md`](../docs/student-database-sheet-guide.md).
- **3-App Sidebar Grouping & Student Service Teacher Attendance (`role-menu-registry.ts`, `AdminShell.tsx`, `academics.controller.ts`)**:
  - Grouped the internal console sidebar into **School Overview**, **Student Service App**, **Academic App**, **Finance App**, and **Founder & Governance**, and granted `STUDENT_SERVICE_ADMIN` access to **Teacher Attendance** and **Guide Attendance** (both UI menu and backend `@Roles`). Rollback checkpoint `v1.0` recorded in `context/progress-tracker.md`.
- **Shared Teaching Hours Core (`src/teaching-hours/`, migration `20261216034406_add_teaching_hours_indexes`)**:
  - `calculateTeachingHours(records, filters)` is pure and is the single source of truth for hour math: `PRESENT` / `LATE` / `SUBSTITUTE` count; `ABSENT` / `LEAVE` / `EXCUSED` = 0; unmarked sessions are kept as `UNKNOWN` with 0 hours so summaries can show them. One teaching hour = 60 minutes (`90 min` -> `1.5` / `1h 30m`).
  - Combined classes at the same effective teacher/date/start/end merge into one session labelled `"K2B + K4"` and count once. Substitute hours go to `actualTeacherId` (or the attendance teacher) and the original teacher gets 0 with `substitutedForTeacherId` set.
  - Level comes from `ClassGroup.levelId`; output has teacher -> level -> class -> subject buckets with teacher subtotals, a by-class view, status counts, and hours per level.
  - `TeachingHoursService.getTeachingHours(filters, scope)` loads `ScheduleSession` + `TeacherSessionAttendance`, applies campus scoping and `resolveMonthWindow` (calendar month by default, optional `CUTOFF_26_25`).
  - **Step 2 is backend-only**: existing `/api/academics/*` and `/api/reports/*` endpoints and screens are unchanged and not yet wired to the shared core.
  - **Report API (Step 3)**: `GET /api/v1/teaching-hours/meta` (teachers, years, levels, classes) and `GET /api/v1/teaching-hours/report` (filters: `teacherId`, `academicYearId`, `from`/`to`, `month`, `monthMode`, `levelId`, `classId`, `courseId`) are read-only and open to `SUPER_ADMIN`, `ADMIN`, `ACADEMIC_ADMIN`, and `FINANCE_ADMIN`. The response is shaped as **teacher -> one small table per class**, with the level in each table title (`"IAL — IAL G"`), timetable rows (date, time, subject, status, hours), class subtotals, teacher totals, and a flat session appendix. Combined classes stay one table (`"IGCSE O Level - K2B + K4"`).
  - **Report exports (Step 5)**: `GET /api/v1/teaching-hours/report/pdf` and `GET /api/v1/teaching-hours/report/excel` accept the same filters, reuse the exact report shape, and are open to the same four roles. The PDF is built with the zero-dependency `simple-pdf.util.ts` writer (teacher summary, one section per class table, class subtotal row, separate appendix). The Excel workbook has a `Summary` sheet with the stacked class tables and a separate `Appendix` sheet; neither re-adds the appendix to the totals and neither contains rates, pay, or MMK values.
  - Indexes added: `TeacherSessionAttendance.teacherId`, `ScheduleSession.date`, `ScheduleSession.(teacherId,date)`, `ScheduleSession.(actualTeacherId,date)`, `ClassSchedule.classId`, `ClassSchedule.courseId`, and `ClassGroup.(academicYearId,levelId)`.
  - Shared helpers extracted to `src/common/utils/duration.util.ts`, `month.util.ts`, and `payroll-window.util.ts`; `academics-shared.ts` and `reports-detail.service.ts` re-export them so old imports and behavior stay identical.

## Implemented Internal Web Console (`hinthar-student-service-admin`, Port `3000`)

- **BFF & Auth**: `httpOnly` cookie session via `src/lib/auth.ts` and centralized `proxyToBackend` / `backendFetch` in `src/lib/backend-fetch.ts` (returns generic `"Cannot reach backend service"` on `502`).
- **Explicit `Asia/Yangon` Dates**: `src/lib/date-utils.ts` pins `SCHOOL_TIME_ZONE = "Asia/Yangon"` across `schoolDate()`, `schoolMonth()`, `toLocalDateString()`, `formatTime()`, and `formatDateTime()`.
- **Feature Modules (`src/features/`)**:
  - `staff-accounts/`, `super-admins/`, `communications/`, `frozen-students/`, `dashboard/` (`DashboardSummaryStrip.tsx`), `reports/` (`StudentYearlyReportPanel.tsx`).
  - BFF route `src/app/api/reports/[...path]/route.ts` proxies both JSON and binary `application/pdf` downloads.
  - `DashboardSummaryStrip` mounted on Admin Hub (`src/app/page.tsx`) with Academic Year filter and live DB records; `StudentYearlyReportPanel` mounted on `/students/[id]` for per-year/class preview + student PDF and class roster PDF export.
  - `academic-setup/`: extracted `types.ts`, `QrPreviewModal.tsx`, `PromoteStudentsModal.tsx`, `FreezeStudentModal.tsx`, 8 table components (`components/tables/*`), and 8 form components (`components/forms/*`), reducing `src/app/academic-setup/page.tsx` from `3,598` to `1,942` lines with zero URL/RBAC changes.
  - Freeze/unfreeze now goes through `FreezeStudentModal` (leave date + reason + optional note) on `/academic-setup` and `/check-in`, using `PATCH /api/students/:id/freeze`; the old isFrozen-only `PATCH` is no longer used.

## Incomplete, Deferred, or `unverified` Areas

- **Multi-Campus `DailyArchive` & `Attendance` Scoping**: Deferred intentionally — Shwe Padauk (`CMP-SP`) is the sole pilot campus for now.
- **CSV Data Import/Export**: Planned future feature for onboarding real Shwe Padauk data.
- **External Mobile App (Expo React Native)**: Not yet built.
- **Finance Business Rules**: Pending final sign-off from Hinthar's Finance department.
- **Live Verification Gaps (`unverified`)**: Brevo SMTP credentials, Google OAuth browser sign-in, physical webcam QR scanning, and an interactive browser walkthrough of `/academic-setup` / `/check-in` freeze flow. *(Backend `npm run test:smoke` **passed exit 0** on 2026-12-15 against live PostgreSQL after fixing `refreshToken.deleteMany` cleanup.)*
- **Record & Seal Phases 2–4**: versioned `SealAction` + two-step year close/reopen, signed PDF + public verify page, and the off-system yearly bundle are **not implemented** yet (Phase 0 & Phase 1 are implemented; design: `docs/record-and-seal-design.md`).
- **Remaining Frontend Monoliths**: `TeacherCohortWorkspace.tsx` (`~2,200` lines) and `src/app/schedule/page.tsx` (`~1,600` lines).
- **Git Commit Pending**: Git indexes were recovered via `git reset` (`134` backend / `123` frontend tracked files), awaiting manual review and commit by the maintainer.

## Verification Record (2026-12-16)

- **Backend `npm run typecheck`** (`tsc --noEmit`) → passed.
- **Backend `npm run build`** (`nest build`) → passed.
- **Backend `npm run test:guards`** (includes `build:tsc`) → **13 / 13 passed**.
- **Backend `npm run test:domain`** (includes `build:tsc`) → **49 / 49 passed** (including role permissions for `ACADEMIC_ADMIN`-only year close and `ADMIN` inactive/import, early-close date validation, closed-year read-only enforcement, `EnrollmentSnapshot` immutability, `INACTIVE`/reactivate lifecycle + check-in/invoice blocks, subject add/drop history, `exceljs` workbook structure, and Google Sheet dry-run import).
- **PostgreSQL Triggers** → `20261216091000_student_database_sheets_and_snapshots` & `20261216091500_remove_empty_test_academic_year` applied live; 3/3 PostgreSQL immutability triggers (`EnrollmentSnapshot`, closed `AcademicYear`, closed `StudentEnrollment`) verified live inside a rolled-back transaction.
- **Frontend `npm run lint`** (full repo) → passed (**0 errors**, 19 pre-existing warnings).
- **Frontend `npm run typecheck`** (`next typegen && tsc --noEmit`) → passed.
- **Frontend `npm run build`** (`next build`) → passed (**67 / 67** static/dynamic routes compiled cleanly).
- **Live browser UI walkthrough** → `unverified` in automated terminal check.

## Verification Record — Teaching Hours Step 2 (2026-12-16)

- **Backend `npm run typecheck`** (`tsc --noEmit`) -> passed.
- **Backend `npm run build`** (`nest build`) -> passed.
- **Backend `npm run test:guards`** -> **13 / 13 passed**.
- **Backend `npm run test:domain`** -> **56 / 56 passed**, including 7 new teaching-hours tests (status rules, substitute attribution, combined-class merge, multi-class days/subtotals, level grouping, filters, calendar-vs-cutoff month window).
- **Migration `20261216034406_add_teaching_hours_indexes`** -> applied locally; Prisma reports the database schema up to date.
- **Live read-only sanity check** (`TeachingHoursService` against local PostgreSQL, 2026-01-01..2026-12-31) -> 197 h / 25 teachers / 15 classes / 1,492 report rows / 1,373 unmarked sessions. This is a plumbing check only; Payroll regression is deferred to the payroll step.

## Verification Record — Teaching Hours Report API (2026-12-16)

- **Backend `npm run typecheck` / `npm run build`** -> passed after adding the report API and shaper.
- **Backend `npm run test:domain`** -> **59 / 59 passed**, including 3 report-layout tests (one table per class with level title, combined class stays one table, ABSENT lines stay visible with 0 hours, no money keys).
- **Backend `npm run test:guards`** -> **13 / 13 passed**.
- **Live report check** (`TeachingHoursService.getTeachingHoursReport`, Dr. Aung Nway Oo, December 2026 calendar month) -> 3 class tables (`IAL — IAL G` 16h 30m, `IGCSE O Level — K2B + K4` 13h 30m, `IGCSE O Level — L2B + L4` 7h 30m), teacher total 37h 30m, flat appendix populated.
- **Role check** -> `FINANCE_ADMIN` reads `/api/v1/teaching-hours/meta` and `/report` successfully; the report contains no rates, pay, or MMK fields.

## Verification Record - Teaching Hours Exports (2026-12-16)

- **Backend `npm run typecheck` / `npm run build`** -> passed.
- **Backend `npm run test:domain`** -> **61 / 61 passed**, including the new PDF and Excel export tests (PDF magic bytes, class-table titles, appendix, no money strings; workbook sheet names, class tables, numeric hours).
- **Backend `npm run test:guards`** -> **13 / 13 passed**.
- **Live endpoint check** -> `GET /api/v1/teaching-hours/report/pdf` returned a valid `%PDF-1.4` file (45,663 bytes) containing `IAL - IAL G`, `K2B + K4`, `Class subtotal`, and the appendix; `GET /api/v1/teaching-hours/report/excel` returned a workbook with `Summary` and `Appendix` sheets and numeric hours.
- **BFF check** -> the browser session downloaded both files through `/api/teaching-hours/report/pdf` and `/report/excel` with `200`, correct content types, and filenames `teaching-hours_TCH-020_2026-12.pdf` / `.xlsx`.
