# Decision Log

Record durable architectural, security, and product decisions here with their date, rationale, and consequences.

## 2026-11-30 to 2026-12-12 — Foundational Platform Decisions (Summary)

- **Centralized NestJS + Prisma + PostgreSQL Core (`8000`)** with Next.js 16 BFF `/api/*` proxies (`httpOnly` cookies) and PostgreSQL-backed `PendingScan` → `CheckIn` multi-station gate verification.
- **Combined-Cohort Teacher Deduplication**: Simultaneous teaching across multiple classes (`K2B + K4`) deduplicates by `(teacherId, date, startTime, endTime)` as **1 session** for hours taught and `MMK` payroll.
- **History-Safe Schedule Versioning**: `ClassSchedule` tracks `ACTIVE | PENDING | ARCHIVED` with `effectiveFrom`/`effectiveTo` and `ScheduleSession` snapshots so timetable edits never rewrite historical attendance.
- **Local JWKS Google Sign-In & Email OTP**: Internal Email + Password login (`POST /auth/login`) signs in directly without OTP, while internal **Continue with Google** (`POST /auth/google`) verifies Google ID tokens locally against Google's JWKS and requires a single-use 6-digit email OTP (`OTP_ENABLED=true` in production).
- **Payroll as a Sub-App of Finance**: `/payroll` lives under `/finance` (`FINANCE_SUBMODULES`).

## 2026-12-14 — BuilderPros Monorepo Split & `@hinthar/sdk` Boundary

- **Decision**: Consolidate the separate backend and frontend repositories into **one TypeScript monorepo** modeled after `theBuilderPros/TheFlutterBuilderProsApp`: unified root `AGENTS.md` + `context/` + `docs/<sub-feature>/`, pure `packages/hinthar-sdk` (`@hinthar/sdk` enforced by `sdk-import-boundary.test.mjs`), `apps/core-backend`, `apps/internal-admin` (`constant/`, `core/`, `features/<mini-app>/`), and target `apps/external-mobile`.
- **Reason**: Eliminates cross-repo TypeScript contract drift across Backend, Internal Web, and the upcoming External Mobile app while enforcing strict feature modularity and a single source of documentation truth.
- **Consequences**: All tasks run and verify from the monorepo root (`npm run test:sdk`, `npm run typecheck`, `npm run lint`, `npm run test:smoke`) and update the single root `context/` folder.

## 2026-12-14 — Shwe Padauk Single-Campus Default Mode (`CMP-SP`)

- **Decision**: Operate in single-campus default mode for **Shwe Padauk (`CMP-SP`)** first: defer multi-campus UI selectors while resolving `CMP-SP` automatically in `ScopeGuard` and `BaseScopedRepository` whenever a staff user's `campusId` is `null`.
- **Reason**: All `162` real students, `23` classes, and `285` schedules belong to Shwe Padauk; previously, `campusId: null` on seeded staff caused `ScopeGuard` to block non-admin roles with `403`.
- **Consequences**: Operational staff (`RECEPTION`, `GATE_KIOSK`, `STUDENT_SERVICE_ADMIN`, `ACADEMIC_ADMIN`, `FINANCE_ADMIN`) work immediately on Shwe Padauk data while `campusId` remains populated in PostgreSQL for zero-rework multi-branch expansion later.

## 2026-12-14 — Retirement of `admin@hinthar.edu.mm` & Two-Place `SUPER_ADMIN`-Only Account Creation

- **Decision**: Permanently delete `admin@hinthar.edu.mm`, promote `kthu00415@gmail.com` to `StaffRole.SUPER_ADMIN`, restrict **all** internal account creation/management exclusively to `SUPER_ADMIN`, and split creation across **two separate places**:
  1. `/staff-accounts` (`POST /api/v1/auth/staff`) for `ADMIN` and operational staff (`SUPER_ADMIN` forbidden).
  2. `/super-admins` inside `/profile` (`POST /api/v1/auth/super-admins`) requiring the caller's current `SUPER_ADMIN` password + `ConfirmModal` + `AuditLog`.
