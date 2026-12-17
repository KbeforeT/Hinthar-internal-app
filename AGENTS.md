# AGENTS.md

## Purpose

This file defines the general working rules for **Hinthar Internal App** (`internal-app`, GitHub: `KbeforeT/Hinthar-internal-app`; `package.json` `name` kept as `hinthar-student-service-admin` for compatibility), alongside sibling **`Hinthar-core-backend`** and planned **`external-mobile`** (*not yet built*). Detailed product, architecture, design, standards, decisions, and runtime state belong in `context/` and should not be duplicated here.

## Context Files

Read the `context/` files relevant to your task before making meaningful changes:

- `context/project-overview.md`: product purpose, user roles, scope, and domain terminology
- `context/current-state.md`: verified runtime behavior, live routes/endpoints, and incomplete or `unverified` areas
- `context/architecture.md`: repository structure (`Hinthar-core-backend` NestJS API and sibling `hinthar-student-service-admin` Next.js BFF admin), Prisma schema, and integration boundaries
- `context/code-standards.md`: TypeScript, NestJS 11, Prisma 6, Next.js 16, security, and verification conventions
- `context/ui-context.md`: Apple HIG visual tokens, semantic status palette, and shared UI components
- `context/decision-log.md`: dated architectural and product decisions with reasons and consequences
- `context/progress-tracker.md`: completed work, active work, blockers, and next steps
- `context/ai-workflow-rules.md`: task routing, scope discipline, and post-task documentation workflow
- `context/pattern-standard.md`: normative MUST / MUST NOT rules and legacy exceptions register
- `context/vision-road.md`: target SuperApp roadmap (kept strictly separate from implemented runtime truth)

## General Working Rules

- Keep changes focused on the requested outcome and preserve existing architecture and unrelated local changes.
- Keep planned or target features strictly separate from implemented runtime behavior.
- Never claim tests, lints, builds, or UI flows work unless verified directly; label anything unchecked as `unverified`.
- Never commit `.env`, `.env.local`, `deploy/.env`, `JWT_SECRET` values, database credentials, or private account data.
- **Combined-Class Teacher Payroll Rule**: When a teacher teaches multiple classes at the same time (e.g., `K2B + K4` or `L2B + L4`), it counts as **one combined teaching session** (never double-counted per class) for hours taught and `MMK` payroll calculation.
- **Exclusive `SUPER_ADMIN` Account Governance**: Only `SUPER_ADMIN` can create or manage internal accounts, split strictly across `/staff-accounts` (`POST /auth/staff` for `ADMIN` and operational staff — never `SUPER_ADMIN`) and `/super-admins` (`POST /auth/super-admins` with current-password re-verification for `SUPER_ADMIN`). `admin@hinthar.edu.mm` is permanently retired.
- **Zero Data Loss**: Never hard-delete historical business records (use `deletedAt` / `isFrozen` and `onDelete: Restrict`), record mutations in `AuditLog`, lock closed `AcademicYear`s, and keep Finance/Payroll ledgers append-only.

## Documentation Sync After Each Task

After each implementation task:

1. Check the final code and verification/test results.
2. Update only the `context/` files affected by that task (`current-state.md`, `progress-tracker.md`, `decision-log.md`, etc.).
3. Keep each fact in one main file and link to it elsewhere.
4. Include documentation changes in the same task as the code changes.
5. In your final response, state which `context/` files were updated and what verification was run.

## Verification

Run the checks relevant to the change inside each repository:

**Backend (`Hinthar-core-backend`):**
```powershell
npm run typecheck
npm run build
npm run test:guards
npm run test:domain
# Requires live backend + DB:
npm run test:smoke
```

**Frontend (`internal-app`):**
```powershell
npm run typecheck
npm run lint
npm run build
```

Note: Auth revocation uses DB-backed `StaffUser.tokenVersion` (not `SERVER_BOOT_ID`), and `PortalJwtGuard` verifies live DB account status (`deletedAt`, `isFrozen`, `status`). Backend and frontend use separate `JWT_SECRET` values, and server date/time logic runs in `Asia/Yangon`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
