# Hinthar Student Service Admin

Unified **Next.js 16 (App Router + Turbopack)** frontend for **Hinthar School Platform**, combining Student Service Administration, Academic Setup, Teacher & Student Class Attendance, Master Timetables, and **Gate Check-In** (`/check-in`, `/terminal`, `/pending`) in a single web app on port `3000`.

## Key Features & Routes

- **Admin Hub (`/`)**: Overview cards for `Student Information` (Year/Level drilldown + on-demand student QR modal via `GET /api/students/[id]/qr`) and `Teacher Timetable`.
- **Gate Check-In (Consolidated from port `3001`)**:
  - `/check-in` — Campus Check-In & Scan Ledger (Daily Roll by Cohort `CoverCard`, Scan Log, 4:30 PM Daily History archives, Freeze/Unfreeze, Manual Check-In, Medical Leave).
  - `/terminal` — Gate Entry Kiosk with webcam QR scanner (`jsqr`) and manual lookup (`GATE_KIOSK` station lock).
  - `/pending` — Reception Verification queue polling `/api/pending-scans` (`RECEPTION` station lock).
- **Academic & Faculty Management**:
  - `/academic-setup` — Directory & curriculum setup (Levels, Courses/Subjects, Majors, Cohorts/Classes, Students, Parents).
  - `/academic-year` — Academic years, terms, and batch series (`K`, `L`, `H`, `IAL`).
  - `/schedule` & `/teacher-timetable` — Weekly schedules, session generation, cover/substitute sessions, and read-only master teacher timetables.
  - `/teachers`, `/teacher-attendance`, `/attendance` — Teacher directory, cohort-teacher session attendance + hours/pay report, and per-session student attendance (`0 / 0.5 / 1` scoring).
- **Auth & Real-Time Sync**:
  - Per-tab `sessionStorage` JWT authentication (`AuthProvider`) with automatic `Authorization: Bearer` injection, `SERVER_BOOT_ID` session invalidation on backend restart, role-scoped sidebar navigation (`AdminShell`), and debounced SSE updates (`/api/events/stream` -> `hinthar:sync`).

## Project Structure

```text
hinthar-student-service-admin/
├── src/
│   ├── app/
│   │   ├── api/                 # Next.js BFF proxies -> Hinthar-core-backend (:8000)
│   │   ├── academic-setup/
│   │   ├── academic-year/
│   │   ├── attendance/
│   │   ├── check-in/
│   │   ├── pending/
│   │   ├── schedule/
│   │   ├── teacher-attendance/
│   │   ├── teacher-timetable/
│   │   ├── teachers/
│   │   ├── terminal/
│   │   └── page.tsx             # Admin Hub
│   ├── components/              # AdminShell, AuthProvider, CoverCard, QrScanner, ConfirmModal, etc.
│   └── lib/                     # auth.ts, checkin-proxy.ts, client-cache.ts, date-utils.ts
└── package.json
```

## Quick Start (Windows PowerShell)

1. **Ensure `Hinthar-core-backend` is running** on `http://127.0.0.1:8000` (configured via `BACKEND_API_URL` in `.env.local`).
2. **Install dependencies:**
   ```powershell
   npm install
   ```
3. **Run development server (port `3000`):**
   ```powershell
   npm run dev
   ```
4. **Verify & build:**
   ```powershell
   npx tsc --noEmit
   npm run lint
   npm run build
   npm run start
   ```

## Station Locks & Multi-Tab Testing

Sign in at **`http://localhost:3000/login`** using role-scoped accounts seeded by `npm run prisma:seed` inside `Hinthar-core-backend/` (see `Hinthar-core-backend/prisma/seed.ts` for local dev credentials):

- **Scan Screen Lock (`/terminal`) — `GATE_KIOSK` (`gate@hinthar.edu.mm`):** Automatically locks the tab to `/terminal` (Gate Entry Kiosk); navigating to `/` or other admin routes redirects back to `/terminal`.
- **Pending Screen Lock (`/pending`) — `RECEPTION` (`reception@hinthar.edu.mm`):** Automatically locks the tab to `/pending` (Reception Verification); navigating to `/` or other admin routes redirects back to `/pending`.
- **Full Admin Hub (`/`) — `ADMIN` (`admin@hinthar.edu.mm`):** Full access across Admin Hub, Academics, Attendance, and `/check-in`, `/terminal`, `/pending`.

Because `AuthProvider` (`src/components/AuthProvider.tsx`) stores JWTs per tab in `sessionStorage`, you can test all three stations side-by-side in separate browser tabs (`Tab 1: gate@`, `Tab 2: reception@`, `Tab 3: admin@`).
