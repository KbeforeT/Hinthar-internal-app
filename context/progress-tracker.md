# Progress Tracker

Last updated: 2026-12-14

## Completed Work

- [x] **Core Backend & Shwe Padauk Dataset Baseline**: NestJS 11 + Prisma 6 + PostgreSQL (`162` students, `37` courses, `23` classes, `41` teachers, `285` schedules, `1,903` sessions, `9,140` attendance rows), on-demand QR generation, schedule versioning, and combined-cohort teacher deduplication.
- [x] **Phase A1 — Account Governance & Auth Hardening (2026-12-14)**:
  - Permanently deleted `admin@hinthar.edu.mm` from PostgreSQL, `seed.ts`, and `smoke-test.mjs`.
  - Added `StaffRole.SUPER_ADMIN`, promoted `kthu00415@gmail.com` to `SUPER_ADMIN`, and assigned `CMP-SP` (`Shwe Padauk`) to operational staff accounts.
  - Built two strictly separated `SUPER_ADMIN`-only account flows: `/staff-accounts` (`POST /auth/staff`) and `/super-admins` (`POST /auth/super-admins` with current-password re-verification + `AuditLog`).
  - Removed `role || "admin"` privilege fallback and `window.fetch` monkey-patching (`apiFetch` + declarative `role-menu-registry.ts`).
- [x] **Phase A2 & A3 — Zero Data Loss, `Course` Unification & Mobile Push Schema (2026-12-14)**:
  - Applied migration `20261213181931_superadmin_zero_loss_course_unification` (`onDelete: Restrict` + `deletedAt` soft-deletes across historical tables).
  - Retired unused `Subject` and `ClassSubject` (`0` rows) in favor of `Course` (`37` rows) + `StudentSubjectEnrollment`.
  - Added `Notification` and `DevicePushToken` (`ANDROID | IOS | WEB` / `EXPO | FCM | APNS`) and wired `GATE_ARRIVAL` parent notifications into Reception `POST /attendance/commit`.
  - Removed external `/portal` page and `/api/portal` proxy from `apps/internal-admin`.
- [x] **Phase B — BuilderPros Monorepo Split (2026-12-14)**:
  - Restructured into root `AGENTS.md`, unified `context/`, `docs/superadmin-accounts-sub01/`, `packages/hinthar-sdk/` (with zero-framework import-boundary test), `apps/core-backend/`, `apps/internal-admin/`, target `apps/external-mobile/`, and root `deploy/docker-compose.yml`.

- [x] **Gate A Code-Level Security Fixes (2026-12-14)**:
  - Saved [`../docs/security-review.md`](../docs/security-review.md) and linked it from `current-state.md`.
  - Hardened `apps/core-backend/prisma/seed.ts` (unique random password per newly created operational account; no shared `SUPER_ADMIN` hash) and cleaned `apps/core-backend/.env.example`.
  - Added break-glass CLI `apps/core-backend/scripts/reset-staff-password.ts` (`npm run staff:reset-password -w hinthar-core-backend`).
  - Upgraded QR token entropy from `randomBytes(4)` to `randomBytes(16)` in `students.service.ts`, removed `api.qrserver.com` fallback in `apps/internal-admin/src/app/page.tsx`, and cleared PII `localStorage` stores on logout in `AuthProvider.tsx`.
  - Added 8-test guard unit suite `apps/core-backend/scripts/test-guards.mjs` (`npm run test:guards`).
- [x] **Initial GitHub Monorepo Push & Root CI Workflow (2026-12-14)**:
  - Pushed unified monorepo to private remote `KbeforeT/hinthar-education-superapp`.
  - Added root [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) covering `sdk-and-backend` (`test:sdk`, `typecheck`, `build:backend`, `test:guards`, `prisma migrate deploy` + `migrate diff`) and `internal-admin` (`typecheck:admin`, `lint`, `build:admin`). Verified green on GitHub Actions.
