# AI Workflow Rules

## Task Routing (Which Context Files to Read First)

Always read [AGENTS.md](../AGENTS.md), then read the `context/` files matching the task:

- **Product scope, actors, or domain terms**: [project-overview.md](./project-overview.md)
- **What is live, verified, incomplete, or `unverified` right now**: [current-state.md](./current-state.md)
- **Two-repo folders, NestJS/Next.js boundaries, guards, or Prisma models**: [architecture.md](./architecture.md)
- **Coding, timezone, migration, security, or React 19 / NestJS 11 rules**: [code-standards.md](./code-standards.md) & [pattern-standard.md](./pattern-standard.md)
- **Visual tokens, Apple HIG styling, or UI components**: [ui-context.md](./ui-context.md)
- **Why a past architectural or product choice was made**: [decision-log.md](./decision-log.md)
- **Completed milestones, active work, blockers, and next tasks**: [progress-tracker.md](./progress-tracker.md)
- **Target roadmap & future phases**: [vision-road.md](./vision-road.md)

## Execution & Post-Task Sync Discipline

1. Inspect the actual code, schema, and tests before making claims. When documentation and code disagree, call out the mismatch and fix it.
2. Keep intended/target features (CSV onboarding, multi-campus `DailyArchive`, mobile app, frozen Finance rules) strictly separate from verified runtime behavior in [current-state.md](./current-state.md).
3. Run the relevant per-repo verification commands (`npm run typecheck`, `npm run build`, `npm run test:guards`, `npm run test:domain`, `npm run lint`) before claiming completion; label anything unchecked as `unverified`.
4. Update only the `context/` files affected by the task in the same change:
   - Runtime behavior changes → [current-state.md](./current-state.md)
   - Completed work / next steps → [progress-tracker.md](./progress-tracker.md)
   - Durable architectural or product decisions → [decision-log.md](./decision-log.md)
5. In the final response, explicitly list which `context/` files were updated and which verification commands passed (or remain `unverified`).
