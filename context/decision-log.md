# Decision Log

Record durable architectural, security, and product decisions here with their date, rationale, and consequences.

## 2026-11-30 (Baseline) â€” Centralized NestJS + PostgreSQL Backend (`Hinthar-core-backend`)

- **Decision**: Consolidate school data, authentication, student directory, academic setup, scheduling, and attendance persistence into `Hinthar-core-backend` (NestJS 11 + Prisma 6 + PostgreSQL on port `8000` with `/api/v1` prefix) instead of maintaining separate databases per Next.js app.
- **Reason**: Allow `hinthar-checkin-standalone` and `hinthar-student-service-admin` (and planned future modules) to share one PostgreSQL schema (`hinthar_core`) and unified JWT authentication.
- **Consequences**:
  - `hinthar-checkin-standalone` route handlers proxy to `BACKEND_API_URL`; its local `prisma/schema.prisma` and `src/lib/prisma.ts` are legacy artifacts no longer used by runtime routes.
  - Both frontend apps depend on `Hinthar-core-backend` being reachable on port `8000` (returning `502` or `503` if down).

## 2026-11-30 (Baseline) â€” PostgreSQL-Backed `PendingScan` Queue for Multi-Station Check-In

- **Decision**: Persist Station 1 kiosk scans in the `PendingScan` table (`unique` per `studentId`) via `POST /api/v1/attendance/pending` and `GET /api/v1/attendance/pending`, rather than keeping pending scans only in browser/process memory.
- **Reason**: Support separate Gate Kiosk (`/terminal`) and Reception Verification (`/pending`) stations across devices/tabs without losing queued scans on refresh.
- **Consequences**: Reception polls `/api/pending-scans` every 2 seconds; committing a check-in atomically creates `CheckIn` and cleans up `PendingScan`.

## 2026-11-30 (Baseline) â€” Next.js BFF API Proxy Pattern

- **Decision**: Keep client components in both Next.js apps calling local `/api/*` Route Handlers instead of calling `Hinthar-core-backend` directly from the browser.
- **Reason**: Keep auth cookies `httpOnly`, avoid exposing backend tokens to client JavaScript, and allow BFF enrichment/fallback logic (e.g., merging `/attendance/roll` with `/student-management`, or falling back from `/student-management` to `/students`).
- **Consequences**:
  - `hinthar-student-service-admin` stores the backend JWT in `hinthar_access_token` alongside `hinthar_checkin_session`.
  - `hinthar-checkin-standalone` re-signs a local `hinthar_checkin_session` JWT without `role`, which currently causes `403 Forbidden` on backend `@Roles(StaffRole.ADMIN)` endpoints (tracked as an open defect in [current-state.md](./current-state.md) and [progress-tracker.md](./progress-tracker.md)).

## 2026-11-30 (Baseline) â€” Monochrome Zinc + Tailwind CSS v4 UI System

- **Decision**: Standardize both Next.js interfaces on Tailwind CSS v4 with a monochrome Zinc palette (`bg-zinc-50`, `bg-white`, `bg-zinc-900`/`950`, `font-mono` metadata/codes) and semantic status colors (`emerald`, `amber`, `sky`, `red`) for attendance states.
- **Reason**: Keep kiosk, reception, and admin views crisp, readable, and consistent across apps without introducing heavy component libraries.
- **Consequences**: Shared UI primitives are lightweight local components per app; no shared cross-repo UI package exists.

## 2026-11-30 â€” Workspace-Level `context/` and `AGENTS.md` Documentation Structure

- **Decision**: Add `AGENTS.md` and `context/*.md` at the workspace root (`c:\Users\D3LL\Desktop\The Project`) covering all three sub-projects, while preserving `hinthar-student-service-admin/AGENTS.md` (auto-managed by Next.js 16).
- **Reason**: Provide a single source of truth for product scope, verified runtime state, architecture, standards, UI conventions, decisions, and progress across all three repositories.
- **Consequences**: Every implementation task must update the affected `context/` files in the same task and report both updated context files and verification commands run.

## 2026-11-30 â€” Client-Side Editable Cover Photos on Dashboard Cards (`CoverCard`)

- **Decision**: Render hub, setup, schedule year, and check-in cohort boxes using a shared `CoverCard` component per app with 6 built-in SVG geometric cover presets and client-side image upload compressed via `<canvas>` and persisted in `localStorage` (`hinthar.boxCovers.v1` / `hinthar.checkin.boxCovers.v1`).
- **Reason**: Provide immediate photo customization directly in the card photo area without requiring backend schema or file-storage changes.
- **Consequences**: Custom card cover photos are now persisted in PostgreSQL (`CardCover` via `/api/v1/card-covers` + `/api/card-covers` BFF routes) and cached in `localStorage` (`hinthar.boxCovers.v1` / `hinthar.checkin.boxCovers.v1`) so uploaded covers sync across all Chrome profiles and devices.

