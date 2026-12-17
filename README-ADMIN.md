# Founder / Admin Dashboard — Setup & Verification

## Phase 1: Prisma Schema, Migration & Seed

The Founder/Admin dashboard uses an isolated PostgreSQL schema (`admin_dashboard`) via `ADMIN_DATABASE_URL` inside `internal-app`, keeping `Hinthar-core-backend`'s `public` schema untouched.

### Run & Verify
```bash
cd internal-app
npx prisma migrate deploy
npx prisma generate
npx prisma db seed
npx tsc --noEmit
```

### Seed Environment Variables (optional)
- `SUPER_ADMIN_EMAIL` or `FOUNDER_EMAIL` (default: `founder@hinthar.edu.mm`)
- `SUPER_ADMIN_NAME` or `FOUNDER_NAME` (default: `Hinthar Founder`)
- `SUPER_ADMIN_PASSWORD` or `FOUNDER_PASSWORD` (default: `ChangeMe!12345`)

## Phase 2: Auth.js v5, Session Helper & Permissions Engine

- **Auth.js v5**: Configured with `PrismaAdapter(db)` and `strategy: "database"` at `/api/admin-auth/[...nextauth]`.
- **Session Helper**: `getAdminSession()` / `requireAdminSession()` in `src/core/auth/session.ts` return `{ userId, organizationId, activeCampusId, email, name }` using React `cache()`.
- **Permissions**: `can()` and `requirePermission()` in `src/core/auth/permissions.ts` evaluate `Membership -> Role -> RolePermission` with per-request `cache()`.
- **Route Protection**: `src/proxy.ts` protects `/dashboard` and `/people/*` (redirecting to `/admin-login`) without altering existing `hinthar_checkin_session` routes.

### Run & Verify
```bash
cd internal-app
npx tsx --test src/core/auth/__tests__/permissions.test.ts
npx tsc --noEmit
```

## Phase 3: Admin Shell, Campus Context & Term Filter

- **Campus Context**: `getCampusContext()` (`src/core/tenancy/campus-context.ts`), `setActiveCampusAction()` (`src/core/tenancy/campus-actions.ts`), and `CampusProvider` (`src/core/tenancy/CampusProvider.tsx`).
- **Admin Shell**: `AdminDashboardShell` (`src/components/admin/AdminDashboardShell.tsx`) with permission-gated sidebar, auto-hidden campus switcher when `campuses.length <= 1`, URL-synced term (`?term=`) and search (`?q=`) filters, and notifications popover.
- **Route Group**: `src/app/(admin)/layout.tsx` and `src/app/(admin)/dashboard/page.tsx`.

### Run & Verify
```bash
cd internal-app
npx tsc --noEmit
```
Visit `/dashboard` (redirects to `/admin-login` when unauthenticated; sign in with seeded Founder account).

## Phase 4: People & Access, Invites, Last-Founder Guard & Audit Log

- **Audit Helper**: `writeAuditLog()` (`src/core/audit.ts`) logs actor, action, target, campusId, metadata, and request IP.
- **Guards**: `assertNotLastFounderInTx()`, `hasRemainingActiveFounder()`, `hashInviteToken()` (SHA-256), and `isInviteExpired()` (72h TTL) in `src/core/people/staff-guards.ts`.
- **Pages**: `/people/staff`, `/people/roles`, `/people/audit-log`, and public `/accept-invite`.

### Run & Verify
```bash
cd internal-app
npx tsx --test src/core/auth/__tests__/permissions.test.ts src/core/people/__tests__/people-guards.test.ts
npx tsc --noEmit
```

## Phase 5: Widget Registry, Cached Summaries & KPI Strip

- **Registry**: `src/core/dashboard/registry.ts` (`registerWidget`, `getWidgetsForZone`, `isModuleEnabled`).
- **Isolation**: Each widget is wrapped in `<WidgetErrorBoundary>` + `<Suspense fallback={<WidgetSkeleton />}>` in `src/app/(admin)/dashboard/page.tsx`.
- **Caching**: Module summaries (`src/modules/{student-services,academic,people}/summary.ts`) use `unstable_cache` (60s TTL) with tags and `revalidateTag` on mutations.

### Run & Verify
```bash
cd internal-app
npx tsc --noEmit
```

## Phase 6: Needs Attention, Trends (Recharts), Module Panels & People & Access

- **Zone 2 (`Needs Attention`)**: `AttentionListCard` widgets linking to filtered operational queues.
- **Zone 3 (`Trends`)**: `TrendChartCard` using Recharts (`AreaChart` / `BarChart`) for enrollment, attendance, and grade distribution.
- **Zone 4 (`Modules`)**: `ModulePanelCard` for Student Services & Academic; `"Module not enabled"` Finance card shown to Founders only until Finance is registered.
- **Zone 5 (`People & Access`)**: `PeopleAccessPanel` showing active/invited staff, roles count, Invite Staff link, and recent `AuditLog` activity.

### Run & Verify
```bash
cd internal-app
npx tsc --noEmit
```

## Phase 7: Finance Stub (Zero Dashboard Code Changes)

- **Finance Summary & Widgets**: `src/modules/finance/summary.ts` and `src/modules/finance/widgets.ts`.
- **Single-Line Registration**: Imported `@/modules/finance/widgets` in `src/modules/index.ts`. `src/app/(admin)/dashboard/page.tsx` required **zero changes**; removing that one import line reverts the dashboard to showing `"Module not enabled"` for Founders.

### Final Verification
```bash
cd internal-app
npx tsx --test src/core/auth/__tests__/permissions.test.ts src/core/people/__tests__/people-guards.test.ts
npx tsc --noEmit
```
