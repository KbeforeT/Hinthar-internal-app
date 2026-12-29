# Progress Tracker

Last updated: 2026-12-29

## Completed

- [x] Built clean v2 SSOT `prisma/schema.prisma` (30 models), baseline & incremental migrations (`20261221151500_v2_ssot_init` through `20261222233000_standalone_quiz_placement`), and `SUPER_ADMIN`-only `prisma/seed.ts`.
- [x] Built SRP NestJS v2 modules (`auth`, `users`, `resources`, `admissions`, `scheduling`, `checkin`, `exams`, `payroll`, `payments`) wired in `src/app.module.ts`.
- [x] Ported OTP login (`LoginOtp`), Google Sign-In, `/scheduling/combined`, and combined-class payroll deduplication (`e7c29fc`).
- [x] Added normalized `Payment` model, migration, and `/payments` API (`c43b653`).
- [x] Merged v2 SSOT branch into `main` across `Hinthar-core-backend` (`8ba7e36`) and `Hinthar-internal-app` (`4bed1bc`).
- [x] Applied approved Navy + Gold + White palette tokens in `Hinthar-internal-app/src/app/globals.css`.
- [x] Restored internal UI/UX pages, `/api/*` BFF proxy routes, and `CORE_MENU_REGISTRY` (`ef096b8`..`4bed1bc`).
- [x] Added v2 test scripts (`test:guards`, `test:security`, `test:domain`, `test:smoke`) in `Hinthar-core-backend/scripts/`.
- [x] Synced `context/` documentation with `main` code and `Swinlane, UML For hinthar-SMS.docx` (2026-12-29).

## Next Up

- [ ] Run and verify full backend checks (`typecheck`, `build`, `test:guards`, `test:security`, `test:domain`, `test:smoke`) and frontend checks (`typecheck`, `lint`, `build`) against live PostgreSQL.
- [ ] Complete and wire `PLANNED_FEATURES` in `Hinthar-internal-app` (`Guide Attendance`, `Frozen Students`, `Notices & Events`, `Data Imports`, `Invoices`, `Expenses`, `Admissions & Placement Tests`, `Admissions & Enrollment`) and reconcile any remaining legacy `/api/courses` or `ADMIN`/`GATE_KIOSK`/`RECEPTION` role-helper references.
- [ ] Decide and implement remaining UML items if needed (student/fee plan templates & KPay receipts, absence-without-leave parent alerts, teacher check-in if required).
- [ ] Build standalone external placement test / application screens (UML Screen List #27–30) and `external-mobile` portal screens (Teacher, Student, Parent).
