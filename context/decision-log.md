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

