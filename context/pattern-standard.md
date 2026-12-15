# Pattern Standard — Hinthar SuperApp

| Field | Value |
| :--- | :--- |
| **Status** | Adopted |
| **Version** | 1.1 |
| **Date** | 2026-12-14 |
| **Scope** | Entire Hinthar SuperApp Monorepo (`packages/hinthar-sdk`, `apps/core-backend`, `apps/internal-admin`, `apps/external-mobile`) |

## 1. Core Principles

| ID | Principle | Consequence if ignored |
| :--- | :--- | :--- |
| **P1** | One fact, one home. Every domain fact (`Course` = subject) has one canonical table. | Competing tables cause mismatched reports. |
| **P2** | Time and money use native types on new models (`DateTime`, `Int` minor units / `Decimal`). | Broken interval queries and rounding bugs. |
| **P3** | History is append-only (`StudentEnrollment`, `StudentSubjectEnrollment`, `AuditLog`). | Historical state becomes unrecoverable. |
| **P4** | The past is immutable (`ScheduleSession` snapshots, `AcademicYear.isClosed`). | Timetable edits rewrite past attendance. |
| **P5** | Integrity lives in PostgreSQL (`@@unique`, `onDelete: Restrict`). | Race conditions and cascading erasure. |
| **P6** | Multi-step mutations run inside `prisma.$transaction`. | Half-written check-ins or payroll rows. |
| **P7** | Internal (`aud: "internal"`) ≠ External (`aud: "portal"`). Separate client apps over one API. | Internal admin routes leak to end users. |
| **P8** | Fail closed (no secret fallbacks, no `"ADMIN"` role fallbacks, deny-by-default `RolesGuard`). | Privilege escalation on missing claims. |
| **P9** | Small units & BuilderPros feature folders (`constant/`, `core/`, `features/<mini-app>/`, `packages/hinthar-sdk`). | God files block testing and review. |
| **P10** | Zero hard deletes on historical records (`deletedAt` soft-delete + `isFrozen`). | One delete destroys audit evidence. |

## 2. Normative Rules (Summary)

- **SDK Boundary (`SDK-01`)**: `packages/hinthar-sdk` MUST NOT import `next`, `react`, `react-native`, `expo`, `@nestjs/*`, or `@prisma/client` (enforced by `npm run test:sdk`).
- **Super Admin Isolation (`SEC-09`)**: Only `SUPER_ADMIN` may create or modify internal accounts. `POST /api/v1/auth/staff` MUST reject `SUPER_ADMIN`, and `POST /api/v1/auth/super-admins` MUST require current `SUPER_ADMIN` password verification.
- **Service & Component Budgets (`SVC-01`, `FE-01`)**: New services and React components MUST NOT exceed `400` lines; split into `hooks/`, `screens/`, `services/`, and `widgets/`.
- **Client Transport (`FED-01`, `FEA-02`)**: Internal web calls MUST go through Next.js `/api/*` BFF routes via `apiFetch`; global `window.fetch` MUST NOT be monkey-patched.

## 3. Active Legacy Exceptions Register

| ID | Current Debt | Location | Remediation Target |
| :--- | :--- | :--- | :--- |
| **EX-01** | Legacy calendar dates/times stored as `String` | `Student`, `AcademicYear`, `Term`, `CheckIn`, `ScheduleSession`, `ClassSchedule` | Before date-range exam/cohort expansion |
| **EX-04** | Large legacy academic service (~3,000 lines) | `apps/core-backend/src/academics/academics.service.ts` | Split into feature services when next modified |
| **EX-06** | Unbounded `findMany` on legacy list endpoints | Student & attendance list services | Add `skip`/`take` pagination before headcount scales |
| **FX-01** | Large legacy workspace component (~97 KB) | `apps/internal-admin/src/components/TeacherCohortWorkspace.tsx` | Split into `src/features/teacher-attendance/` when next touched |
| **FX-05** | SSE stream auth ticket refactor pending | `apps/internal-admin/src/components/AuthProvider.tsx` | With realtime ticket refactor |
| **FX-06** | `localStorage` batch staging stores | `ScheduleStoreProvider.tsx`, `AttendanceStoreProvider.tsx` | With optimistic server-mutation refactor |

## 4. Changelog

| Version | Date | Change |
| :--- | :--- | :--- |
| `1.0` | 2026-12-12 | Initial backend & frontend pattern standards |
| `1.1` | 2026-12-14 | Unified into root monorepo `context/`, resolved `EX-08` (`onDelete: Restrict`), `EX-09`/`FX-09` (no secret fallback), `EX-10`/`FX-08` (no `"admin"` role fallback), `FX-03` (`apiFetch`), retired `Subject`/`ClassSubject`, and added `SDK-01` + `SEC-09` |