- **Reason**: Prevents accidental or unauthorized creation of `SUPER_ADMIN` or `ADMIN` accounts and eliminates default/shared `admin@hinthar.edu.mm` credentials.
- **Consequences**: Regular `ADMIN` accounts manage daily school operations but receive `403` on `/auth/staff` and `/auth/super-admins`.

## 2026-12-14 — Single Subject Truth (`Course`), Zero-Loss `onDelete: Restrict`, and Target Expo React Native SuperApp

- **Decision**:
  1. Retire unused `Subject` and `ClassSubject` (`0` rows) so `Course` (`37` rows) is the sole subject table, paired with `StudentSubjectEnrollment`.
  2. Replace `onDelete: Cascade` on historical evidence tables with `onDelete: Restrict` + `deletedAt` soft-deletes.
  3. Keep `apps/internal-admin` as a **Next.js 16 Web App** for office staff (removing `/portal` from it) and target **React Native (`Expo`)** (`apps/external-mobile`, Android APK/Play Store + iOS App Store) for Students, Parents, and Teachers with native `DevicePushToken` (`EXPO | FCM | APNS`) notifications triggered on Gate `CheckIn` confirmation, `ONLINE`-only exam answer-photo uploads, and frozen Finance rules pending Finance team interview.
- **Reason**: Native Expo mobile delivers reliable KBZPay-style lock-screen arrival alerts on both Android and iOS without Safari PWA home-screen workarounds, while scoping file storage strictly to `ONLINE` exams avoids storage bloat.
- **Consequences**: `POST /api/v1/attendance/commit` already records `GATE_ARRIVAL` parent `Notification` rows in PostgreSQL; live FCM/APNs push dispatch and `apps/external-mobile` screens will be built in the next phase.

## 2026-12-14 — Event Announcements & Direct Student Notices Policy (Target Design)

- **Decision**:
  1. **Recipients for Direct Student Notices**: Every individual student notice/warning automatically notifies **both the Student AND their linked Parent(s)**.
  2. **Sender Authority**: Owned by **`STUDENT_SERVICE_ADMIN`** (plus `ADMIN` / `SUPER_ADMIN` by hierarchy); **`TEACHER` cannot send** student notices or broadcast announcements.
  3. **Phase-1 Delivery Mode**: Persist announcements, student notices, and `Notification` records in **PostgreSQL only** (no email blast right now) until `apps/external-mobile` delivers native push notifications.
- **Reason**: Keeps official disciplinary/attendance notices controlled by Student Service with automatic parent visibility while avoiding premature email spam before the mobile app launches.
- **Consequences**: Implementation is queued in `context/progress-tracker.md` after the initial GitHub repository setup.

## 2026-12-14 — Phased Product Scope & Teacher Exam Mark Editing

- **Decision**:
  1. **Delivery Order**: Phase 1 targets **internal office users** (`apps/internal-admin` + `apps/core-backend`); complete Phase 1 hardening (**Rotate/Revoke QR Card**, **Pagination**, **Swagger Docs**, **automated tests**) **before** starting Phase 2 (`apps/external-mobile` for **Students, Teachers, and Parents**).
  2. **Teacher Exam Marks**: Teachers **enter and can edit** student exam marks for their assigned courses (edits recorded in `AuditLog` for zero-data-loss traceability).
- **Reason**: Stabilizes the API contract and operations layer before building the mobile SuperApp, while matching Hinthar's classroom workflow where teachers own their exam marks.
- **Consequences**: Captured as the authoritative product spec in [`../docs/scope-and-spec.md`](../docs/scope-and-spec.md).

## 2026-12-14 — Retirement of Docker Deployment Path

- **Decision**: Remove unused Docker files (`deploy/docker-compose.yml`, `apps/*/Dockerfile`, `apps/*/.dockerignore`) and standardize `deploy/README.md` on **non-Docker deployment** (Managed Cloud: Vercel + Render/Railway + Neon Postgres, or Single Linux VPS with Node 22 + PostgreSQL 16 + `systemd` + Nginx).
- **Reason**: Docker is not required for Hinthar's deployment target and maintaining an unused `docker-compose.yml` caused documentation contradictions and workspace-hoisting build drift.
- **Consequences**: `deploy/README.md` is now the single authoritative deployment runbook with zero Docker contradiction across `docs/` and `context/`.

