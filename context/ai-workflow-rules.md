# AI Workflow Rules (Frontend)

## Context Routing

Always read `AGENTS.md`, then read the `context/` files relevant to the task:

- Product purpose, roles, scope, or domain terminology: `context/project-overview.md`
- Current runtime behavior, verified routes, bugs, or lint/build status: `context/current-state.md`
- Next.js 16 architecture, BFF proxies, `AuthProvider`, SSE, or stores: `context/architecture.md`
- TypeScript, Next.js 16, React 19 ESLint, or verification conventions: `context/code-standards.md`
- Visual design, Tailwind tokens, `AdminShell`, `CoverCard`, or UI components: `context/ui-context.md`
- Historical decisions and trade-offs: `context/decision-log.md`
- Completed work, blockers, and next steps: `context/progress-tracker.md`
- Future phased roadmap: `context/vision-road.md`

## Scope & Verification

- Keep changes focused on the requested task and keep planned features separate from implemented behavior.
- Never claim routes, auth locks, or builds work without running them; label unchecked items as `unverified`.
- Run `npx tsc --noEmit` and `npm run lint` after every change (`npm run build` when no server is locking `.next/`).
- Update only the affected `context/` files in the same task and report updated files + verification results.