- [x] **Hardening, Decomposition & Timezone Pass (2026-12-14)**:
  - **Git index recovery (P0)**: Restored wiped git index via `git reset` in both repos (`134` backend / `123` frontend tracked files; awaiting manual review & commit).
  - **Auth & revocation**: Applied migration `20261214142655_add_staff_token_version`, replaced `SERVER_BOOT_ID` with DB-backed `StaffUser.tokenVersion`, enforced `aud === "internal"` and explicit `UnauthorizedException` rethrows in `JwtAuthGuard`, added live DB verification in `PortalJwtGuard`, and rotated frontend `JWT_SECRET` so it differs from backend.
  - **Multi-campus & DTO validation**: Applied `ScopeGuard` to `TeachersController`/`TeachersService` (plus `UpdateTeacherDto` replacing `Record<string, any>`) and `ParentsController`/`ParentsService`, and blocked updating soft-deleted teachers.
  - **Timezone & validation**: Unified `Asia/Yangon` helpers (`schoolDate`, `schoolMonth`, `getSchoolTimeParts`) across backend & frontend, replaced UTC "today/month" call sites, pinned `Environment=TZ=Asia/Yangon` in both systemd templates (with updated two-repo paths), and added `@Matches(/^\d{4}-\d{2}-\d{2}$/)` to `CommitCheckInDto.date` and `ArchiveDailyDto.date`.
  - **Finance & hygiene**: Switched invoice numbers to `crypto.randomBytes(4)` + Yangon year-month, scoped `getMonthlySummary.outstandingMmk` to the requested month (+ added `allTimeOutstandingMmk`), gated Swagger startup log to `!isProd`, removed stale comment in `app.module.ts`, and made `backend-fetch.ts` `502` message port-agnostic.
  - **Modularity**: Split 3,014-line `academics.service.ts` into a thin facade + 5 sub-services + `academics-shared.ts`; extracted `types.ts`, 2 modals, 8 table components, and 8 drawer form components from `academic-setup/page.tsx` (`3,598 → 1,942` lines).
  - **Tests & docs**: Expanded `test:guards` to **12 / 12** and `test:domain` to **17 / 17** (adding `tokenVersion`, missing `aud`, frozen student portal, cross-campus `teachers`/`parents`, and fixed-instant `Asia/Yangon` boundary tests); synced `AGENTS.md` and `context/` files to the two-repo reality.

## Active Blockers / Pending External Input

- **Finance Requirements Pending (Fees/Invoices/Expenses Only)**: `/payroll` is confirmed fine by the product owner; remaining Finance modules (billing cycle, scholarships/installments, Reception vs remote KPay flow, Parent invoice visibility) are marked with a preview-only banner on `/finance` pending Hinthar Finance department sign-off.
- **Brevo SMTP & Google OAuth Production Setup**: `SMTP_USER` / `SMTP_PASS` and authorized Google OAuth JavaScript origins remain unconfigured for live external testing.

## Identified Feature & Engineering Backlog (Do Not Forget)

Captured from the `shvrku/Hinthar-SMS` comparison and product review (2026-12-14). All items below are **planned / not yet implemented**:

- [x] **Git, GitHub & CI Pipeline**: Initial commit pushed to private repo `KbeforeT/hinthar-education-superapp`, root `.github/workflows/ci.yml` passing green on GitHub Actions.
- [x] **Event Announcements & Direct Student Notices (2026-12-14)**:
  - Added Prisma migration `20261214054658_communications_announcements_student_notices` (`Announcement` + `StudentNotice` with `deletedAt` soft-deletes) and shared `@hinthar/sdk` contracts (`packages/hinthar-sdk/src/contracts/communications.ts`).
  - Built NestJS `CommunicationsModule` (`/api/v1/communications/*`) restricted to `STUDENT_SERVICE_ADMIN` / `ADMIN` / `SUPER_ADMIN` (`TEACHER` denied `403`); publishing announcements and sending student notices transactionally write `Notification` rows in PostgreSQL (direct notices always notify **both Student & linked Parent**).
  - Built Next.js `/communications` workspace (`Notices & Events` in sidebar, type-to-search student picker), BFF proxy routes (`/api/communications/*`), and `StudentNoticePanel` inside `/students/[id]`.
