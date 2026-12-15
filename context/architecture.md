# Architecture

> For the full human-readable Architecture & Design Patterns blueprint, see [`../docs/system-design.md`](../docs/system-design.md).
> For the complete inventory of Modules, Screens, Navigation, and Database Attributes, see [`../docs/platform-catalog.md`](../docs/platform-catalog.md).

## Two-Repository Layout

The platform operates in **two standalone TypeScript repositories**:

```text
microrepo/
├── Hinthar-core-backend/            # NestJS 11 + Prisma 6 + PostgreSQL REST API (:8000, /api/v1)
│   ├── AGENTS.md
│   ├── context/                     # Canonical project truth
│   ├── docs/                        # System design & feature specs
│   ├── prisma/                      # Schema, migrations & seed scripts
│   ├── scripts/                     # test-guards.mjs, test-domain.mjs, smoke-test.mjs
│   ├── deploy/                      # systemd service templates, nginx template, backup scripts
│   └── src/                         # NestJS modules, guards, common utilities
└── hinthar-student-service-admin/   # Next.js 16 App Router BFF + Internal Staff Console (:3000)
    ├── AGENTS.md
    ├── context/                     # Synchronized project truth
    └── src/
        ├── app/                     # App Router pages & /api/* BFF route handlers
        ├── components/              # Shared layout/workspace components
        ├── constant/                # Colors & declarative role menu registry
        ├── core/transport/          # Typed apiFetch client
        ├── features/                # Feature slices (academic-setup, communications, frozen-students, staff-accounts, super-admins)
        └── lib/                     # auth.ts, backend-fetch.ts, date-utils.ts, sdk/
```

## System Data Flow

```text
  hinthar-student-service-admin (Port 3000, Next.js 16 BFF, separate JWT_SECRET)
         │  /api/* Route Handlers (httpOnly cookies + Bearer JWT via proxyToBackend)
         ▼
  Hinthar-core-backend (Port 8000, NestJS 11, /api/v1, TZ=Asia/Yangon)
         │  JwtAuthGuard (aud==="internal", live tokenVersion/role/isActive)
         │  -> ScopeGuard (CMP-SP default) -> RolesGuard (deny-by-default)
         │  -> Domain Service / Facade ($transaction + AuditLog)
         │  -> PrismaService (deletedAt: null, onDelete: Restrict)
         ▼
  PostgreSQL 16 (hinthar_core, Port 5433 local / 5432 prod)
```

## Layer Boundaries

1. **`Hinthar-core-backend` (`NestJS 11` + `Prisma 6.19`)**:
   - **Guards (`src/common/guards/`)**:
     - `JwtAuthGuard`: validates HS256 signature, requires `aud === "internal"`, re-fetches live `StaffUser` (`isActive`, `role`, `campusId`, `tokenVersion`), rejects revoked/missing `tokenVersion`, and rethrows explicit `UnauthorizedException` messages.
     - `PortalJwtGuard`: requires `aud === "portal"` and verifies live DB account state (`Student` not frozen/deleted, `Parent` not deleted, `Teacher` not deleted/archived).
     - `ScopeGuard`: resolves Shwe Padauk (`CMP-SP`) as the default campus when `user.campusId` is `null`; grants `SUPER_ADMIN` and `ADMIN` cross-campus scope.
     - `RolesGuard`: deny-by-default; `SUPER_ADMIN` satisfies `@Roles(StaffRole.ADMIN, ...)`, while `@Roles(StaffRole.SUPER_ADMIN)` is exclusive to `SUPER_ADMIN`.
   - **Timezone Utility (`src/common/utils/date.util.ts`)**: single authoritative `Asia/Yangon` calendar date/month/hour converter (`schoolDate`, `schoolMonth`, `toLocalDateString`, `getSchoolTimeParts`).
   - **Academics Facade (`src/academics/`)**: `AcademicsService` delegates to 5 focused domain services (`years`, `cohorts`, `teachers`, `reports`, `workflow`) + `academics-shared.ts` (DAG, zero circular deps).
   - **Data Access (`src/common/repositories/base-scoped.repository.ts`)**: centralizes `deletedAt: null`, default `CMP-SP` campus stamping, and `isFrozen: false` active roll defaults.
2. **`hinthar-student-service-admin` (`Next.js 16` + `React 19` + `Tailwind CSS v4`)**:
   - `src/app/`: App Router pages and `/api/*` BFF proxies.
   - `src/lib/backend-fetch.ts`: centralized `proxyToBackend` / `backendFetch` helper (401 fail-closed, 204 passthrough, 502 handling).
   - `src/lib/date-utils.ts`: pins `SCHOOL_TIME_ZONE = "Asia/Yangon"` for calendar dates and formatted timestamps.
   - `src/lib/sdk/`: inlined TypeScript contracts and role helpers.
   - `src/features/<feature>/`: modular feature components (including `academic-setup/components/tables/*`, `academic-setup/components/forms/*`, modals, and `types.ts`).
