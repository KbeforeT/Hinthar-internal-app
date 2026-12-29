# Architecture

## Repository Layout

```text
Hinthar/
├── Hinthar-core-backend/               # NestJS 11 + TypeScript + Prisma 6 + PostgreSQL REST API
│   ├── prisma/
│   │   ├── schema.prisma               # v2 Normalized Single Source of Truth schema (30 models)
│   │   ├── migrations/                 # v2_ssot_init -> add_login_otp -> add_payment -> standalone_quiz_placement
│   │   └── seed.ts                     # SUPER_ADMIN seed (from env)
│   └── src/
│       ├── common/                     # JwtAuthGuard (jose + tokenVersion), RolesGuard (fail-closed), @Roles
│       ├── prisma/                     # PrismaService / PrismaModule
│       ├── auth/                       # /auth (login, google, verify-otp, resend-otp, refresh, logout, change-password, me)
│       ├── users/                      # /users (staff, action-logs, campuses, parents 1:N, students, my-classes, notifications)
│       ├── resources/                  # /resources (levels, majors, batches, calendars, subjects, classrooms, teachers)
│       ├── admissions/                 # /admissions (standalone quizTitle MCQ questions, placement tests w/ hidden results, applications, non-destructive enrollment)
│       ├── scheduling/                 # /scheduling (schedules, combined sessions, student & teacher attendance)
│       ├── checkin/                    # /checkin (QR PENDING -> ARRIVED + parent arrival notification)
│       ├── exams/                      # /exams (exam timetables by level, exam marks)
│       ├── payroll/                    # /payroll (teacher level rates, teaching hours w/ combined-class dedup, payroll generation)
│       └── payments/                   # /payments (student & enrollment payments: PENDING / PAID / OVERDUE)
├── Hinthar-internal-app/               # Next.js 16 + React 19 BFF + Staff Console (package.json: hinthar-student-service-admin)
│   └── src/
│       ├── app/                        # App Router pages + /api/* BFF proxy route handlers
│       ├── components/                 # AdminShell, AuthProvider, shared UI components
│       ├── constant/routing/           # role-menu-registry.ts (CORE_MENU_REGISTRY, PLANNED_FEATURES)
│       └── lib/                        # BFF helpers, backendFetch, SDK helpers
└── external-mobile/                    # Planned portal for Student / Parent / Teacher (not yet built)
```

## Single Source of Truth Rules

1. **Auth & Identity:** Stored exclusively in `User` (`role`, `name`, `username`, `email`, `passwordHash`, `phoneNumber`, `dateOfBirth`, `isActive`, `tokenVersion`), with `RefreshToken` and `LoginOtp`.
2. **Master Resources:** `Campus`, `Level`, `Major`, `Batch`, `AcademicCalendar`, `Subject`, `ClassRoom` contain **zero `studentId` FKs**. (`Course` is not used; `Subject` is canonical.)
3. **Enrollment History:** Yearly/batch placement lives in `Enrollment` (returning students insert a new row; history is never overwritten, and `Student.firstEnrolledDate` is preserved).
4. **Parent–Student Link:** `Parent` (`1:1` `User`) links `1:N` to `Student.parentId` (no `guardianName`/`guardianContact` columns on `Student`).
5. **Check-in vs Attendance:** `CheckIn` logs student campus QR arrival (`PENDING` -> `ARRIVED` + parent `Notification`); `StudentAttendance` and `TeacherAttendance` link to `Schedule`.
6. **Level-Based Payroll & Payments:** `TeacherLevelRate` + `Payroll` + `PayrollLine` compute level-grouped payroll with combined-class deduplication; `Payment` tracks student payments per `Enrollment`.
7. **UML Canonical Precedence:** Between `Swinlane, UML For hinthar-SMS.docx` and the codebase, the `.docx` **Attribute List** and `prisma/schema.prisma` supersede older draft shapes in the `.docx` ER/Class diagrams (`Course`, flat `PAYROLL_RATE`, `guardianName`/`guardianContact`, `enrollment_date`, and redundant `level_id` on `AcademicCalendar`/`Schedule`).
8. **Deferred Out of v2:** `Assignment` module and `external-mobile`.
