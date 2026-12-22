# Current State

Last updated: 2026-12-22

## Active Baseline (`feat/v2-ssot-rebuild`)

- **Backend (`Hinthar-core-backend`)**: Clean v2 Single Source of Truth rebuild matching `docs/TARGET-DIAGRAMS.md`.
  - **Schema**: `prisma/schema.prisma` (`User`, `RefreshToken`, `ActionLog`, `Notification`, `Parent`, `Student`, `Teacher`, `Campus`, `Level`, `Major`, `Batch`, `AcademicCalendar`, `Subject`, `ClassRoom`, `PlacementQuestion`, `PlacementTest`, `PlacementTestAnswer`, `Application`, `Enrollment`, `Schedule`, `CheckIn`, `StudentAttendance`, `TeacherAttendance`, `ExamTimetable`, `ExamMark`, `TeacherLevelRate`, `Payroll`, `PayrollLine`).
  - **Migration**: `prisma/migrations/20261221151500_v2_ssot_init/migration.sql` (UTF-8 BOM stripped). Old v1 migrations archived in `prisma/migrations_archive_v1/`.
  - **Seed**: `prisma/seed.ts` seeds `superadmin`, `academic`, `studentservice`, `finance`, `Shwe Padauk` campus, `IGCSE-1`, `GEN`, `2026-B1`, `MATH-101`, `ROOM-101`.
  - **Modules**: `auth`, `users`, `resources`, `admissions`, `scheduling`, `checkin`, `exams`, `payroll` wired in `src/app.module.ts`. Legacy v1 source archived in `legacy_v1_src/`.
  - **CI**: GitHub Actions PR check (`CI / build`) passing (`prisma generate`, `typecheck`, `build:tsc`, `prisma migrate deploy`, `prisma migrate diff --exit-code`).
- **Frontend (`internal-app`)**:
  - **Theme**: Approved **Navy + Gold + White** CSS tokens applied in `src/app/globals.css`.
  - **Pending**: Rewire `internal-app` pages/API calls to the v2 backend endpoints (`/auth/*`, `/users/*`, `/resources/*`, `/admissions/*`, `/scheduling/*`, `/checkin/*`, `/exams/*`, `/payroll/*`).
- **Deferred**: `Payment` and `Assignment` modules (out of v1 scope).
