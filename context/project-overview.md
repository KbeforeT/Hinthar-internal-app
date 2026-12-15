# Project Overview

## Product

**Hinthar Education SuperApp** is a unified school management platform built in TypeScript for **Hinthar Education** (operating first on **Shwe Padauk Campus** `CMP-SP`, architected for future multi-campus expansion to `Shwe Hinthar` and `Ywama` plus `ONLINE` delivery mode).

The platform operates as **one core backend and PostgreSQL database** serving two strictly separated client surfaces:

1. **Internal Staff Web Console (`apps/internal-admin`, Next.js 16, `aud: "internal"`):** Active production web console used on Shwe Padauk office computers/tablets by Founders (`SUPER_ADMIN`), School Admins (`ADMIN`), Student Service, Academic Admin, Finance Admin, Reception, and Gate QR Kiosk.
2. **External Mobile SuperApp (`apps/external-mobile`, Target: Expo React Native for Android APK/Play Store & iOS App Store, `aud: "portal"`):** Target mobile app for Students, Parents (`GUARDIAN`), and Teachers with native KBZPay-style lock-screen push notifications (`FCM` / `APNs` / `Expo`).

See [current-state.md](./current-state.md) for verified runtime behavior today and [vision-road.md](./vision-road.md) for target milestones.

## Internal Users & Roles (`StaffRole`)

- **`SUPER_ADMIN` (`kthu00415@gmail.com`)**: Founder-level authority. Inherits all operational `ADMIN` access and is the **only** role allowed to create, deactivate, or reset passwords for internal accounts (split between `/staff-accounts` for `ADMIN` & staff, and `/super-admins` for co-founder `SUPER_ADMIN` accounts).
- **`ADMIN`**: Full operational access across Shwe Padauk directories, schedules, attendance, check-in, and reports; cannot create or modify staff/admin accounts.
- **`STUDENT_SERVICE_ADMIN`**: Student & parent directory, enrollments, and Gate Check-In ledger.
- **`ACADEMIC_ADMIN`**: Academic calendar, curriculum (`AcademicLevel`, `Major`, `Course`), schedules, teachers, and student/teacher/guide session attendance.
- **`FINANCE_ADMIN`**: Directory read access and Finance/Payroll screens *(Finance fee rules frozen pending Finance department interview)*.
- **`RECEPTION`**: Station-locked to `/pending` to verify and confirm Gate QR scans (`PendingScan` → `CheckIn` + Parent `GATE_ARRIVAL` notification).
- **`GATE_KIOSK`**: Station-locked to `/terminal` for QR badge scanning (`POST /api/v1/attendance/pending`).
- **`TEACHER` / `STAFF`**: Scoped internal roles.

## External Users (`PortalRole`)

- **`STUDENT`**: Views profile, QR badge (`checkInToken`), per-subject (`Course`) attendance %, confirmed Exam Timetables, marks, events, and submits answer-sheet photos for `ONLINE` exams only.
- **`TEACHER`**: Views profile, timetable, teaching hours/attendance, assigned `Course` students, posts text assignments, and enters exam/assignment marks.
- **`GUARDIAN` (Parent)**: Receives instant Gate QR arrival push notifications (`"[Student Name] arrived at Shwe Padauk Campus at [HH:mm]"`) + daily arrival history, and views linked children's profile, timetable, marks, and events.

## Core Domain Terminology

- **`Campus` (`CMP-SP`)**: Physical school branch (`Shwe Padauk` active default). `Online` is **not** a campus; online classes use `DeliveryMode.ONLINE` inside their host physical campus.
- **`Course` (`courseCode`)**: Single authoritative Subject table (`37` live subjects such as `IGCSE Mathematics`, `IAL Physics`). The legacy duplicate `Subject` / `ClassSubject` tables have been retired.
- **`ClassGroup` (`classCode`)**: Student class/cohort (e.g., `K2B`, `L2B`, `L Online`) linked to `AcademicLevel`, `AcademicYear`, and `Campus`.
- **`Student` (`uniqueCode`)**: Permanent learner record with `checkInToken`, `isFrozen` status, `StudentEnrollment` (per-academic-year history), and `StudentSubjectEnrollment` (effective-dated subject membership).
- **Combined-Class Session**: Simultaneous teaching of multiple classes by one teacher (e.g., `K2B + K4`) deduplicated by `(teacherId, date, startTime, endTime)` as **1 session** for teaching hours and `MMK` pay.
- **Exam Workflows**:
  - **IGCSE O Level (3 Terms):** Internal staff draws the school Exam Timetable (~1 month prior), confirms it (`DRAFT → CONFIRMED`), and notifies Students/Teachers/Parents. Marks are entered by Teachers.
  - **IAL (22 Months, Pearson Edexcel):** Hinthar announces Pearson exam sittings; ready students notify Hinthar offline and staff registers their sitting entry.
