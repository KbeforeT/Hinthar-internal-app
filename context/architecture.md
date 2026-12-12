# Architecture Context (Frontend)

`hinthar-student-service-admin` is a **Next.js 16.4.6** (App Router, Turbopack CSS, React `19.3.0`, Tailwind CSS `4.3.3`) application on port `3000`.

## System Boundary

```text
  Browser (Port 3000)
  hinthar-student-service-admin (App Router + BFF /api/*)
               │ HTTP + Bearer JWT (BACKEND_API_URL)
               ▼
  Hinthar-core-backend (Port 8000 /api/v1)
```

## Key Architectural Patterns

- **Per-Tab Auth & Station Locking (`src/components/AuthProvider.tsx`)**:
  - Stores JWT per browser tab in `sessionStorage` (`hinthar_admin_tab_token`) and patches `window.fetch` so all same-origin `/api/*` requests carry `Authorization: Bearer <token>`.
  - Enforces client station locks (`GATE_KIOSK` -> `/terminal`, `RECEPTION` -> `/pending`) backed by `RolesGuard` on `Hinthar-core-backend`.
  - Maintains one `EventSource("/api/events/stream?token=...")` per authenticated tab and dispatches `250ms` per-entity debounced `hinthar:sync` events.
- **BFF API Proxies (`src/app/api/**`, `src/lib/auth.ts`, `src/lib/checkin-proxy.ts`)**:
  - `getAccessToken()` reads `Authorization: Bearer` first and falls back to `hinthar_access_token` cookie.
  - All backend calls use `cache: "no-store"`.
- **Client Sync Stores (`src/layout.tsx`)**:
  - `BrowserSyncStoreProvider`, `ScheduleStoreProvider`, and `AttendanceStoreProvider` stage mutations in `localStorage` and flush to backend on route switch, `pagehide`, or mount recovery.
