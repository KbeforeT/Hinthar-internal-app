# Current State

Last updated: 2026-12-29

## Active Baseline (`main` — v2 Normalized SSOT)

- **Backend (`Hinthar-core-backend`, commit `8ba7e36`)**:
  - **Schema (`prisma/schema.prisma`)**: 30 models (`User`, `RefreshToken`, `LoginOtp`, `ActionLog`, `Notification`, `Parent`, `Student`, `Teacher`, `Campus`, `Level`, `Major`, `Batch`, `AcademicCalendar`, `Subject`, `ClassRoom`, `PlacementQuestion`, `PlacementTest`, `PlacementTestAnswer`, `Application`, `Enrollment`, `Schedule`, `CheckIn`, `StudentAttendance`, `TeacherAttendance`, `ExamTimetable`, `ExamMark`, `TeacherLevelRate`, `Payroll`, `PayrollLine`, `Payment`).
  - **Migrations (`prisma/migrations/`)**:
    - `20261221151500_v2_ssot_init`
    - `20261222151000_add_login_otp`
    - `20261222155000_add_payment`
    - `20261222160200_placement_level_only_and_payment_student`
    - `20261222233000_standalone_quiz_placement`
    - *(Old v1 migrations archived in `prisma/migrations_archive_v1/`; legacy v1 source archived in `legacy_v1_src/`.)*
  - **Seed (`prisma/seed.ts`)**: Reads `SUPER_ADMIN_EMAIL` and `SUPER_ADMIN_PASSWORD` from env and seeds `SUPER_ADMIN` only (removed seeded sample records in `d0e913b`).
  - **Live NestJS Modules (`src/app.module.ts`)**:
    - `health`: `GET /health`, `GET /health/ready`
    - `auth`: `POST /auth/login`, `/auth/google`, `/auth/verify-otp`, `/auth/resend-otp`, `/auth/refresh`, `/auth/logout`, `/auth/change-password`, `GET /auth/me`
    - `users`: `/users` (`staff`, `staff/:id/reset-password`, `action-logs`, `campuses`, `students`, `students/my-classes`, `parents`, `parents/:parentId/students/:studentId`, `notifications/me`)
    - `resources`: `/resources` (`levels`, `majors`, `batches`, `calendars`, `subjects`, `classrooms`, `teachers`)
    - `admissions`: `/admissions` (`quizzes`, `placement-questions/public`, `placement-questions`, `placement-tests/submit`, `placement-tests/:id/result`, `placement-tests`, `placement-tests/:id/review`, `applications`, `applications/:id/review`)
    - `scheduling`: `/scheduling` (`schedules`, `combined`, `attendance/student`, `attendance/teacher`)
    - `checkin`: `/checkin` (`scan`, `GET /checkin`, `:id/confirm`)
    - `exams`: `/exams` (`timetables`, `marks`)
    - `payroll`: `/payroll` (`rates`, `teaching-hours`, `teaching-hours/confirm`, `generate`, `:id/status`, `GET /payroll`)
    - `payments`: `/payments` (`POST /payments`, `PATCH /payments/:id/status`, `GET /payments`)
  - **Verification Scripts (`package.json`)**: `typecheck`, `build`, `test:guards`, `test:security`, `test:domain`, `test:smoke` *(runtime execution against a live DB is `unverified` in this workspace)*.

- **Frontend (`Hinthar-internal-app`, commit `4bed1bc`)**:
  - **Theme**: Approved **Navy + Gold + White** CSS tokens applied in `src/app/globals.css`.
  - **Live Sidebar Modules (`src/constant/routing/role-menu-registry.ts`)**:
    - Overview: `/` (Admin Hub)
    - Student Service App: `/student-service/students`, `/student-service/directory`, `/student-service/student-attendance`, `/student-service/teacher-attendance`, `/student-service/teaching-hours`, `/student-service/check-in`, plus gate terminal routes `/terminal` and `/pending`
    - Academic App: `/academic/calendar`, `/academic/years`, `/academic/schedules`, `/academic/teacher-timetable`, `/academic/teachers`, `/academic/grading`, `/teacher-students`
    - Finance App: `/finance`, `/finance/payroll`
    - Governance: `/staff-accounts`, `/people/audit-log` (`src/app/(admin)/people/audit-log/page.tsx`)
  - **BFF Proxy Layer (`src/app/api/**`)**: Next.js `/api/*` route handlers aligned to backend endpoints (`unverified` end-to-end against live backend/DB).
  - **Marked `Planned` in `PLANNED_FEATURES` (`role-menu-registry.ts`)**: `Guide Attendance`, `Frozen Students`, `Notices & Events`, `Data Imports`, `Invoices`, `Expenses`, `Admissions & Placement Tests (Academic)`, `Admissions & Enrollment (Student Service)` *(placeholder/UI page files exist for several of these under `src/app/`, e.g. `/student-service/guide-attendance`, `/student-service/frozen-students`, `/student-service/communications`, `/data-imports`, `/academic/admissions`, `/student-service/admissions` — full v2 wiring is `unverified`)*.

## Planned / Deferred / UML Gaps

- **Deferred Out of v2 Schema**: `Assignment` module; `Course` table (uses `Subject`); `PAYROLL_RATE` flat/fixed model (uses `TeacherLevelRate` + `PayrollLine`); DB role enum values `ADMIN`, `STAFF`, `GATE_KIOSK`, `RECEPTION` (DB `UserRole` has strictly 7 roles).
- **Planned External Portals (UML Screen List #27–31)**:
  - Standalone external placement quiz registration, MCQ runner, result status, and application form screens.
  - `external-mobile` portal for `STUDENT`, `PARENT`, and `TEACHER` (*not yet built*).
- **UML Items Not Yet Modeled/Implemented**: Teacher QR check-in (Use Case 2.7; `CheckIn` is student-only), parent notification for absent-without-leave (Use Case 2.2), and fee plan template / KPay receipt tables beyond the core `Payment` record (Swimlane 1.9 / Use Case 2.4).
