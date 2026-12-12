# Vision Road — Vision 1 (Version 1.0)

> **Status:** `Vision 1 — Version 1.0` (Marked & Locked for Discussion)  
> **Last synchronized:** 2026-12-08

This document captures the agreed **Vision Road** for turning **Hinthar School Management** into a complete digital application, planned **backward** from the target finish line to the current verified baseline.

> [!NOTE]
> Planned milestones in this file are **target scope** and are distinct from implemented runtime behavior in [current-state.md](./current-state.md).

---

## Finish Line (Target State)

**Full Digital Hinthar Education Application** running on **Cloud/VPS with HTTPS**, **automated daily `pg_dump` PostgreSQL backups**, and **soft-delete (`deletedAt`) protection**, where every school role (Gate/Reception, Student Service, Academic, Teachers, Finance, Students, and Parents) operates digitally in one unified platform with targeted in-app notifications.

---

## Manual ("As-Is") -> Digital ("To-Be") Replacements

| Area | Instead of (Current Manual Process) | We Use (Digital Target) |
| :--- | :--- | :--- |
| **Gate Check-In** | Paper sign-in logbook at reception (no student IDs) | QR ID cards (`checkInToken`) -> `/terminal` scan -> `/pending` reception confirm |
| **Attendance** | Physical paper sheets transcribed into Excel | QR & 1-click digital attendance screens (plus 1-click Zoom coordinator roll for online classes) |
| **Schedules** | Manual Excel master & class timetables | Color-coded `/schedule` grid, Teacher read-only view, and Student Portal showing only assigned subjects |
| **Subject Switching** | Manual spreadsheet adjustments across cohorts | Effective-dated `StudentSubjectEnrollment` (`effectiveFrom` / `effectiveTo`) + `(studentId, subjectId)` Overall `%` |
| **Academic Calendar** | Scattered Excel & PDF files per academic year | Centralized `/academic-year` screen + global `Holiday` auto-cancel |
| **Payments** | Cash / KBZPay -> physical paper vouchers -> manual logs | Hybrid flow: Reception quick-entry (in-person `CASH`/`KPAY`) + Parent Portal KPay form/screenshot (`PENDING` -> Finance confirm) -> digital printable voucher + full Payment History |
| **Online Exams** | Exam answer photos sent via Viber | Subject Module upload box (photos/videos/files via object storage) -> assigned Teacher grades & posts immediately |
| **Payroll** | Staff manually counting teacher hours from paper logs | Auto-calculated hourly pay from `ScheduleSession` (`minutesTaught`) + atomic Teacher A->B cover shift -> `FINANCE_ADMIN` |
| **Announcements** | Viber group broadcasts | Targeted In-App Notification Center (DB + SSE now, FCM push ready) + Events screen |
| **Auth & Access** | Ad-hoc account handling | Private invite-only auth: Domain email + temp password for Students (Student Service reset); Invited Gmail + Google Sign-In for Parents & Teachers; future Guest apply |

---

## Backward Roadmap (Finish Line -> Today)

### Phase 5 — Cloud/VPS Launch, HTTPS, Exams, Announcements & Portals
- **Production Infrastructure:** Deploy `Hinthar-core-backend` + `hinthar-student-service-admin` + PostgreSQL on Cloud/VPS with HTTPS (hosting choice pending).
- **Online Exam Submissions & Per-Subject Report Cards:**
  - Object storage (R2/B2) for small photo/video/file uploads (`PNG`, `JPG`, `MP4`, `PDF`) inside Subject Modules; assigned Teachers grade and post results immediately to Student & Parent Portals.
  - **Per-Subject Module Report Card:** Inside each Subject Module, display **Monthly Attendance** (`presentCount / totalSessionsInMonth` across all months) and **Cumulative Term Attendance** (`presentCount / totalSessionsPerTerm`, dynamically reflecting holidays and schedule changes).
- **Announcements, Events & Notifications:** Dedicated Announcements & Events workspace + targeted in-app Notification Center (DB + SSE, ready for future FCM mobile push).
- **Student & Parent Read-Only Portals:**
  - **Student Portal:** QR badge, subject-filtered timetable, per-subject report card, exam upload boxes/marks, and notifications.
  - **Parent Portal:** Multi-child switcher showing attendance, per-subject report cards, digital printable payment vouchers, and notifications.
- **Guest Admissions (Pending Scope):** Prospective students apply as Guest inside the Hinthar app.

