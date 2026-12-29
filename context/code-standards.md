# Code Standards

## TypeScript & Repository Boundaries

- Keep each file focused on one responsibility: services and React components should stay concise and modular (prefer splitting oversized services via facade/sub-services and pages into `src/features/<feature>/components/`).
- Never use fallback JWT secrets or fallback `"ADMIN"` roles; missing configuration or unknown roles MUST fail closed (`401` / `403`).
- Keep **separate `JWT_SECRET` values** in `Hinthar-core-backend/.env` and `Hinthar-internal-app/.env.local`.
- Never hardcode or re-introduce the retired `admin@hinthar.edu.mm` account.

## Dates & Timezone (`Asia/Yangon`)

- All business calendar dates (`YYYY-MM-DD`) and months (`YYYY-MM`) MUST be computed in `Asia/Yangon` (`schoolDate()` / `schoolMonth()` / `getSchoolTimeParts()` where present) — never bare `new Date().toISOString().slice(0, 10/7)` or bare `getHours()` for "today / current month" logic.
- Pure UTC cursor loops operating on already-parsed `YYYY-MM-DD` strings may use UTC arithmetic (`setUTCDate`).
- Validate incoming calendar date DTO fields with `@Matches(/^\d{4}-\d{2}-\d{2}$/)`.

## Backend (`Hinthar-core-backend` — NestJS 11 + Prisma 6)

- Protect internal controllers with `@UseGuards(JwtAuthGuard, RolesGuard)` and explicit `@Roles(...)`.
- Enforce ownership/role scoping inside services for `TEACHER`, `STUDENT`, and `PARENT` queries (`check-in`, `attendance`, `exams`, `payroll`, `payments`, `students/my-classes`).
- Keep `JwtAuthGuard` strict (required `JWT_SECRET`, `payload.sub`, live `User.isActive` and `User.tokenVersion` verification).
- Validate all request payloads with `class-validator` DTO classes (no `@Body() body: any` or `Record<string, any>` on controllers).
- Use `npx prisma migrate dev --name <change>` in development and `npx prisma migrate deploy` in production — never `prisma db push --force-reset` on populated databases.
- Use `onDelete: Restrict` on historical/business records and log sensitive mutations in `ActionLog`.
- Use `crypto.randomBytes()` / `crypto.randomUUID()` (not `Math.random()`) for unique codes and tokens.

## Internal Frontend (`Hinthar-internal-app` — Next.js 16 + React 19)

- Place feature components under `src/features/<feature>/` (tables, forms, modals, types).
- Route all browser requests through Next.js `/api/*` BFF route handlers (`backendFetch` / `apiFetch`); never call `BACKEND_API_URL` directly from client components.
- Avoid synchronous `setState` calls inside `useEffect` bodies (`react-hooks/set-state-in-effect`).
- Use `ConfirmModal` (`src/components/confirm-modal.tsx`) for destructive or privilege-changing actions.

## Verification Commands

Run inside each standalone repository:

**Backend (`Hinthar-core-backend`):**
- `npm run typecheck`
- `npm run build`
- `npm run test:guards`
- `npm run test:security`
- `npm run test:domain`
- `npm run test:smoke` *(requires live backend + DB)*

**Frontend (`Hinthar-internal-app`):**
- `npm run typecheck`
- `npm run lint`
- `npm run build`
