# Current State

Last synchronized: 2026-12-14

Authoritative record of what is implemented, verified, incomplete, or `unverified` across the two standalone Hinthar repositories: **`Hinthar-core-backend`** (NestJS 11 + Prisma 6 + PostgreSQL) and **`hinthar-student-service-admin`** (Next.js 16 App Router BFF + internal staff console).

## Repository Layout

- **`Hinthar-core-backend`**: Standalone NestJS 11 API (`:8000`, `/api/v1`) with its own `package-lock.json`, `prisma/`, `scripts/`, `deploy/`, and `.github/workflows/ci.yml`.
- **`hinthar-student-service-admin`**: Standalone Next.js 16 admin console (`:3000`) with shared SDK contracts inlined under `src/lib/sdk/`.
- Both repos have separate `JWT_SECRET` values (frontend `.env.local` rotated to a distinct 96-character hex secret on 2026-12-14).

## Database & Seeded Shwe Padauk Dataset (`Hinthar-core-backend/prisma/`)

- **Migrations (`prisma/migrations/`)**:
  1. `20261212000000_baseline`
  2. `20261212035929_teacher_campus`
  3. `20261213181931_superadmin_zero_loss_course_unification` (`StaffRole.SUPER_ADMIN`, `onDelete: Restrict` + `deletedAt` soft-delete columns on historical evidence models, removal of unused `Subject`/`ClassSubject`, addition of `StudentSubjectEnrollment`, `Notification`, and `DevicePushToken`).
  4. `20261214054658_communications_announcements_student_notices` (`Announcement` and `StudentNotice` models with `deletedAt` soft-deletes).
  5. `20261214142655_add_staff_token_version` (adds `StaffUser.tokenVersion Int @default(1)` for DB-backed session revocation).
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
- **Academics Decomposition (`src/academics/`)**:
  - Original 3,014-line `academics.service.ts` split into a thin facade (`~130` lines) delegating to `academics-shared.ts`, `academics-years.service.ts`, `academics-cohorts.service.ts`, `academics-teachers.service.ts`, `academics-reports.service.ts`, and `academics-workflow.service.ts`.
- **Finance Hardening (`src/finance/finance.service.ts`)**:
  - Invoice numbers use `crypto.randomBytes(4)` hex suffix + `Asia/Yangon` year-month (`INV-YYYYMM-XXXXXXXX`).
  - `getMonthlySummary` scopes `outstandingMmk` to the requested month (matching payments/expenses) and also returns `allTimeOutstandingMmk`.
- **Communications & Gate Check-In**:
  - `POST /api/v1/attendance/commit` transactionally commits `CheckIn`, clears `PendingScan`, and inserts `Notification(type = "GATE_ARRIVAL")` for linked parents.
  - `CommunicationsModule` handles announcements (`DRAFT → PUBLISHED`) and student notices (notifying both Student and linked Parent); `TEACHER` rejected with `403`.
- **Startup Hygiene**:
  - `src/main.ts` logs the Swagger URL only when `!isProd`.
  - `src/app.module.ts` cleaned of stale `// FinanceModule` comment.

## Implemented Internal Web Console (`hinthar-student-service-admin`, Port `3000`)

- **BFF & Auth**: `httpOnly` cookie session via `src/lib/auth.ts` and centralized `proxyToBackend` / `backendFetch` in `src/lib/backend-fetch.ts` (returns generic `"Cannot reach backend service"` on `502`).
- **Explicit `Asia/Yangon` Dates**: `src/lib/date-utils.ts` pins `SCHOOL_TIME_ZONE = "Asia/Yangon"` across `schoolDate()`, `schoolMonth()`, `toLocalDateString()`, `formatTime()`, and `formatDateTime()`.
- **Feature Modules (`src/features/`)**:
  - `staff-accounts/`, `super-admins/`, `communications/`, `frozen-students/`.
  - `academic-setup/`: extracted `types.ts`, `QrPreviewModal.tsx`, `PromoteStudentsModal.tsx`, 8 table components (`components/tables/*`), and 8 form components (`components/forms/*`), reducing `src/app/academic-setup/page.tsx` from `3,598` to `1,942` lines with zero URL/RBAC changes.

## Incomplete, Deferred, or `unverified` Areas

- **Multi-Campus `DailyArchive` & `Attendance` Scoping**: Deferred intentionally — Shwe Padauk (`CMP-SP`) is the sole pilot campus for now.
- **CSV Data Import/Export**: Planned future feature for onboarding real Shwe Padauk data.
- **External Mobile App (Expo React Native)**: Not yet built.
- **Finance Business Rules**: Pending final sign-off from Hinthar's Finance department.
- **Live Verification Gaps (`unverified`)**: `npm run test:smoke` against a live server, Brevo SMTP credentials, Google OAuth browser sign-in, physical webcam QR scanning, and interactive browser walkthrough of `/academic-setup` after the refactor.
- **Remaining Frontend Monoliths**: `TeacherCohortWorkspace.tsx` (`~2,200` lines) and `src/app/schedule/page.tsx` (`~1,600` lines).
- **Git Commit Pending**: Git indexes were recovered via `git reset` (`134` backend / `123` frontend tracked files), awaiting manual review and commit by the maintainer.

## Verification Record (2026-12-14)

- **Backend `npm run typecheck`** (`tsc --noEmit`) → passed.
- **Backend `npm run test:guards`** (includes `build:tsc`) → **12 / 12 passed** (including `tokenVersion` revocation, missing `aud`, and frozen student `PortalJwtGuard` rejection).
- **Backend `npm run test:domain`** (includes `build:tsc`) → **17 / 17 passed** (including `Teachers`/`Parents` cross-campus isolation, `changePassword` `tokenVersion` increment, and fixed-instant `Asia/Yangon` day/month boundary tests).
- **Frontend `npm run typecheck`** (`next typegen && tsc --noEmit`) → passed.
- **Frontend `npm run lint` / `npm run build`** → not re-run after the latest form extraction (`unverified` on final snapshot; previously green before extraction).
- **Backend `npm run test:smoke`** → `unverified` on this snapshot.
