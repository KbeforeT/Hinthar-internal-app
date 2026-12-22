# UI Context

## Visual System (`internal-app` — React.js + TypeScript / JavaScript + Tailwind CSS v4)

- **Design Language**: Clean, high-contrast academic theme — **Navy + Gold + White** (`60 / 30 / 10` balance).
- **Color Palette Tokens (`src/app/globals.css`)**:
  - **White / Canvas (~60%)**:
    - Pure White cards, modals, forms: `#FFFFFF`
    - Page canvas background: `#F8FAFC`
    - Neutral borders/dividers: `#E2E8F0`
    - Body text: `#1E293B`; muted labels: `#64748B`
  - **Navy (~30%)**:
    - Deep Navy (`--navy-900`): `#0F1F4B` (sidebar, dark headers)
    - Brand Navy (`--navy-800`): `#1E3A8A` (primary buttons on white, active nav, table headers)
    - Hover Navy (`--navy-700`): `#1E40AF`
    - Soft Navy tint (`--navy-100`): `#E8EEF8` (selected rows, info badges)
  - **Gold (~10%)**:
    - Brand Gold (`--gold-500`): `#D4AF37` (accent borders, active tab indicator, highlight CTAs with `#0F1F4B` navy text)
    - Rich Gold (`--gold-600`): `#B8941F` (hover)
    - Soft Gold tint (`--gold-100`): `#FBF5E1` (pending badges, callout cards)
- **Semantic Status**:
  - Approved / Present / Arrived / Paid: `#10B981` (soft bg `#ECFDF5`, text `#065F46`)
  - Pending / Late: `#D4AF37` (soft bg `#FBF5E1`, text `#92400E`)
  - Rejected / Absent / Fail: `#EF4444` (soft bg `#FEF2F2`, text `#991B1B`)
- **Contrast Rule**: Always pair **Gold** buttons with **Deep Navy (`#0F1F4B`)** text, never white text on gold.
