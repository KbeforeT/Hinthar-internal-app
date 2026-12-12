# UI Context

> Helper text rule (2026-12-02): Do not add instructional helper/sub-heading sentences (e.g. "Select a cohort box to…", "Changes auto-save when…") or "Read-Only" labels to screens. Keep headings, labels, data, and short empty states only (e.g. "No cohorts found.").

## Direction

Both web applications (`hinthar-student-service-admin` and `hinthar-checkin-standalone`) use an **Apple Human Interface Guidelines (macOS / iPadOS)** design language built with **Tailwind CSS v4** (`@import "tailwindcss";`), featuring grouped `#F5F5F7` backgrounds, elevated white squircle cards (`rounded-2xl` with hairline `border-black/[0.07]` and soft shadows), translucent frosted-glass navigation (`backdrop-blur-2xl` / `backdrop-blur-xl`), SF Pro system font stack, and **Apple System Blue (`#007AFF`)** primary accents.

## Visual Hierarchy

- **Page background**: `#F5F5F7` (Apple system grouped background)
- **Cards, tables, and panels**: `#FFFFFF` with hairline borders (`border-black/[0.07]`) and soft Apple elevation shadows
- **Primary typography**: `#1D1D1F` with tight heading tracking (`-0.02em`)
- **Muted / secondary labels**: `#86868B`
- **Primary actions**: Apple System Blue (`bg-[#007AFF] hover:bg-[#0062CC] text-white`)
- **Secondary actions**: Outlined / tinted (`border-black/[0.08] bg-white hover:bg-black/[0.04]`)
- **Semantic status accents**: Apple Green (`#34C759` / `#248A3D`), Apple Red (`#FF3B30`), Apple Orange (`#FF9500`)

## Mobile & Responsive Rules (Apple HIG)

- **Dynamic Viewport:** Use `min-h-[100dvh]` on full-screen mobile views (`/login`, `/terminal`, `/pending`) so mobile browser toolbars and keyboards do not clip content.
- **Touch Targets:** Keep interactive buttons, inputs, and segmented controls at least `44px` (`min-h-[44px]` / `h-11`) on mobile screens.
- **No Input Auto-Zoom:** Use `text-[16px] sm:text-[14px]` on mobile inputs so iOS/Android browsers do not zoom on focus, paired with appropriate `autoComplete`, `inputMode`, and `enterKeyHint` attributes.
- **Responsive Layout:** Default to single-column stacking on `< 640px`, expand grids at `sm:` / `lg:`, and wrap wide data tables in `overflow-x-auto` with no page-level horizontal overflow.

## Semantic Status Accents (`hinthar-checkin-standalone`)

| Attendance / Queue State | Accent Palette | Usage |
| --- | --- | --- |
| Arrived / Success | `emerald-500` / `emerald-600` / `emerald-700` | Arrived counter, success banners, scan confirmation |
| Medical Leave | `amber-500` | Leave counter and status indicator |
| Frozen | `sky-500` | Frozen student counter and status indicator |
| Missing / Error | `red-600` / `red-700` | Missing counter, error banners, rejected scans |

## Typography

- `hinthar-student-service-admin/src/app/layout.tsx` configures `Geist` (`--font-geist-sans`) and `Geist_Mono` (`--font-geist-mono`) via `next/font/google`, applied in `globals.css` (`--font-sans`, `--font-mono`).
- `hinthar-checkin-standalone/src/app/layout.tsx` uses default Tailwind sans-serif with `antialiased` and heavy `font-mono` usage for station headers, KPI counters, student codes, and action tabs.

## Components

### `hinthar-student-service-admin`

- **`CoverCard` (`src/components/CoverCard.tsx`)**:
  - Compact Moodle-style 3-column card (`max-w-3xl mx-auto`, `gap-3.5`, `rounded-xl border border-zinc-200 bg-white overflow-hidden`) with a full-bleed `h-24` top cover photo area (`Photo` button in top-right opens inline cover picker with 6 SVG geometric pattern presets + image upload resized via canvas and synced to PostgreSQL via `PUT /api/card-covers` with `localStorage` `hinthar.boxCovers.v1` as an instant cache), clean title/subtitle (`p-3`, `text-[13px]`), footer metadata, optional `+` quick-create button, and `⋮` action menu.
  - Used on Admin Hub (`/`), Creation & Setup Hub (`/academic-setup`), Academic Calendar (`/academic-year`), Schedules (`/schedule`), Teacher Timetable (`/teacher-timetable`), `TeacherCohortWorkspace`, `/attendance`, `/check-in`, and `daily-history-grid.tsx`, all standardized to `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 max-w-3xl mx-auto`.