- [x] **Phase 1 Quality & Hardening Pass (2026-12-14)**:
  - Declared `"@hinthar/sdk": "*"` in `apps/internal-admin/package.json` and `transpilePackages: ["@hinthar/sdk"]` + `Content-Security-Policy` (CSP) header in `apps/internal-admin/next.config.ts`.
  - Upgraded `apps/internal-admin/src/middleware.ts` to enforce session-cookie gating on protected pages (redirects unauthenticated requests to `/login`).
  - Created shared BFF helper `apps/internal-admin/src/lib/backend-fetch.ts` (`proxyToBackend` / `backendFetch`) and migrated **18 BFF routes** (`communications/*`, `schedules/*`, `students/[id]/freeze`, `students/[id]/regenerate-qr`, `courses`, `levels`, `campuses`, `guides`, `majors`, `parents`, `card-covers`).
  - Verified live Swagger OpenAPI docs at `/api/docs` (non-prod only) and tagged `communications`.
  - Added backward-compatible optional pagination + `q` search (`apps/core-backend/src/common/pagination.ts`) on `student-management`, `communications`, and `schedules`.
  - Added 11-test domain unit suite `apps/core-backend/scripts/test-domain.mjs` (`npm run test:domain` — pagination, communications Student+Parent notifications, soft-delete, `TEACHER` `403`, `generateSessions`, frozen check-in block, `GATE_ARRIVAL` parent notification, and direct password login without OTP) and wired it into `.github/workflows/ci.yml`.
- [~] **Remaining BFF Routes & Per-Module Tests**: Continue migrating the remaining legacy BFF routes to `proxyToBackend()` and expand `test-domain.mjs` as modules are touched. *(Docker deployment deferred by product decision in favor of cloud hosting or Linux `systemd`.)*
- [~] **Per-Module Automated Tests**: `test-domain.mjs` now has **11** unit tests (and both `test:guards` and `test:domain` now rebuild `dist/` automatically before running so they never test stale code); expand to payroll deduplication and real HTTP integration tests in CI next.
- [~] **Global API Pagination & Filtering (`EX-06`)**: Added backward-compatible optional `?page=&limit=&q=` on `student-management` and `communications`; extend to `attendance` and `sessions` as needed.
- [x] **OpenAPI / Swagger Docs (`@nestjs/swagger`)**: Verified live at `/api/docs` (dev only) and tagged `communications`.
- [x] **QR Token Lifecycle Controls**: Cleaned up `/api/students/[id]/regenerate-qr` via `proxyToBackend` (`PATCH /student-management/:id/regenerate-qr` already wired in `/students/[id]`).
- [ ] **Backend Analytics & Trend Endpoints**: Move dashboard KPI calculations (30-day deltas, 12-month enrollment trends, per-student/teacher summaries) into cached backend endpoints instead of frontend list aggregation.
- [ ] **Ad-Hoc / Extra Classes**: Support one-off make-up or extra class sessions outside recurring weekly `ClassSchedule` slots.
- [ ] **Remaining Gate A/B Ops Items** (see [`../docs/security-review.md`](../docs/security-review.md)): Split local `API_JWT_SECRET` vs `WEB_JWT_SECRET`, middleware-level session check + CSP, automated Certbot `--webroot` renewal + encrypted DB backups + restore drill, and monitoring/alerting.

## Next Steps

1. **Scaffold `apps/external-mobile` (Expo React Native TypeScript App)**:
   - Implement `SecureStore` `aud: "portal"` login, `DevicePushToken` registration (`Expo` / `FCM` / `APNs`), and live push dispatch for `GATE_ARRIVAL` notifications.
2. **Build Role Mini-Apps in `apps/external-mobile`**:
   - **Parent (`GUARDIAN`)**: Live Gate QR arrival push alerts + daily arrival calendar, child profile, timetable, marks, and events.
   - **Student**: QR ID card, assigned `Course` attendance %, confirmed O-Level Exam Timetable, marks, and `ONLINE`-only exam answer-photo upload (Cloudflare R2).
   - **Teacher**: Timetable, hours/attendance summary, assigned `Course` roster, text assignments, and mark entry.
   - **Internal Staff Exam Tools (`apps/internal-admin`)**: O-Level Exam Timetable `DRAFT → CONFIRMED` publisher and IAL `PearsonExamEntry` registration screen.
3. **Incremental Tech-Debt Remediation**:
   - Split `academics.service.ts` (`EX-04`) and `TeacherCohortWorkspace.tsx` (`FX-01`) into BuilderPros feature slices when next touched, and migrate `String` calendar dates (`EX-01`).