## 2026-12-14 — Split Back to Standalone Micro-Repositories (`Hinthar-core-backend` & `hinthar-student-service-admin`)

- **Decision**: Keep `KbeforeT/hinthar-education-superapp` on GitHub as a read-only monorepo backup, and operate day-to-day in **two standalone repositories** connected to their original GitHub remotes (`KbeforeT/Hinthar-core-backend` and `KbeforeT/hinthar-student-service-admin`) with shared SDK contracts inlined into `hinthar-student-service-admin/src/lib/sdk/`.
- **Reason**: Matches the maintainer's familiar standalone repo workflow (`npm install` + `npm run dev` per project, zero workspace hoisting) while preserving 100% of today's new features, tests, security fixes, and commit history.
- **Consequences**: Each repository has its own `package-lock.json`, `node_modules`, and `.github/workflows/ci.yml`.

## 2026-12-14 — DB-Backed `tokenVersion`, Live `PortalJwtGuard` Revocation, and Split `JWT_SECRET`

- **Decision**:
  1. Remove in-memory `SERVER_BOOT_ID` (`src/common/boot-id.ts`) and add `StaffUser.tokenVersion Int @default(1)` (migration `20261214142655_add_staff_token_version`). Increment `tokenVersion` on password change, admin password reset, and account deactivation.
  2. Require `payload.aud === "internal"` explicitly in `JwtAuthGuard` and rethrow explicit `UnauthorizedException` messages.
  3. Add live DB verification to `PortalJwtGuard` (reject deleted/frozen students, deleted parents, and deleted/archived teachers immediately).
  4. Rotate `hinthar-student-service-admin/.env.local` `JWT_SECRET` so it differs from `Hinthar-core-backend/.env`.
- **Reason**: `SERVER_BOOT_ID` logged out all users on every restart and blocked multi-instance horizontal scaling; signature-only portal tokens let frozen students retain access for 24h; sharing `JWT_SECRET` let the frontend env sign backend/portal tokens.
- **Consequences**: Sessions survive server restarts and revoke immediately on deactivation/password change. Users signed in before migration must sign in once to receive a `tokenVersion` claim.

## 2026-12-14 — Explicit `Asia/Yangon` Calendar Date Rule

- **Decision**: Pin all business calendar date/month/hour calculations to `Asia/Yangon` (`+06:30`) via `schoolDate()`, `schoolMonth()`, and `getSchoolTimeParts()` on both backend (`src/common/utils/date.util.ts`) and frontend (`src/lib/date-utils.ts`), pin `Environment=TZ=Asia/Yangon` in systemd units, and validate attendance `date` DTOs with `@Matches(/^\d{4}-\d{2}-\d{2}$/)`. Keep pure UTC cursor arithmetic only for looping over already-parsed `YYYY-MM-DD` strings.
- **Reason**: Mixing server-local, UTC, and browser-local clocks corrupts date keys (`CheckIn.date`, `DailyArchive.date`, finance months) and shifts the 4:30 PM auto-archive by 6.5 hours on a UTC Linux VPS.
- **Consequences**: Consistent date/month bucketing across local Windows dev and UTC Linux production, and a clean contract for future `.csv` data import/export.

## 2026-12-14 — Shwe Padauk Pilot Scope & Deferred Multi-Campus `DailyArchive`

- **Decision**: Keep `DailyArchive` and attendance queues single-campus for the **Shwe Padauk (`CMP-SP`)** pilot (deferring `DailyArchive.campusId` schema migration until a second campus goes live). Record `.csv` import/export as a planned future onboarding feature.
- **Reason**: Avoids unnecessary schema churn and operational complexity during the single-campus pilot while keeping multi-campus boundaries enforced on `teachers` and `parents`.
- **Consequences**: `teachers` and `parents` are now fully campus-scoped via `ScopeGuard`; `DailyArchive` multi-campus migration stays on the post-pilot backlog.

