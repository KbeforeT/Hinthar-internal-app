# Current State (Frontend)

Last synchronized: 2026-12-09

Authoritative record of what is implemented, verified, incomplete, or unverified in `hinthar-student-service-admin`.

## Implemented Routes & Features (Port `3000`)

- **Login (`/login`)**: Centered white rounded card (`rounded-2xl`) on a soft light gray gradient backdrop, featuring a larger text-free Hinthar circular emblem (`/hinthar-logo-mark.png`, right-click saveable), compact rectangular `Email` / `Password` inputs (`rounded-lg`), and a rectangular blue gradient `Log In` button.
- **UI Terminology:** User-facing `Cohort` / `Cohorts` labels across `/academic-setup`, `/academic-year`, `/attendance`, `/check-in`, `/schedule`, `/teacher-timetable`, `daily-history-grid.tsx`, and `TeacherCohortWorkspace.tsx` updated to `Class` / `Classes` (preserving internal API routes and `cardKey` identifiers).
- **Schedules (`/schedule`)**: Replaced the class pill row with a compact **Class dropdown + `+ Add Slot`** button, and replaced the fixed-period matrix `<table>` with a **7-day (`MON`–`SUN`) dynamic slot column grid** using `SUBJECT_PALETTE` colors where **Subject** and single-line **Time** (`10:30 am – 12:00 pm`) appear first on every card, followed by teacher, student count, and room. Added **Schedule Versioning** tabs (`Current Schedule` | `Coming Schedule` | `History & Restore`), `Save as Coming (Pending)` & `Stage Delete` drawer actions, a 7-day `Coming Schedule Preview`, `Confirm`/`Discard` controls, `ADMIN`-only `Restore` in `History & Restore`, and `?status` forwarding in `GET /api/schedules`.

- **Admin Hub (`/`)**: `Student Information` Year/Level drilldown + centered Student Details modal with on-demand QR (`GET /api/students/[id]/qr`) and PNG download, `Teacher Timetable` card, and `InlineRecordsWorkspace`.
- **Gate Check-In (Consolidated 2026-12-05)**:
  - `/check-in`: Campus Check-In & Scan Ledger (`CoverCard` cohort roll, Scan Log, 4:30 PM Daily History, Freeze/Unfreeze, Manual Check-In, Medical Leave, `ConfirmModal` undo/bulk-undo).
  - `/terminal`: Gate Entry Kiosk with webcam QR scanner (`QrScanner` / `jsqr`) + manual lookup (`GATE_KIOSK` station-locked in `AuthProvider`).
  - `/pending`: Reception Verification polling `/api/pending-scans` every 2s (`RECEPTION` station-locked in `AuthProvider`).
- **Academic & Faculty Routes**: `/academic-setup` (`+ Add Student` modal uses cascading **Academic Year → Level → Class** dropdowns; `O-LEVEL` / `A-LEVEL` standardized to `IGCSE O Level` / `IAL` and duplicate test levels/empty `CLS-PMOST` cleaned up), `/academic-year` (`Assign class...` lists only unassigned classes `!c.academicYearId`; `+ Add Class` creates classes directly inside the selected Academic Year), `/schedule` (connected directly to Academic Calendar `AcademicYear` records via `SchedulesService.getMeta()` with strict `academicYearId` cohort isolation and no cross-calendar fallback), `/teacher-timetable`, `/teachers`, `/teacher-attendance` (3-way `Present` | `On Leave` | `Absent` segmented pill with `null` unmarked default and `0` hours/pay for `On Leave`), `/attendance` (3-way `Present` | `On Leave` | `Absent` segmented pill per student with `On Leave` counted as `0` credit like `Absent` and `Total · Present · On Leave · Absent` live summary), `/classes`, `/courses`, `/levels`, `/majors`, `/parents`, `/students`, `/profile`, `/login`.
- **BFF API Routes (`src/app/api/**`)**: Thin proxies to `Hinthar-core-backend` (`127.0.0.1:8000/api/v1`) reading Bearer JWTs via `getAccessToken()`, including `/api/events/stream`, `/api/card-covers`, `/api/students/[id]/qr`, `/api/pending-scans`, `/api/check-ins/**`, `/api/daily-history`, and `/api/academics/[...path]`.
- **Real-Time & Auth**: Per-tab `sessionStorage` auth (`AuthProvider`) with automatic Bearer injection, `250ms` per-entity debounced SSE (`hinthar:sync`), and `localStorage`-backed offline/batch stores (`BrowserSyncStoreProvider`, `ScheduleStoreProvider`, `AttendanceStoreProvider`).

