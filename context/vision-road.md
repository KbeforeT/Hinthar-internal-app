# Vision Road (Target Scope)

> [!NOTE]
> Items in this file describe **target product milestones** and are strictly separate from verified runtime behavior in [current-state.md](./current-state.md).

## Target Finish Line

A unified **Hinthar Education SuperApp** ecosystem running on **Shwe Padauk Campus** first (expandable to `Shwe Hinthar` and `Ywama`), powered by:
1. **`apps/core-backend` (`NestJS 11 + Prisma 6 + PostgreSQL 16`)** with daily `pg_dump` backups, `AuditLog`, and `onDelete: Restrict` + `deletedAt` protection.
2. **`apps/internal-admin` (`Next.js 16` Office Web Console)** for `SUPER_ADMIN`, `ADMIN`, Student Service, Academic, Finance, Reception, and Gate QR Kiosk.
3. **`apps/external-mobile` (`Expo React Native` Android APK/Play Store & iOS App Store SuperApp)** for Students, Parents (`GUARDIAN`), and Teachers with native KBZPay-style lock-screen push notifications (`FCM` / `APNs` / `Expo`).

## Upcoming Phases

### Phase 1 (Completed 2026-12-14) — Foundation, `SUPER_ADMIN` & BuilderPros Monorepo
- BuilderPros monorepo structure (`AGENTS.md`, `context/`, `docs/`, `packages/hinthar-sdk`, `apps/*`, `deploy/`).
- Retired `admin@hinthar.edu.mm`, promoted `kthu00415@gmail.com` to `SUPER_ADMIN`, and isolated `/staff-accounts` from `/super-admins`.
- `onDelete: Restrict` + `deletedAt` soft-deletes, `Course` single subject unification, `StudentSubjectEnrollment`, and `Notification` + `DevicePushToken` tables.

### Phase 2 — `apps/external-mobile` Scaffold & Live Parent Gate Arrival Push
- Bootstrap `apps/external-mobile` (`Expo` + TypeScript + `@hinthar/sdk` + `expo-secure-store`).
- Register Android/iOS push tokens (`POST /api/v1/portal/push-tokens`) and dispatch live Expo/FCM/APNs push alerts when Reception commits `POST /api/v1/attendance/commit` (`"[Student Name] arrived at Shwe Padauk Campus at [HH:mm]"`).
- Build Parent daily arrival log, child profile, and timetable screens.

### Phase 3 — Exam Timetables, IAL Pearson Registration & Teacher Portal Mini-Apps
- **O-Level (3 Terms):** Internal staff drafts and confirms Exam Timetables (`DRAFT → CONFIRMED`) ~1 month before exams, notifying Students, Teachers, and Parents.
- **IAL (22 Months, Pearson Edexcel):** Internal staff records `PearsonExamEntry` registrations for ready students who opt into announced Pearson sittings.
- **Teacher & Student Mini-Apps:** Teachers post text assignments and enter exam/assignment marks; Students view per-`Course` attendance % and marks, and upload answer-sheet photos (Cloudflare R2) **only** for `ONLINE` exams.

### Phase 4 — Finance & Automated Payroll *(Blocked on Finance Team Interview)*
- Finalize fee billing cycles, scholarship/installment rules, Reception vs remote KPay voucher workflows, Parent invoice visibility, and Fixed-Salary/Guide payroll rules after interviewing Hinthar's Finance department.