## 2026-12-15 — Reference Patterns, No HR Module, Role-Scoped Dashboard & Snapshot-Stamped PDF Reports

- **Decision**:
  1. Adopt **ideas only** (not code) from open-source SMS references (`4jean/lav_sms`, `adigunsherif/Django-School-Management-System`, `SkyCascade/SkyLearn`, `Yogndrr/MERN-School-Management-System`): keep `StudentEnrollment` as the core `student × academicYear × class` link, read-only closed `AcademicYear`s, append-only Finance ledger (`onDelete: Restrict`), and permission-scoped roles.
  2. **Explicitly exclude any HR module / HR Admin role** (no payroll/leave/contracts HR domain). Internal staff account creation stays exclusively with `SUPER_ADMIN` (`/staff-accounts` and `/super-admins`).
  3. Add a dedicated backend **`ReportsModule` (`src/reports/`)** providing:
     - `GET /api/v1/reports/dashboard?academicYearId=` — role-scoped live record KPIs (`FINANCE_ADMIN` / `ADMIN` / `SUPER_ADMIN` see finance metrics; `SUPER_ADMIN` sees staff account counts by role).
     - `GET /api/v1/reports/academic-years/:academicYearId/classes/:classId/students/:studentId` — consolidated per-year, per-class, per-student JSON record.
     - `GET /api/v1/reports/academic-years/:academicYearId/classes/:classId/students/:studentId/pdf` and `.../classes/:classId/pdf` — real binary A4 PDF exports generated with a zero-dependency TypeScript PDF builder (`src/reports/simple-pdf.util.ts`), stamped with generation timestamp (`Asia/Yangon`), generator email, and academic-year lock state (`CLOSED` / `ACTIVE`).
  4. Surface these in `hinthar-student-service-admin` via a `/api/reports/[...path]` BFF proxy, a role-scoped `DashboardSummaryStrip` on Admin Hub (`/`), and a `StudentYearlyReportPanel` inside `/students/[id]`.
- **Reason**: Existing Hinthar repositories already cover relational enrollment history, closed academic years, append-only finance, and `SUPER_ADMIN` staff account creation; the two real gaps were a live record-filled role-scoped dashboard and downloadable PDF exports of yearly student/class records.
- **Consequences**: Zero new npm dependencies required for PDF export (works cleanly on Windows dev, Linux `systemd`, and CI without Chromium/Python). Finance fields stay strictly omitted for roles outside `SUPER_ADMIN`, `ADMIN`, and `FINANCE_ADMIN`.

## 2026-12-15 — Shwe Padauk Student Service Process & Detailed Traceable Yearly Records

- **Decision**:
  1. Persist the Shwe Padauk Student Service process (O Level `18mo` / `15mo` payment / `K, L` / `Term 1 → Final 1 → Final 2`; A Level `23mo` / `4mo` payment / `D, E, F, G` / `Jan, May, Oct` split papers; `German` & `Chinese` language classes; `08:30–16:15` phone custody; **3-day unexcused absence escalation**; teacher advance **`L`** marking; **weekly Finance check + 25th payroll cutoff**) in [`docs/shwe-padauk-student-service-and-yearly-records.md`](../docs/shwe-padauk-student-service-and-yearly-records.md) (and Word `.doc`) and `context/project-overview.md`.
  2. Enforce **detailed, traceable per-academic-year records (never summary-only)**: summary KPIs are always derived from immutable/auditable row-level records (`StudentEnrollment`, `CheckIn`, `StudentSessionAttendance`, `ScheduleSession`, `TeacherSessionAttendance`, `ExamMark`, `StudentInvoice`, `InvoicePayment`, `AuditLog`) locked read-only on closed years.