## 2026-11-30 â€” Major Bundle + Per-Student Subject Override Assignment Model

- **Decision**: Retain the `Major` (`Major` <-> `Course[]`) curriculum grouping in `Hinthar-core-backend` and pair it with per-student `courseIds` assignment (`Student` <-> `Course[]`) and Cohort/Level inference inspired by the `KbeforeT/Hinthar-dashboard` Subject Catalog + per-student drop/add enrollment flow.
- **Reason**: Selecting a Major pre-selects that Major's included Subjects on the student record, while explicit `courseIds` lets administrators drop individual Major subjects or add extra electives without duplicating Major definitions.
- **Consequences**: `StudentManagementService` (`create` and `updateStudent`) auto-resolves Major courses when `courseIds` is omitted and persists exact `courseIds` whenever provided; standalone `StudentSubjectEnrollment` timetable conflict checking from `Hinthar-dashboard` is not implemented yet because `Schedule` uses cohort/teacher/room slots rather than per-student enrollment conflict queries.

## 2026-12-04 — Multi-Portal Role Architecture (Option 3)

- **Decision**: Adopt **Option 3 (Separate Portals by Audience)** as the target RBAC architecture: keep `hinthar-student-service-admin` for scoped management admins (`STUDENT_SERVICE_ADMIN`, `ACADEMIC_ADMIN`, `FINANCE_ADMIN`), lock `hinthar-checkin-standalone` stations by role/device (`GATE_KIOSK` -> `/terminal` only, `RECEPTION` -> `/pending` only, `STUDENT_SERVICE_ADMIN` -> `/`), and plan a separate user portal for `TEACHER`, `STUDENT`, and `PARENT` users.
- **Reason**: Prevents gate phones or reception tablets from ever reaching admin/financial controls, and avoids exposing internal admin UI to students, parents, or teachers.
- **Consequences**: Implementation requires expanding `StaffRole` in `Hinthar-core-backend`, adding `JwtAuthGuard` + `@Roles(...)` to all backend controllers, locking `/terminal` on gate phones, and eventually building the third end-user portal app.

## 2026-12-01 — Additive Per-Session Attendance & Academic Year Model
- **Decision:** Added AcademicYear/Term, Subject, ClassSubject, StudentSessionAttendance, TeacherSessionAttendance, and ImportBatch to Prisma without changing existing models' behavior. `AcademicLevel.stage` (e.g. IGCSE, AS, A2) and `ClassGroup.academicYearId`/`ClassSchedule.classSubjectId` are optional links. Attendance keys on existing `ScheduleSession` (one session = one dated period).
- **Reason:** Attendance is taken manually per period; teacher hours must be traceable; QR will later write the same rows (`source` = MANUAL/QR/IMPORT). Excel imports are traceable via `ImportBatch` + `sourceRow`.
- **Consequences:** Daily gate `CheckIn`/`TeacherAttendance` remain for gate-style use. One student belongs to one class (cohort). Legacy `Student.academicYear`/`className` strings are not yet migrated. Schema applied with `prisma db push` (no migrations folder).

## 2026-12-01 — Manual 0 / 0.5 / 1 Attendance Scoring & Teaching Hour Rate
- **Decision:** Manual attendance for both students and teachers defaults to `PRESENT` (`1`) and records one of three values: `1` (`PRESENT`), `0.5` (`LEAVE`, or legacy `EXCUSED`/`LATE`), or `0` (`ABSENT`). Teacher `LEAVE` (`0.5`) records half of the scheduled session minutes unless `arrivedAt`/`leftAt` are explicitly supplied.
- **Reason:** Manual entry should be fast (Present by default) while computing accurate student `%` attendance rates and teacher teaching hour rates (`minutesTaught / scheduledMinutes`) plus attendance rates (`scoreSum / sessions`).
- **Consequences:** `STUDENT_STATUSES` in `Hinthar-core-backend/src/academics/dto/academics.dto.ts` includes `LEAVE`; `GET /academics/reports/students` and `GET /academics/reports/teacher-hours` return session counts (`presentCount`, `leaveCount`, `absentCount`), `scoreSum`, and `%` rates.

