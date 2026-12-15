# UI Context

> Helper text rule: Do not add instructional filler sentences or "Read-Only" banners to operational tables; keep headings, concise labels, data, and clear empty states.

## Visual System (`apps/internal-admin`)

- **Design Language**: Apple Human Interface Guidelines (macOS / iPadOS) built with **Tailwind CSS v4** (`@import "tailwindcss";`).
- **Surface Hierarchy**:
  - Grouped page background: `#F5F5F7`
  - Cards, modals, and tables: `#FFFFFF` (`rounded-2xl`, `border-black/[0.08]`, `shadow-2xs`)
  - Frosted sidebar (`AdminShell`): `bg-[#EBEBF0]/85 backdrop-blur-2xl`
  - Primary text: `#1D1D1F` (`tracking-[-0.02em]` on headings); secondary labels: `#86868B`
  - Primary action button: Apple System Blue (`bg-[#007AFF] hover:bg-[#0066D6] text-white`)
- **Semantic Status Palette (`src/constant/resources/app-colors.ts`, Rule `FE-06`)**:
  - `emerald`: Active / Present / Arrived
  - `amber`: On Leave / Pending / High-Privilege Founder Vault warning
  - `sky`: Info / Role tags / Frozen indicator
  - `red`: Disabled / Absent / Destructive action

## Key Internal Screens & Components

- **`AdminShell` (`src/components/AdminShell.tsx`)**: Reads role-filtered sidebar items from `src/constant/routing/role-menu-registry.ts`, nests `Payroll` under `Finance`, renders Gate Check-In shortcuts (`/check-in`, `/terminal`, `/pending`), and links to `/profile`.
- **`StaffAccountsScreen` (`src/features/staff-accounts/screens/StaffAccountsScreen.tsx`, `/staff-accounts`)**: `SUPER_ADMIN`-only table and creation form for `ADMIN` and operational staff roles (`SUPER_ADMIN` excluded), with inline password reset and `ConfirmModal` activation toggle.
- **`SuperAdminsVaultScreen` (`src/features/super-admins/screens/SuperAdminsVaultScreen.tsx`, `/super-admins`)**: Isolated Founder Vault linked only inside `/profile` for `SUPER_ADMIN`, requiring current `SUPER_ADMIN` password confirmation + `ConfirmModal`.
- **`CoverCard` (`src/components/CoverCard.tsx`)**: 3-column geometric/photo card synced to PostgreSQL (`CardCover` via `/api/card-covers`) across `/`, `/academic-setup`, `/academic-year`, `/schedule`, `/attendance`, `/teacher-attendance`, and `/check-in`.
- **`ConfirmModal` (`src/components/confirm-modal.tsx`)**: Shared destructive/privilege confirmation modal naming the target object (`email` / `name` + `id`) and custom `confirmLabel`.
