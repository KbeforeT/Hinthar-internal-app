# Progress Tracker

Last updated: 2026-12-22

## Completed

- [x] Finalized Target Class Diagram & Target ER Diagram (`docs/TARGET-DIAGRAMS.md`).
- [x] Removed outdated PRD (`MVP-PRD.html`, `MVP-PRD.md`, `Hinthar-MVP-PRD.html`, `prd-evidence-audit.md`) and `vision-road.md` files.
- [x] Built clean v2 SSOT `prisma/schema.prisma`, baseline migration (`20261221151500_v2_ssot_init`), and `prisma/seed.ts`.
- [x] Built SRP NestJS v2 modules (`auth`, `users`, `resources`, `admissions`, `scheduling`, `checkin`, `exams`, `payroll`).
- [x] Fixed `migration.sql` UTF-8 BOM and updated CI workflow; PR #1 check green (`1/1`).
- [x] Applied approved Navy + Gold + White palette tokens in `internal-app/src/app/globals.css`.
- [x] Updated `context/` documentation to match the target diagrams and v2 architecture.

## Next Up

- [ ] Merge PR #1 (`feat/v2-ssot-rebuild` → `main`) and push fresh v2 schema + seed on Render PostgreSQL.
- [ ] Rewire `internal-app` pages/API client to the v2 endpoints (`/auth`, `/users`, `/resources`, `/admissions`, `/scheduling`, `/checkin`, `/exams`, `/payroll`).
- [ ] Apply Navy + Gold + White classes across remaining hardcoded Tailwind components in `internal-app`.
- [ ] Add automated v2 guard and domain tests replacing archived v1 test scripts.
- [ ] Build `external-mobile` portal screens (Teacher, Student, Parent).
