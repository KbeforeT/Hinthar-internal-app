# Decision Log

## 2026-12-21 / 2026-12-22 — Target v2 SSOT Decisions

- **Single Base `User` Model**: All authentication and personal fields live once in `User` with `UserRole` (`SUPER_ADMIN`, `STUDENT_SERVICE`, `ACADEMIC`, `FINANCE`, `TEACHER`, `STUDENT`, `PARENT`).
- **Target Diagram Rebuild (Option B)**: Replaced v1 schema with normalized v2 schema matching `docs/TARGET-DIAGRAMS.md` on branch `feat/v2-ssot-rebuild`. Archived v1 code in `legacy_v1_src/` and v1 migrations in `prisma/migrations_archive_v1/`.
- **1:N Parent–Student Link**: `Parent` (`1:1` `User`) links `1:N` to `Student.parentId`; removed duplicate `guardianContact` column.
- **Online MCQ Placement Test (Hidden Until Result Date)**: Applicants self-register and take MCQ questions filtered by `Level` & `Major`. Answers auto-score immediately, stay hidden from applicants until `resultReleaseDate`, and are visible immediately to `ACADEMIC` and `STUDENT_SERVICE`.
- **Non-Destructive Re-Enrollment**: Returning students submit `Application` linked via nullable `studentId`. Approval inserts a **new `Enrollment` row** without overwriting previous enrollments, attendance, or exam marks.
- **Strict 3NF Links**: Dropped redundant `levelId` from `AcademicCalendar` and `Schedule` (derived via `Batch`).
- **Separate QR Check-in vs Class Attendance**: `CheckIn` handles gate arrival (`PENDING` → `ARRIVED` + parent notification); `StudentAttendance` and `TeacherAttendance` link to `Schedule`.
- **Level-Based Teacher Payroll**: `TeacherLevelRate` defines hourly rates per teacher per `Level`; `Payroll` + `PayrollLine` aggregate hours grouped by `Level`.
- **Deferred Out of v1**: `Payment` and `Assignment` features.
- **UI Color System**: Navy (`#0F1F4B`, `#1E3A8A`) + Gold (`#D4AF37`, `#B8941F`) + White (`#FFFFFF`, `#F8FAFC`).
- **Tech Stack**: React.js + TypeScript/JavaScript (`internal-app` / `external-mobile`), NestJS + TypeScript + Prisma + PostgreSQL (`Hinthar-core-backend`).
