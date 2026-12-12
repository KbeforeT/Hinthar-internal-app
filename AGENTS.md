<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AGENTS.md

## Purpose

This file defines the working rules for **`hinthar-student-service-admin/`** (unified Next.js 16 frontend for Student Service, Academic Administration, and Gate Check-In on port `3000`).

Detailed product, architecture, UI, standards, decisions, and runtime state belong in `context/` and should not be duplicated here.

## Context Files

Read the `context/` files relevant to the task before making meaningful changes:

- `context/project-overview.md`: intended product purpose, users, scope, and domain terminology
- `context/current-state.md`: verified runtime behavior, live routes, known defects, and unverified areas
- `context/architecture.md`: Next.js 16 stack, BFF proxies, `AuthProvider` per-tab auth, SSE, and client stores
- `context/code-standards.md`: TypeScript, Next.js 16, React 19 ESLint, and verification conventions
- `context/ui-context.md`: visual direction, tokens, typography, layout, and UI components
- `context/decision-log.md`: dated architectural and product decisions with reasons and consequences
- `context/progress-tracker.md`: completed work, active work, blockers, and next steps
- `context/ai-workflow-rules.md`: task routing, scope discipline, and post-task documentation workflow
- `context/vision-road.md`: agreed backward Vision Road (target scope separate from implemented runtime)
- `context/pattern-standard.md`: normative frontend pattern rules, legacy exceptions, and the PR review checklist
- `../Hinthar-core-backend/docs/system-design.md`: confirmed Hinthar Super App architecture (Internal/External split, physical `Campus` + `DeliveryMode`, `StudentEnrollment`, `AuditLog`, `deletedAt`, and append-only Finance/Payroll)

## General Working Rules

- Keep changes focused on the requested outcome and preserve existing architecture/conventions.
- Keep intended or planned features strictly separate from implemented runtime behavior.
- Do not claim tests, lints, builds, or UI flows work unless verified directly; label anything unchecked as `unverified`.
- Never commit `.env.local`, `JWT_SECRET` values, or private account data.
- **Combined-Class Teacher Payroll Rule**: Teaching multiple classes at the same time (e.g., `K2B + K4`) counts as **1 combined session** (never double-counted per class) for teacher hours and `MMK` pay.

## Documentation Sync After Each Task

After each implementation task:

1. Check the final code and verification/test results.
2. Update only the `context/` files affected by that task (`current-state.md`, `progress-tracker.md`, `decision-log.md`, `ui-context.md`, etc.).
3. Include documentation changes in the same task as the code changes.
4. In your final response, state which `context/` files were updated and what verification was run.

## Verification

Run inside `hinthar-student-service-admin/`:

- `npx tsc --noEmit`
- `npm run lint`
- `npm run build` (only when `next start` / `next dev` is not actively serving `.next/`)