- **Reason**: Matches Shwe Padauk's real day-to-day Student Service and Finance audit operations where disputes require row-level traceability.
- **Consequences**: Next high-value builds are the **3-Day Unexcused Absence Alert**, **25th Payroll Cutoff detail sheet/PDF**, and **row-level detail tables** inside yearly student/archive exports.

## 2026-12-15 — PDF Latin-Only Rule, Yangon Finance Month Boundary & Per-Year Frozen Status

- **Decision**:
  1. **PDF Exports Are Latin-Only (Accepted P2)**: Zero-dependency Helvetica base14 PDFs (`src/reports/simple-pdf.util.ts`) render non-ASCII (e.g., Myanmar) script as `?`. Current school data is Latin-only; staff must use transliterated names for printed PDFs or use **UTF-8 BOM CSV exports** for Myanmar/Unicode text until a Unicode font is embedded.
  2. **Finance Month Boundary (`P1` Fixed)**: `FinanceService.getMonthlySummary` now slices calendar months at **`+06:30` (`Asia/Yangon`)** via `yangonMonthUtcRange(month)` instead of UTC midnight.
  3. **Canonical Snapshot Hash**: `computeSnapshotHash` recursively sorts object keys before SHA-256 hashing so `ReportSnapshot` hashes are deterministic and defensible.
  4. **Per-Year Frozen Status**: `StudentManagementService.setFrozen` updates `StudentEnrollment.status` only for **open/active** academic years (`academicYear: { isClosed: false }`), and `getAcademicYearArchive` reads `enrollment.status` so closed past years preserve their exact historical active/frozen counts.
  5. **Repo Naming Alignment**: Workspace folders are `Hinthar-core-backend`, `internal-app` (GitHub: `KbeforeT/Hinthar-internal-app`; `package.json` `name` retained as `hinthar-student-service-admin` for compatibility), and planned `external-mobile` (*not yet built*).
- **Reason**: Resolves the last P1 reporting bug, prevents historical status corruption when students are frozen in future years, and documents known release limitations explicitly.
- **Consequences**: `test:smoke`, SMTP, Google OAuth, interactive browser flows, PDF visual inspection, and backup/restore drill remain explicitly labeled **`unverified`** until executed once against live services.

## 2026-12-15 - Record & Seal Model (Student, Teacher, Month, Year)

- **Decision**:
  1. **Freeze = left the school**, scoped to **one academic year**. The enrollment row keeps the student's class and history; a returning student reuses the same `Student.id` / `uniqueCode` with a new `ACTIVE` enrollment. `Student.isFrozen` becomes legacy/derived.
  2. Truth moves onto `StudentEnrollment`: `status` (`ACTIVE | PROMOTED | FROZEN`) plus `leftAt`, `leftReason`, `leftRecordedBy`, `leftNote`, `leftDateEstimated`. There is exactly **one** freeze write path; the duplicate `POST /students/:id/freeze` is retired or delegated.
  3. Closed year is **payments-only**: `InvoicePayment` and `AuditLog` remain writable; everything else is read-only. Reopen is **SUPER_ADMIN only** with a reason; the old seal becomes `SUPERSEDED` and re-closing writes **seal v2**.
  4. Add **`PeriodRecord`** (student/teacher/school x month/year, full row-level `payloadJson`, canonical hash) and **`SealAction`** (month and year, versioned manifest + root hash). **Every month is sealed automatically** at 00:05 `Asia/Yangon` on the 1st; the year uses **preview -> close & seal**.
  5. Sealed totals never change. A payment received after close is sealed in **the month it was paid** and shown on the older record as a marked "post-close payments" line.
  6. Official output is a **printed, signed and stamped PDF** with a document number, seal version and root hash, plus a QR that opens a **public status-only verify page** (no names, marks or finance).
  7. Retention: forever in the database, plus one **sealed yearly bundle** (PDFs + CSV + manifest + root hash) stored off-system.
  8. Full specification: [`../docs/record-and-seal-design.md`](../docs/record-and-seal-design.md). Implementation is **planned only** (Phases 0-4, 13 days estimate); no schema or code change is applied by this decision.
