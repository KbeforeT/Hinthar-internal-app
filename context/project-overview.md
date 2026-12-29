# Project Overview

## Product

**Hinthar School Management System (v2 SSOT)** is a unified school management platform built on a **Single Source of Truth** normalized PostgreSQL database, serving:

1. **Internal Staff Web Console (`Hinthar-internal-app`):** Next.js 16 + React 19 + TypeScript (`package.json` name: `hinthar-student-service-admin`) for `SUPER_ADMIN`, `ACADEMIC`, `STUDENT_SERVICE`, `FINANCE`, and `TEACHER` views.
2. **External Portal (`external-mobile` — *planned, not yet built*):** Target portal for `TEACHER`, `STUDENT`, and `PARENT`.
3. **Core Backend (`Hinthar-core-backend`):** NestJS 11 + TypeScript + Prisma 6 + PostgreSQL REST API (`/docs` Swagger).

Canonical process & UML source: `Swinlane, UML For hinthar-SMS.docx` (with its **Attribute List** and `prisma/schema.prisma` serving as the canonical schema when earlier ER/Class diagram drafts differ; see [decision-log.md](./decision-log.md)).

## User Roles (`UserRole` on single base `User` table)

- **`SUPER_ADMIN`** *(also referred to as "Founder" in UML/UI)*: Manages internal staff accounts (`POST /users/staff`), resets staff passwords, manages `Campus` records, and views `ActionLog`.
- **`ACADEMIC`**: Manages `Level`, `Major`, `Batch`, `AcademicCalendar`, `Subject`, `ClassRoom`, `Teacher`, standalone `PlacementQuestion` quizzes (`quizTitle`), `PlacementTest` reviews, `Schedule` (including combined-class sessions), and `ExamTimetable`.
- **`STUDENT_SERVICE`**: Processes `Application` records, enrolls new/returning students into `Enrollment` (with QR code generation), links `Parent` (`1:N` -> `Student`), confirms QR `CheckIn` (`PENDING` -> `ARRIVED`), marks `StudentAttendance` and `TeacherAttendance` against `Schedule`, reviews teaching hours, and handles payment verification workflows.
- **`FINANCE`**: Configures `TeacherLevelRate`, confirms teaching hours (`POST /payroll/teaching-hours/confirm`), generates `Payroll` / `PayrollLine` from `TeacherAttendance` (with combined-class deduplication), and creates/updates student `Payment` records.
- **`TEACHER`**: Views assigned students (`/users/students/my-classes`), views `Schedule`, `ExamTimetable`, `TeacherAttendance`, teaching hours, `TeacherLevelRate`, and `Payroll`, and enters `ExamMark` per student.
- **`STUDENT`**: Views `Schedule`, `Subject`, `ExamTimetable`, `ExamMark`, `StudentAttendance`, `Payment`, and scans QR `CheckIn`. *(Public/standalone placement test submission & application endpoints also exist in `admissions`.)*
- **`PARENT`**: Household account linked `1:N` to one or more `Student` records; receives arrival `Notification` alerts and views linked child attendance, check-ins, schedules, exam marks, and payments.

*(Note: Legacy/UI helper labels such as `ADMIN`, `STAFF`, `GATE_KIOSK`, and `RECEPTION` appear in UML navigation tables or legacy UI constants, but `prisma/schema.prisma` defines strictly the 7 `UserRole` values above.)*

## Core Workflows (UML Swimlanes 1.1–1.9)

1. **Placement Test (Online MCQ — Standalone Quiz):** Academic manages active MCQ `PlacementQuestion` rows grouped by `quizTitle` -> Applicant submits answers via public endpoint -> System auto-scores (`totalScore` / `maxScore`) and **hides the result from the applicant until `resultReleaseDate`** (visible immediately to `ACADEMIC` and `STUDENT_SERVICE`). *(Note: Early UML diagrams showed `level_id`/`major_id` filtering and paper delivery; current v2 uses standalone `quizTitle`.)*
2. **Application & Non-Destructive Enrollment:** Placement tests lead to `Application` (manual paper intake or online submission) -> `STUDENT_SERVICE` reviews and approves: new student creates `User` + `Student` (with `studentCode` and `qrCode`) + `Enrollment`; returning student (`isOldStudent = true`) inserts a **new `Enrollment` row** preserving past history (`firstEnrolledDate` stays intact).
3. **Academic Calendar:** `ACADEMIC` creates timeline entries per `Batch`.
4. **Schedule & Attendance:** `ACADEMIC` creates `Schedule` (supporting combined multi-class teaching sessions at the same time) -> `STUDENT_SERVICE` marks `StudentAttendance` and `TeacherAttendance` linked to `Schedule`. *(Paper attendance sheet handoff and guide-session timetables appear in UML/Use Cases; `Guide Attendance` is currently marked `Planned` in the frontend registry.)*
5. **QR School Arrival Check-in:** Student QR is scanned at campus (`PENDING`) -> `STUDENT_SERVICE` confirms (`ARRIVED`) -> System creates `Notification` (`CHECK_IN_ARRIVED`) for linked `Parent` in the same transaction. *(Absence-without-leave parent alerts in UML Use Case 2.2 are not yet implemented.)*
6. **Exam Timetable:** `ACADEMIC` schedules `ExamTimetable` by `Level` (with optional `Batch`), `Subject`, and `ClassRoom`.
7. **Exam Marks:** `TEACHER` grades papers and enters `ExamMark` (`score` + optional `grade`).
8. **Level-Based Payroll:** System aggregates `TeacherAttendance.teachingHours` per `Level` with **combined-class deduplication** (teaching multiple classes simultaneously counts as one session) -> `FINANCE` confirms hours, sets `TeacherLevelRate`, and generates `Payroll` + `PayrollLine` (`PENDING` -> `PAID`).
9. **Student Payments:** `FINANCE` records student `Payment` rows tied to `Student` + `Enrollment` and updates status (`PENDING` / `PAID` / `OVERDUE`); `STUDENT` and `PARENT` can view their payment status. *(Fee plan templates, invoices, and KPay/receipt workflows from Swimlane 1.9 / Use Case 2.4 are partially modeled beyond the core `Payment` record.)*