- **`AdminShell` (`src/components/AdminShell.tsx`)**:
  - Collapsible dark sidebar (`w-64 bg-zinc-950 text-white`) sticky on desktop and fixed drawer on mobile (`< 768px`).
  - **Core Management** nav: Admin Hub (`/`), Directory (`/academic-setup` — also active for `/levels`, `/courses`, `/majors`, `/students`, `/classes`), Schedules (`/schedule`), Teachers (`/teachers`), Teacher Attendance (`/teacher-attendance`).
  - **Connected Mini-Apps** section: links to `NEXT_PUBLIC_CHECKIN_APP_URL` (`http://localhost:3001`), `/terminal` (Scanner), and `/pending` (Pending).
  - Footer link to `/profile`.
- **`InlineRecordsWorkspace` (`src/components/InlineRecordsWorkspace.tsx`)**: Inline collapsible forms for creating Student, Class, and Parent records from the hub.
- **`ChangePasswordForm` (`src/components/ChangePasswordForm.tsx`)**: Password update form on `/profile`.
- **`daily-history-grid.tsx`**: Shared daily attendance history grid component.
- **Admin Hub (`src/app/page.tsx`)**: 3-column `CoverCard` grid (`Student Lists`, `Directory`, `Schedules`, `Teachers`, `Teacher Attendance`). Clicking `Student Lists` opens a two-screen drilldown: Screen 1 shows the Education Levels / Year Filter list, and clicking any level opens Screen 2 with the Student List table up top (arrow-only back button + search), plus centered Student Details (`Level`, `Academic Year`, `Major`, `Subjects`, `Assigned Class`, `Phone`, `Parent / Guardian`, QR code) & Guardian modal dialogs (`max-w-md`).
- **Directory (`/academic-setup`)**: 5-card Setup Hub (`Student`, `Cohort`, `Major`, `Parent`, `Subject`). Student and Parent tabs use the two-screen Year + Education Level filter -> table drilldown with a single arrow-only back button (`<-`) returning to the previous screen (`levels` from `table`, or setup hub from `levels`), while Cohort, Major, and Subject tabs remain direct tables. The Student create/edit modal includes Major selection (auto-selecting the Major's linked Subjects) plus per-subject toggle checkboxes (`Major` badge on Major subjects, customizable to drop or add electives), and the Student table displays Major and Subjects columns. All back buttons across both frontends use icon-only arrows (`<-` / `<ArrowLeft />`).
- **Teachers (`/teachers`)**: Dedicated Teacher Create & Directory CRUD table (`Code`, `Name`, `Specialty`, `Hourly Rate`, `Phone`, `Email`, `+ Create Teacher`, `Edit`, `Delete`).
- **Teacher Attendance (`/teacher-attendance`)**: Uses `src/components/TeacherCohortWorkspace.tsx`, opening directly into 3-column **Teacher `CoverCard`s** (Teacher Name + editable Teacher Photo + specialty/cohorts/slot count + search & cohort filter + `All Teachers Hours & Pay Report` toggle). Clicking any Teacher card goes straight to that teacher's Session Attendance screen (`Edit Session` + `+ Cover / Extra Session`, `Teacher Name` + inline hourly rate, `Month [↓]` / `All Month` until today), rendering a clean flat table with **`Date` | `Subject` | `Grade` | `Campus` | `Absent (○)` | `Present (○)` | `Assigned Time`** (plus Campus selector in Add/Edit modals) and a spaced bottom `Present Count / Total Session Count` & `Attendance Percentage` + `Hours Taught` + `Total Pay` summary card. The `All Teachers Hours & Pay Report` view includes a Campus filter (`Shwe Padauk`, `Shwe Hinthar`, `Ywama`, `Online`) and **3 Campus Finance Summary Cards** showing Sessions/Hours, Teacher Cost, editable Campus Gain (`localStorage`), and Net (`Gain - Cost`).
- **Login (`/login`)**: Minimal pure-white layout (`bg-white`) with transparent Hinthar Education logo (`public/hinthar-logo.png`), Apple-styled `rounded-xl` inputs (`#F5F5F7/70` fill, `#007AFF` focus ring, `Email` and `Password` placeholders), and Apple System Blue (`#007AFF`) `Sign In` button.
- **Dialogs & Forms**: Student Details (`/`), Record Create/Edit (`/academic-setup`), Timetable Period (`/schedule`), and Create Parent (`/parents`) use centered modal dialogs (`fixed inset-0 z-50 flex items-center justify-center p-4`) with backdrop blur (`bg-black/50 backdrop-blur-[1px]`).

### `hinthar-checkin-standalone`

- **`CoverCard` (`src/components/cover-card.tsx`)**:
  - Compact Moodle-style cohort card (`max-w-3xl mx-auto`, `gap-3.5`, `h-24` top cover photo area editable via `Photo` button and `⋮` menu; 6 SVG geometric presets + uploaded photo persisted in `localStorage` under `hinthar.checkin.boxCovers.v1`, `p-3` lower body), cohort title, student count, and Arrived/Missing footer. Used in Daily Roll (`/`), Daily History (`/`), and `daily-history-grid.tsx`.
- **`PendingConfirmationPage` (`src/app/pending/page.tsx`)**: Waiting student cards render with dark `border-2 border-zinc-900` outlines; confirming a student stores the check-in, flashes the card border green (`border-emerald-600 bg-emerald-50/70`) for 700ms, and then removes it from the queue.
- **`AppHeader` (`src/components/app-header.tsx`)**: Sticky `h-12` white bar hidden on `/login`. Switches station title by route (`HINTHAR // GATE ENTRY KIOSK`, `HINTHAR // RECEPTION VERIFICATION`, `HINTHAR // GATE-CHECKIN ADMIN`), displays admin nav (`Ledger & Roll`, `Scanner`, `Pending Screen`), and shows an arrow-only back button (`<ArrowLeft />`) on `/terminal` or `/pending` when `isAdmin` is true.
- **Check-In Ledger (`src/app/page.tsx`)**: Top KPI summary counts (`ARRIVED` green, `LEAVE` amber, `FROZEN` sky, `MISSING` red) are clickable filter buttons (clicking the red `MISSING` count switches to `Daily Roll` filtered to `MISSING` students with an arrow-only `<-` back button). Daily Roll badges and Daily History cohort headers/cards/`RECORDED STATUS` cells color `ARRIVED` green (`text-emerald-600`) and `MISSING` red (`text-red-600`).
- **`QrScanner` (`src/components/qr-scanner.tsx`)**: Camera stream selector (persisted in `localStorage` under `hinthar.checkin.cameraDeviceId`), 6s `getUserMedia` timeout guard, and `jsqr` decoding with scan lock.
- **`QrBadgeModal` (`src/components/qr-badge-modal.tsx`)**: Renders student QR badge (`qrcode`) with PNG download and token rotation trigger.
- **`AddStudentModal` (`src/components/add-student-modal.tsx`)**: Modal for creating a student and immediately viewing/downloading the generated QR badge.
- **`ConfirmModal` (`src/components/confirm-modal.tsx`)**: Confirmation dialog for destructive actions (such as check-in undo).
- **`DailyHistoryGrid` (`src/components/daily-history-grid.tsx`)**: Displays archived 4:30 PM attendance snapshots by date and cohort.

## Known UI Gaps & Discrepancies

- `hinthar-student-service-admin/src/app/page.tsx` falls back to `https://api.qrserver.com/v1/create-qr-code/` when a student record lacks a `data:image` QR payload.
- Visual layout, live webcam scanning, and interactive flows on the redesigned `/teacher-attendance` screen remain `unverified` in the browser.

- **Attendance screens (admin app):** `/attendance` drills down `Academic Year / Batch -> Cohort CoverCards -> Subject Icon CoverCards -> Subject Screen` (arrow-only `<-` back buttons) with two tabs: `Session Attendance` (date picker, `+ Add Session Time` with `1h` / `1h 30m` presets, cohort students filtered by assigned `Course` with Major badge, `1 · Present` default / `0.5 · Leave` / `0 · Absent`, live session rate bar) and `Student Results (% Rate)` (date/all-dates filter, KPI cards, per-student Present/Leave/Absent/Score/`%` rate table, expandable history); `/teacher-attendance` follows the 3-step Cohort CoverCards (`Teacher list by cohort`) -> Cohort Teacher List (`Teacher List assign to <Cohort Name>`) -> Scrollable Session Attendance view (`Edit Session`, `Teacher Name` + inline hourly rate, `Month [↓]` / `All Month` until today, `Date assign class | Absent (○) | Present (○) | Assigned Time`, `+ Cover / Extra Session` takeover/substitute modal, and bottom `Present Count / Total Session Count` + `Attendance Percentage` summary, plus optional `All Teachers Hours & Pay Report`); `/academic-year` (`Academic Calendar`) manages Academic Years/Batches (`K Series`, `L Series`, `H Series`, `IAL Series`), Terms, Cohort-to-Year assignment, and lists School Subjects (`/api/courses`).