- **Reason**: The current yearly record mixes today's `Student.isFrozen` into historical years, two freeze endpoints disagree, a record can be generated for a class the student was never in, attendance includes students after they left, and the "snapshot" stores totals rather than row-level detail. These are record-integrity defects, not display bugs, and they conflict with the "data is gold" requirement.
- **Consequences**: `reports.service.ts` yearly record and archive must read per-year enrollment state; attendance denominators stop at `leftAt`; `ReportSnapshot` (summary) is superseded by `SealAction` + `PeriodRecord` for record purposes. Migration backfills existing frozen students with an estimated `leftAt` from last activity, flagged for staff correction.

## 2026-12-16 — Google-Sheet Student Database Architecture, Separate `INACTIVE` Lifecycle & Permanent Closed-Year Snapshots

- **Decision**:
  1. **Extend Existing Relational Models**: Keep `Student` permanent (`uniqueCode` `HTL-xxx`, adding `address`, `remark`, `statusChangedAt`, `statusReason`, `statusChangedBy`), link `StudentSubjectEnrollment` directly via `enrollmentId` to `StudentEnrollment` (`unique(studentId, academicYearId)`), and keep `Course` (`37` rows) as the single subject lookup table.
  2. **Separate `INACTIVE` ("Left School") from `FROZEN`**: Keep `setStudentFrozen` and `/frozen-students` completely unchanged. Manage `INACTIVE` / `Reactivate` separately (`ADMIN` role, `setStudentInactive`, hiding `INACTIVE` from active lists, gate check-in, attendance rosters after `inactiveAt`, and new invoices while displaying greyed-out rows with last taken subject chips on class sheets and exports).
  3. **Strict `ACADEMIC_ADMIN`-Only Permanent Year Close + `EnrollmentSnapshot` + PostgreSQL Triggers**: Restrict `POST /api/v1/academics/years/:id/close` strictly to `ACADEMIC_ADMIN`, require confirmation + mandatory reason when closing before `endDate`, permanently disable `/reopen`, write per-enrollment `EnrollmentSnapshot` rows on close, and enforce read-only immutability in both NestJS API services and PostgreSQL `BEFORE UPDATE/DELETE/INSERT` triggers. Closed years read and export strictly from `EnrollmentSnapshot` so later `Student` edits in future batches never alter archived years.
- **Reason**: Replaces the manual *"IG - L Student Database"* Google Sheet while guaranteeing zero historical corruption across multi-year student lifecycles.
- **Consequences**: Documented in [`../docs/student-database-sheet-guide.md`](../docs/student-database-sheet-guide.md) and verified by 13 guard tests, 49 domain unit tests, and live PostgreSQL trigger tests.






## 2026-12-16 - Teaching Hours: One Shared Calculator, Calendar-Default Month, and Payroll Reference

- **Decision**:
  1. `src/teaching-hours/teaching-hours.calculator.ts` is the only place attendance statuses and minutes become teaching hours. Reports, exports, Payroll, and future snapshots must call `calculateTeachingHours()` / `TeachingHoursService` instead of re-implementing the math.
  2. **Hour unit**: 1 teaching hour = 60 minutes (`90 min = 1.5 h`, `45 min = 0.75 h`), shown as both a decimal and `Xh Ym`. No 45/50-minute period conversion.
  3. **Counted statuses**: `PRESENT`, `LATE`, `SUBSTITUTE`. `ABSENT`, `LEAVE`, `EXCUSED` = 0. A session with no attendance row stays visible as `UNKNOWN` with 0 hours so the summary can disclose unmarked work.
  4. **Combined classes**: one session per effective teacher + date + start + end, labelled `"K2B + K4"` and counted once. Cross-level combinations group under `"Mixed levels"`.
  5. **Substitutes**: the effective teacher is `ScheduleSession.actualTeacherId` when present, otherwise the attendance teacher. The substitute receives the hours; the original teacher receives 0 and the row keeps `substitutedForTeacherId`.
  6. **Level is class truth**: level comes from `ClassGroup.levelId`, never from a duplicate class-level text column or the student.
  7. **Month window**: calendar month is the default (keeps current Payroll totals). The 26th-to-25th payroll cutoff is an explicit `monthMode = CUTOFF_26_25` option. Both share `resolveMonthWindow()`.
  8. **Scope of Step 2**: calculator + loader + indexes + unit tests only. Existing `/api/academics/*` and `/api/reports/*` endpoints and screens stay untouched until the report API step. Payroll lock/snapshot work is deferred to the payroll step.
