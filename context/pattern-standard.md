# Pattern Standard — Hinthar SMS (v2 SSOT)

| Field | Value |
| :--- | :--- |
| **Status** | Adopted |
| **Version** | 2.0 |
| **Date** | 2026-12-29 |
| **Scope** | `Hinthar-core-backend` (NestJS 11 + Prisma 6) and `Hinthar-internal-app` (Next.js 16 + React 19 BFF), plus planned `external-mobile` |

## 1. Core Principles

| ID | Principle | Consequence if ignored |
| :--- | :--- | :--- |
| **P1** | One fact, one home. Every domain fact (`Subject`, `User`, `Enrollment`) has one canonical table. | Competing tables cause mismatched reports. |
| **P2** | Time and money use native/explicit types (`DateTime` or validated `YYYY-MM-DD` / `HH:mm` strings, `Decimal`). | Broken interval queries and rounding bugs. |
| **P3** | History is append-only (`Enrollment`, `ActionLog`, `PayrollLine`, `Payment`). | Historical state becomes unrecoverable. |
| **P4** | The past is immutable (re-enrollment inserts a new `Enrollment`; past `TeacherAttendance` & `Payroll` stay intact). | Timetable/enrollment edits rewrite past records. |
| **P5** | Integrity lives in PostgreSQL (`@@unique`, `onDelete: Restrict`). | Race conditions and cascading erasure. |
| **P6** | Multi-step mutations run inside `prisma.$transaction`. | Half-written check-ins, enrollments, or payroll rows. |
| **P7** | Internal web console (`Hinthar-internal-app`) != External portal (`external-mobile`) over one core API. | Internal admin workflows leak to end users. |
| **P8** | Fail closed (no JWT secret fallbacks, no `"ADMIN"` role fallbacks, deny-by-default `RolesGuard`). | Privilege escalation on missing claims. |
| **P9** | Small units & feature folders (`src/features/<feature>/`, SRP NestJS modules). | God files block testing and review. |
| **P10** | Zero hard deletes on historical records (`onDelete: Restrict` and status/soft-archive flags). | One delete destroys audit evidence. |

## 2. Normative Rules (Summary)

- **Super Admin Isolation**: Only `SUPER_ADMIN` may create internal staff accounts (`POST /users/staff`), reset staff passwords (`POST /users/staff/:id/reset-password`), manage `Campus` records, or read `ActionLog`.
- **Combined-Class Teacher Payroll Rule**: Simultaneous multi-class teaching sessions for the same teacher/date/time count once (`PayrollService.deduplicateCombinedSessions`).
- **Fail-Closed Auth & Roles**: `JwtAuthGuard` verifies `JWT_SECRET` (no fallback) plus `User.isActive` and `User.tokenVersion`; `RolesGuard` rejects routes missing `@Roles(...)` and permits only declared `UserRole` values (with `SUPER_ADMIN` bypass).
- **Client Transport**: Internal web calls in `Hinthar-internal-app` MUST go through Next.js `/api/*` BFF proxy routes (`backendFetch` / `apiFetch`); client components MUST NOT call `BACKEND_API_URL` directly.

## 3. Active Legacy / Transition Exceptions Register

| ID | Current Debt | Location | Remediation Target |
| :--- | :--- | :--- | :--- |
| **EX-01** | Calendar dates/times stored as `String` (`YYYY-MM-DD`, `HH:mm`) | `Schedule`, `CheckIn`, `StudentAttendance`, `TeacherAttendance`, `ExamTimetable`, `Payroll`, `Payment` | Enforce `Asia/Yangon` formatting & regex DTO validation everywhere |
| **EX-02** | Legacy role names (`ADMIN`, `GATE_KIOSK`, `RECEPTION`) still referenced in some frontend helpers/routes | `Hinthar-internal-app/src/components/AuthProvider.tsx`, `src/lib/sdk/constants/roles.ts` | Align remaining UI helpers strictly with the 7 `UserRole` values in `prisma/schema.prisma` |
| **EX-03** | Legacy `/api/courses` BFF route and `PLANNED_FEATURES` placeholder pages exist in `src/app/` | `Hinthar-internal-app/src/app/` | Remove obsolete `/courses` proxy or wire planned modules when implemented |

## 4. Changelog

| Version | Date | Change |
| :--- | :--- | :--- |
| `1.0` | 2026-12-12 | Initial backend & frontend pattern standards |
| `1.1` | 2026-12-14 | Monorepo standards, `SDK-01`, `SEC-09`, `apiFetch` |
| `2.0` | 2026-12-29 | Updated scope/tables/exceptions for standalone v2 SSOT two-repo architecture (`Hinthar-core-backend` + `Hinthar-internal-app`) |
