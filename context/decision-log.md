# Decision Log

## 2026-12-21 / 2026-12-22 — Target v2 SSOT Decisions

- **Single Base `User` Model**: All authentication and personal fields live once in `User` with 7 `UserRole` values (`SUPER_ADMIN`, `STUDENT_SERVICE`, `ACADEMIC`, `FINANCE`, `TEACHER`, `STUDENT`, `PARENT`).
- **Target Diagram Rebuild (Option B)**: Replaced v1 schema with normalized v2 schema on `feat/v2-ssot-rebuild` (subsequently merged into `main`). Archived v1 code in `legacy_v1_src/` and v1 migrations in `prisma/migrations_archive_v1/`.
- **1:N Parent–Student Link**: `Parent` (`1:1` `User`) links `1:N` to `Student.parentId`; removed duplicate `guardianName`/`guardianContact` columns.
- **Non-Destructive Re-Enrollment**: Returning students submit `Application` linked via nullable `studentId`. Approval inserts a **new `Enrollment` row** without overwriting previous enrollments, attendance, or exam marks (`firstEnrolledDate` preserved on `Student`).
- **Strict 3NF Links**: Dropped redundant `levelId` from `AcademicCalendar` and `Schedule` (derived via `Batch`).
- **Separate QR Check-in vs Class Attendance**: `CheckIn` handles student gate arrival (`PENDING` -> `ARRIVED` + parent notification); `StudentAttendance` and `TeacherAttendance` link to `Schedule`.
- **Level-Based Teacher Payroll**: `TeacherLevelRate` defines hourly rates per teacher per `Level`; `Payroll` + `PayrollLine` aggregate hours grouped by `Level`.
- **UI Color System**: Navy (`#0F1F4B`, `#1E3A8A`) + Gold (`#D4AF37`, `#B8941F`) + White (`#FFFFFF`, `#F8FAFC`).
- **Tech Stack**: Next.js 16 + React 19 + TypeScript (`Hinthar-internal-app`), NestJS 11 + TypeScript + Prisma 6 + PostgreSQL (`Hinthar-core-backend`).

## 2026-12-22 / 2026-12-23 — Post-Rebuild Feature Additions (`main`)

- **Ported Auth OTP, Google Sign-In & Combined-Class Payroll Deduplication (`e7c29fc`)**: Added `LoginOtp` model and `/auth/google`, `/auth/verify-otp`, `/auth/resend-otp`, `/scheduling/combined`, and combined-session deduplication in `PayrollService` (simultaneous multi-class teaching counts once).
- **Activated `Payment` Module (`c43b653`)**: Added normalized `Payment` model (`PENDING | PAID | OVERDUE`) linked to `Student` + `Enrollment` and `/payments` API module (reversing the earlier v1 deferral; `Assignment` remains deferred).
- **Standalone `quizTitle` Placement & `SUPER_ADMIN`-Only Seed (`d0e913b`)**: Replaced `levelId`/`majorId` placement filters with standalone `quizTitle` on `PlacementQuestion` and `PlacementTest` (matching the `.docx` Attribute List), and updated `prisma/seed.ts` to seed only the env-configured `SUPER_ADMIN`.

## 2026-12-29 — UML / Swimlane Context Reconciliation

- **Canonical Source Alignment (`Swinlane, UML For hinthar-SMS.docx` vs `context/`)**: Reconciled `context/*.md` with the implemented `main` codebase and the `.docx` specification. Confirmed that the `.docx` **Attribute List** and `prisma/schema.prisma` supersede older draft items in the `.docx` ER/Class diagrams (`Course` table, flat `PAYROLL_RATE`, `guardianName`/`guardianContact` on `Student`, `enrollment_date`, and `level_id` on `AcademicCalendar`/`Schedule`).
- **Frontend Feature Separation**: Kept `CORE_MENU_REGISTRY` live routes distinct from `PLANNED_FEATURES` (`Guide Attendance`, `Frozen Students`, `Notices & Events`, `Data Imports`, `Invoices`, `Expenses`, `Admissions` UI, and external placement/mobile apps) in [current-state.md](./current-state.md).
