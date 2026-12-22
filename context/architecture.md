# Architecture

## Repository Layout

```text
microrepo/
├── docs/
│   └── TARGET-DIAGRAMS.md          # Canonical Target Class & ER Diagrams
├── Hinthar-core-backend/           # NestJS + TypeScript + Prisma + PostgreSQL REST API
│   ├── prisma/
│   │   ├── schema.prisma           # v2 Normalized Single Source of Truth schema
│   │   ├── migrations/             # Baseline v2 migration (20261221151500_v2_ssot_init)
│   │   └── seed.ts                 # Clean v2 seed script
│   └── src/
│       ├── common/                 # JwtAuthGuard, RolesGuard (fail-closed), @Roles
│       ├── prisma/                 # PrismaService / PrismaModule
│       ├── auth/                   # /auth (login, refresh, logout, me)
│       ├── users/                  # /users (staff, campuses, parents 1:N, action logs, notifications)
│       ├── resources/              # /resources (levels, majors, batches, calendars, subjects, classrooms, teachers)
│       ├── admissions/             # /admissions (MCQ questions, placement tests w/ hidden results, applications, non-destructive enrollment)
│       ├── scheduling/             # /scheduling (schedules, student & teacher attendance)
│       ├── checkin/                # /checkin (QR PENDING -> ARRIVED + parent arrival notification)
│       ├── exams/                  # /exams (exam timetables by level, exam marks)
│       └── payroll/                # /payroll (teacher level rates, payroll generation by level)
├── internal-app/                   # React.js + TypeScript/JavaScript staff console (Navy + Gold + White)
└── external-mobile/                # Target portal for Student / Parent / Teacher
```

## Single Source of Truth Rules

1. **Auth & Identity:** Stored exclusively in `User` (`role`, `name`, `username`, `email`, `passwordHash`, `phoneNumber`, `dateOfBirth`).
2. **Master Resources:** `Campus`, `Level`, `Major`, `Batch`, `AcademicCalendar`, `Subject`, `ClassRoom` contain **zero `studentId` FKs**.
3. **Enrollment History:** Yearly/batch placement lives in `Enrollment` (returning students insert a new row; history is never overwritten).
4. **Parent–Student Link:** `Parent` (`1:1` `User`) links `1:N` to `Student.parentId`.
5. **Check-in vs Attendance:** `CheckIn` logs campus QR arrival (`PENDING` → `ARRIVED`); `StudentAttendance` and `TeacherAttendance` link to `Schedule`.
6. **Deferred Out of v1:** `Payment` and `Assignment`.