## Known Gaps & Unverified Areas

1. **Camera QR Scanning Flow**: Live webcam hardware scanning on `/terminal` remains `unverified` in this environment.
2. **Future Planned UI**: Bulk printable Student QR ID badge sheets (Phase 1), extended student profile fields (Phase 2), Class Attendance QR scanner & `TEACHER` self-service views (Phase 3), Finance UI (Phase 4), and Student/Parent portals (Phase 5) — see [vision-road.md](./vision-road.md).

## Verification Record

- **2026-12-01**: `HTTP 200` SSR across all admin routes and logged-in Chromium verification across `/`, `/academic-year`, `/attendance`, and `/teacher-attendance` (`0` HTTP/console errors).
- **2026-12-05 (P1–P3 + Check-In Consolidation)**:
  - `npx tsc --noEmit` -> **passed** (exit `0`).
  - `npm run lint` -> **passed** (exit `0`; `0 errors, 8 warnings`).
  - `npm run build` (`next build`) -> **passed** (exit `0`; `43/43` routes).
  - Live Chromium E2E on production build (`127.0.0.1:3000` + `127.0.0.1:8000`):
    - `ADMIN`: Student Details modal rendered `data:image/png;base64` QR (`0` `api.qrserver.com` requests); `/check-in` loaded `162` students, `12` cohort cards, `Daily History (3)`, `0` console errors.
    - `GATE_KIOSK` (`gate@hinthar.edu.mm`): Locked to `/terminal`; `/` redirected to `/terminal`; `Logout` returned to `/login`.
    - `RECEPTION` (`reception@hinthar.edu.mm`): Locked to `/pending` with `GET /api/pending-scans` returning `HTTP 200`; `/` redirected to `/pending`; `Logout` returned to `/login`.

## Update 2026-12-12 (Security & Deployment)

- Login is two-step (password then email OTP) via the BFF routes; the token still lives in `sessionStorage` (known debt, with `?token=` on the SSE stream).
- Production build uses `output: "standalone"`; see `../deploy/README.md`.
- **Google Sign-In (2026-12-12)**: The `/login` Google button stores the access token under the same exported `TAB_TOKEN_KEY` that `AuthProvider` reads; it previously wrote `hinthar.auth.token`, so a Google login was immediately discarded and the user bounced back to `/login`. `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is configured in `.env.local`; the button only renders when it is present. Live Google sign-in with a real Google account is still `unverified`.
- **Login UI verified (2026-12-12)**: Browser-driven run of `/login` → email + password → 6-digit OTP screen → `Verify` → Admin Hub with the `ADMIN` sidebar. The Google button renders but Google returns `403` with `[GSI_LOGGER]: The given origin is not allowed for the given client ID` until `http://localhost:3000` is saved under the OAuth client's Authorized JavaScript origins.
- **Finance owns Payroll (2026-12-12)**: Payroll is now a sub-app of Finance. `/finance` opens with two launcher cards — **Payroll** (`/payroll`) and **Payment** (switches to the invoices tab where payments are recorded) — and the sidebar renders `Payroll` as an indented child of `Finance` for `ADMIN` and `FINANCE_ADMIN` instead of a sibling entry.
