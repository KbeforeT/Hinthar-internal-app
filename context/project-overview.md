# Project Overview

## Product

**Hinthar School Management System (v2 SSOT)** is a unified school management platform built on a **Single Source of Truth** normalized PostgreSQL database, serving:

1. **Internal Staff Web Console (`internal-app`):** React.js + TypeScript/JavaScript (Next.js App Router) for `SUPER_ADMIN`, `ACADEMIC`, `STUDENT_SERVICE`, and `FINANCE`.
2. **External Portal (`external-mobile`):** Target React/mobile app for `TEACHER`, `STUDENT`, and `PARENT`.
3. **Core Backend (`Hinthar-core-backend`):** NestJS + TypeScript + Prisma + PostgreSQL REST API (`/docs` Swagger).

Canonical diagram source: `../../docs/TARGET-DIAGRAMS.md`.

## User Roles (`UserRole` on single base `USER` table)

- **`SUPER_ADMIN`**: Manages staff accounts (`STUDENT_SERVICE`, `ACADEMIC`, `FINANCE`), `CAMPUS` records, and `ACTION_LOG`.
- **`ACADEMIC`**: Manages `LEVEL`, `MAJOR`, `BATCH`, `ACADEMIC_CALENDAR`, `SUBJECT`, `CLASS_ROOM`, `TEACHER`, `PLACEMENT_QUESTION` bank, `PLACEMENT_TEST` reviews, `SCHEDULE`, and `EXAM_TIMETABLE`.
- **`STUDENT_SERVICE`**: Processes `APPLICATION`, enrolls new/returning students into `ENROLLMENT`, links `PARENT` (`1:N` → `STUDENT`), confirms QR `CHECK_IN` (`PENDING` → `ARRIVED`), marks `STUDENT_ATTENDANCE` and `TEACHER_ATTENDANCE` against `SCHEDULE`, and reviews teaching hours.
- **`FINANCE`**: Configures `TEACHER_LEVEL_RATE` and generates `PAYROLL` / `PAYROLL_LINE` from `TEACHER_ATTENDANCE`. *(Student `PAYMENT` and `ASSIGNMENT` are deferred out of v1.)*
- **`TEACHER`**: Enters `EXAM_MARK` per student, views `SCHEDULE`, `EXAM_TIMETABLE`, teaching hours by `LEVEL`, and `PAYROLL`.
- **`STUDENT`**: Self-registers and takes online MCQ `PLACEMENT_TEST`, scans QR `CHECK_IN`, views `SCHEDULE`, `SUBJECT`, `EXAM_TIMETABLE`, and `EXAM_MARK`.
- **`PARENT`**: Household account linked `1:N` to one or more `STUDENT` records; receives arrival notifications and views child info, attendance, and exam results.

## Core Workflows (Swimlanes 1–8)

1. **Placement Test (Online MCQ):** Teacher provides Q&A → Academic uploads to question bank filtered by `LEVEL` & `MAJOR` → Applicant self-registers & submits → System auto-scores and **hides result until `resultReleaseDate`** (visible immediately to Academic & Student Service).
2. **Application & Non-Destructive Enrollment:** Approved applicants submit `APPLICATION` → Student Service approves: new student creates `USER` + `STUDENT` (with QR) + `ENROLLMENT`; returning student (`isOldStudent = true`) inserts a **new `ENROLLMENT` row** preserving past history.
3. **Academic Calendar:** Academic creates timeline entries per `BATCH`.
4. **Schedule & Attendance:** Academic creates `SCHEDULE`; Student Service marks `STUDENT_ATTENDANCE` and `TEACHER_ATTENDANCE` linked to `SCHEDULE`.
5. **QR School Arrival Check-in:** Student scans QR (`PENDING`) → Student Service confirms (`ARRIVED`) → System creates `NOTIFICATION` for linked `PARENT`.
6. **Exam Timetable:** Academic schedules `EXAM_TIMETABLE` by `LEVEL` (optional `BATCH`).
7. **Exam Marks:** Teacher grades papers and enters `EXAM_MARK`.
8. **Level-Based Payroll:** System aggregates `TEACHER_ATTENDANCE.teachingHours` per `LEVEL` → Finance applies `TEACHER_LEVEL_RATE` and generates `PAYROLL` + `PAYROLL_LINE`.