### Phase 4 — Finance & Automated Teacher Payroll (`FINANCE_ADMIN`)
- **Hybrid Fee Collection & Payment History:** *(Fee pricing structure pending Finance details)*
  - **In-Person at Reception:** Staff logs `CASH` or `KPAY` via Student Search (with optional mini QR scan) -> immediately `CONFIRMED` and issues a digital printable voucher.
  - **Remote from Home (Parent Portal):** Parent submits KPay form (child, batch, month/term, KPay note = student name, transfer screenshot) with **pre-submit image blur validation** (blocks blurry screenshots before submit) -> `PENDING` -> Finance/Accountant confirms -> digital printable voucher unlocks in Parent Portal.
  - **Immutable Payment History:** Store full transaction & status-change history (submitted by, confirmed by, timestamps, voucher #, KPay ref/screenshot, and `deletedAt` soft-delete protection) for accounting audits and Parent Portal history views.
- **Automated Teacher Payroll:** Supports both **hourly/rate-based** and **fixed-salary** teachers (`TeacherRateCard`, `CohortRateOverride`, `TeacherPayout` `DRAFT` -> `APPROVED` -> `PAID`). Fixed-salary teachers receive their base salary minus automatic deductions for any `ABSENT` sessions; cover pay shifts to the substitute teacher.

### Phase 3 — Classroom Attendance QR, Teacher Portal & Closed-Month Lock
- **Class Attendance QR Scanning (`StudentSessionAttendance`):** Teachers/staff scan the student's **same QR badge (`checkInToken`)** in class (preserving `Gate CheckIn != Class Attendance`); unscanned students default to `ABSENT` (unless `On Leave`) on session submit.
- **Online Zoom Coordinator Roll:** 1-click digital roll for Zoom classes covering both Teacher and Students.
- **Teacher Self-Service:** Teachers log in (Invited Gmail) to view their Master Timetable, assigned Subject Modules, cover sessions, and teaching hours/pay summary.
- **Closed-Month Lock:** `MonthClose` lock + `AuditLog` preventing non-admin edits to closed/paid months.

### Phase 2 — Schedule Integrity, Cover Payroll & Guide/Online Sessions
- **Snapshot-Safe Schedule Edits & Conflict Guards:** Mid-term edits end-date old `ClassSchedule` (`effectiveTo`) and preserve past `ScheduleSession` snapshots; server-side Teacher & physical Room overlap checks (allowing parallel cohort subjects like `K2B 4 PM Law & Art`).
- **Atomic Cover Teacher Shift:** Assigning Teacher B as cover (`actualTeacherId`) auto-marks Teacher A `ABSENT` (`0` pay) and shifts hours/pay to Teacher B.
- **Guide & Online Sessions + Global Holidays:** `sessionMode` (`REGULAR` | `GUIDE` | `ONLINE`) + `AdHocSession`, and global `Holiday` calendar auto-cancelling all cohorts on holidays.

### Phase 1 — Data Loss Prevention, Subject Switching & Gate Polish (Option A)
- **Data Loss Prevention (Option A):**
  - `deletedAt` soft deletes across `Student`, `ClassSchedule`, `ScheduleSession`, `CheckIn` (preserving frozen dropouts and history).
  - Automated 4:30 PM `DailyArchive` `@Cron` job (keeping manual button).
  - Automated daily `pg_dump` PostgreSQL backups + verified restore procedure.
- **Effective-Dated Subject Enrollment:** `StudentSubjectEnrollment` (`effectiveFrom` / `effectiveTo`) supporting parallel subjects and single-subject switching (`K2B Math` -> `K3 Math`) with Overall `(studentId, subjectId)` attendance `%`.
- **Bulk Printable Student QR ID Cards:** Cohort/level batch printing using `checkInToken`.

---

## Phase 0 — Where We Are Today (Verified Baseline)

- **Central Backend (`Hinthar-core-backend`, port `8000`):** NestJS 11 + Prisma 6 + PostgreSQL (`hinthar_core`) with SQL baseline migrations, `JwtAuthGuard` + `RolesGuard`, `SERVER_BOOT_ID` session invalidation, on-demand QR (`/student-management/:id/qr`), debounced SSE events, real Shwe Padauk dataset (`162` students, `41` teachers, `20` cohorts, `6,590` attendance rows), and `npm run test:smoke`.
- **Unified Web App (`hinthar-student-service-admin`, port `3000`):** Next.js 16 app consolidating Admin Hub, Academic Setup/Directory, Schedules, Teacher Timetable, Student & Teacher Attendance, Academic Calendar, and Gate Check-In (`/check-in`, `/terminal`, `/pending`) with `GATE_KIOSK`/`RECEPTION` station locks, per-tab `sessionStorage` auth, `0` ESLint errors, and verified production build.