## 2026-12-01 — Mixed-Major Cohort Subject Rosters, Academic Calendar Batches & Teacher Hourly Rates
- **Decision:** Linked `ClassSchedule` directly to `Course` (`ClassSchedule.courseId` auto-resolved from `subject` title/code or passed explicitly), added `AcademicYear.batchSeries` (e.g. `K Series`, `L Series`) + cohort assignment (`PATCH /academics/classes/:classId/academic-year`), and added `Teacher.hourlyRate` (`Float?`).
- **Reason:** Students inside the same cohort (`K2`, `K3`, `L1`, `L2`) take different majors and subjects; attendance for a subject must filter the cohort down to only the students taking that `Course`, while teacher attendance needs exact session durations (`1h`, `1h 30m`, or arrived/left override) multiplied by hourly rate.
- **Consequences:** `GET /academics/cohorts/:classId/subjects`, `/sessions`, `/report`, and `GET /academics/sessions/:sessionId/roster` filter by `Course` (`Student.courses` / `courseId` / `Major.courses`). `AcademicCalendar` (`/academic-year`) manages batches and cohort links without introducing a duplicate `Subject` catalog.

## 2026-12-01 — Combined-Cohort Teacher Session Deduplication & Active-Only Cohort Rosters
- **Decision:** Exclude `accountStatus = "INACTIVE"` students from `AcademicsService.getCohortStudents`, and group `ClassSchedule` / `ScheduleSession` / `TeacherSessionAttendance` rows by `(teacher, dayOfWeek/date, startTime, endTime)` in `teacherSchedule`, `teacherSessionsForDate`, and `teacherHours`, joining distinct cohort titles with `" + "`.
- **Reason:** Inactive/transferred students remain in the directory for auditability but must not lower active cohort attendance denominators; teachers frequently teach combined cohorts simultaneously (e.g. `K2A + K4`, `K2B + K3`, `K1 + K3` Biology, `K1 + K2A + K2B + K3 + K4` EFL), which share one teaching time slot and must be counted once in teacher hours and pay.
- **Consequences:** Cohort/subject attendance rosters match exact active headcounts (`K1=21, K2A=11, K2B=20, K3=18, K4=9, L1=19, L2A=6, L2B=19, L3=18, L4=8, L Online=7`), and teacher registers/hour reports never double-count combined periods.

## 2026-12-01 — Editable Teacher Session List & Substitution (`ScheduleSession.actualTeacherId` + `dayOfWeek: 0` Cover Containers)
- **Decision:** Model teacher cover/substitution on a scheduled class via `ScheduleSession.actualTeacherId` (preserving the original `ScheduleSession.teacherId`), model ad-hoc extra/cover classes using non-repeating `ClassSchedule` containers (`dayOfWeek: 0`) filtered out of weekly timetable queries (`dayOfWeek: { gte: 1, lte: 7 }`), and soft-cancel (`status: "CANCELLED"`) rather than hard-delete sessions that already hold `StudentSessionAttendance` rows.
- **Reason:** When one teacher covers another teacher's class slot or takes an extra session, the covering teacher must get the `Present` credit, hours taught, and pay while keeping weekly timetables and historical student attendance intact.
- **Consequences:** `GET /academics/cohorts/:classId/teachers/:teacherId/sessions` includes both `REGULAR` and `COVER` (`actualTeacherId === teacherId`) rows plus muted `SUBSTITUTED_OUT` indicators for the original teacher, while excluding `SUBSTITUTED_OUT` and `CANCELLED` sessions from that teacher's `Present / Total` denominator.

## 2026-12-01 — History-Safe Schedule Versioning & Global Client Schedule Store
- **Decision:** Added `effectiveFrom`, `effectiveTo`, and `isActive` to `ClassSchedule`, added snapshot fields (`subject`, `courseId`, `room`) to `ScheduleSession`, updated `SchedulesService` (`updateSlot`, `remove`, `batchSync`) to archive old schedule versions instead of mutating/deleting when past or marked sessions exist, and added `ScheduleStoreProvider` in `hinthar-student-service-admin` backed by `localStorage` and a single `POST /api/schedules/batch` sync on Save / navigation / `pagehide`.
- **Reason:** Timetable period times and assignments change frequently; past attendance lists must retain their exact pre-change period time, subject, room, and teacher, while editing `/schedule` should not spam the backend or lose unsaved drafts on refresh or screen change.
- **Consequences:** Active weekly timetable queries filter `isActive: true`; session auto-materialization filters `effectiveFrom <= date <= effectiveTo`; `ScheduleSession` queries for attendance lists and reports continue to read archived `ClassSchedule` rows and session snapshots untouched.