- **Reason**: Teacher hours were previously calculated in separate places (`academicsReports.teacherHours`, teacher-session lists, report detail), which risks different totals for the same month and makes moving the report out of Payroll unsafe.
- **Consequences**: Payroll must be refactored onto the shared service and proven unchanged (except substitute hours moving to the substitute) before its hours panel is removed. `SUPER_ADMIN`/`ADMIN`/`FINANCE_ADMIN` may see rates; the hours report itself never contains money. Finance gets a read-only `/teaching-hours` view.


## 2026-12-16 - Teaching Hours Report Layout: One Class Table per Class

- **Decision**:
  1. The report is **teacher-first**. The user picks one teacher, then a date range/month, academic year, level, and class.
  2. **Level is not a separate grouping table.** Each class gets its **own small table**, and the table title is `level title — class` (for example `IAL — IAL G`, `IGCSE O Level — K2B + K4`). A teacher with 3 classes gets 3 tables.
  3. Each class table lists that teacher's **actual timetable lines**: date, time (`08:30–10:00`), subject, status, and hours. `ABSENT` / `LEAVE` / `EXCUSED` lines stay visible with 0 hours.
  4. Each class table has a **class subtotal**; the teacher has an **overall total** equal to the sum of counted class sessions. A combined class remains **one** table and is never copied into both classes.
  5. The flat session list is a **separate detail appendix**, not mixed into the class summary tables.
- **Reason**: The previous Payroll cutoff PDF mixed every level and class in one long session list, so a reader could not answer "how many hours did this teacher give to IAL G versus K2B?" without manual filtering.
- **Consequences**: `buildTeachingHoursReport()` in `src/teaching-hours/teaching-hours-report.ts` owns this shape; the UI and future PDF/Excel must consume it rather than re-grouping raw sessions. `FINANCE_ADMIN` sees the same read-only layout with no rates or money.


## 2026-12-16 - Teaching Hours Exports Reuse the Report Shape

- **Decision**: The PDF and Excel exports are generated from `buildTeachingHoursReport()` output, not from raw sessions and not with separate grouping logic.
- **Layout**: The PDF prints the teacher summary, then one section per class table (date, time, subject, status, hours, class subtotal), then the flat appendix. The Excel workbook keeps the same stacked class tables on a `Summary` sheet and puts the flat list on a separate `Appendix` sheet.
- **Money**: Neither export includes hourly rates, pay, or MMK values, so `FINANCE_ADMIN` can download the same file.
- **Reason**: A reader must be able to answer "how many hours went to this class?" from the export exactly as on the screen, and combined classes must never be counted twice.
- **Consequences**: Any future layout change belongs in `teaching-hours-report.ts` so the screen, PDF, Excel, and Payroll stay aligned.


## 2026-12-16 - Per-Person + Per-Level Payrates & Clean Teaching Hours Print/Export

- **Decision**:
  1. Never combine O-Level and A-Level in the same combined-class slot, so each session belongs to one `AcademicLevel`.
  2. Support per-person + per-level hourly payrates via `TeacherLevelRate(teacherId, levelId, hourlyRate)` with fallback to `Teacher.hourlyRate`.
  3. Show per-level hours (`hoursByLevel`) on Teaching Hours reports/exports for Student Service verification (no MMK pay), and omit the full timetable `Appendix` dump and `RULE_NOTE` helper text from Teaching Hours UI, PDF, and Excel.
- **Reason**: Payrates differ per teacher and per academic level (e.g., A-Level vs O-Level), and Student Service needs clean per-level hour verification without clutter or full-timetable appendix printouts.
