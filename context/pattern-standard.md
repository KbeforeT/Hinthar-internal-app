# Frontend Pattern Standard — Hinthar SMS

| Field | Value |
| :--- | :--- |
| **Status** | Adopted |
| **Version** | 1.0 |
| **Date** | 2026-12-12 |
| **Scope** | `hinthar-student-service-admin` (Next.js 16 App Router + React 19 + Tailwind v4) |
| **Canonical** | `Hinthar-core-backend/context/pattern-standard.md` |
| **Owner** | Platform / Architecture |

This file governs **frontend architecture patterns only**. Data, domain, API and
security patterns are defined once in the canonical backend standard and are
**inherited by reference** — they are not restated here. Syntax and styling
conventions remain in `context/code-standards.md` and `context/ui-context.md`.

---

## 1. Purpose

This app is the **internal console**: Student Service, Academic Administration,
Gate Check-In, Attendance. It is not the student, parent or teacher portal.
Keeping that boundary explicit is what prevents internal admin UI from leaking
into an external product later (canonical principle **P7**).

The rules below exist to keep the console maintainable as modules grow. They are
drawn from a review of the current app.

---

## 2. Inherited principles

Principles **P1–P10** in the canonical standard apply unchanged to this app.
Most relevant here:

| ID | Applied to the frontend |
| :--- | :--- |
| **P1** | One fact, one home — the UI never computes a domain fact the API should own. |
| **P4** | The past is immutable — never re-render history from current settings. |
| **P7** | Internal console only; external portals are separate apps. |
| **P8** | Fail closed — no session means no data, not "guest view". |
| **P9** | Small units — components, hooks and stores have one reason to change. |
| **P10** | No destructive actions from the UI without explicit confirmation and server-side support. |

---

## 3. Component and file rules (`FE`)

| ID | Rule | Detect |
| :--- | :--- | :--- |
| **FE-01** | A single component file MUST NOT exceed **400 lines** or ~25 KB. A workspace/page shell MUST be composed from at least two files once it exceeds that. | Line/size count |
| **FE-02** | A component MUST NOT mix data fetching, domain calculation, and presentation. Extract a hook for fetching and a function for calculation. | Review |
| **FE-03** | Shared primitives (`ConfirmModal`, status badge, cover card) MUST live in `components/` and be reused. A second copy of the same UI MUST NOT be created. | Duplicate scan |
| **FE-04** | Table/grid rendering over more than ~200 rows MUST use windowing, pagination or server-side paging. Rendering the full set is not acceptable. | Review |
| **FE-05** | A component that performs a destructive action MUST use `ConfirmModal` and MUST state the object being affected (name + id), not only "Are you sure?". | Review |
| **FE-06** | Status colour MUST use the semantic palette only (`emerald` present, `amber` leave/pending, `sky` info, `red` absent/error). New colours MUST NOT be introduced per feature. | `grep` for non-semantic `bg-*` statuses |

---

## 4. Data, state and fetching (`FED`)

| ID | Rule | Detect |
| :--- | :--- | :--- |
| **FED-01** | All backend calls MUST go through the BFF (`/api/*` route handlers). Browser code MUST NOT call `BACKEND_API_URL` directly. | `grep '127.0.0.1:8000\|BACKEND_API_URL' src/app src/components` |
| **FED-02** | Backend responses MUST NOT be trusted for shape. Parse or narrow at the BFF boundary before returning to the client. | Review route handlers |
| **FED-03** | `localStorage` MUST NOT be used as a write queue. Mutations go to the server immediately; optimistic UI MUST carry an explicit failure/rollback path. | `grep 'localStorage' src/components/*Store*` |
| **FED-04** | Client caches MUST be keyed by entity and invalidated by the SSE `hinthar:sync` event, not by polling intervals. | Review stores |
| **FED-05** | A page MUST NOT issue the same data request twice on mount (provider fetch + page fetch). | Network trace |
| **FED-06** | Date, number and currency formatting MUST use one shared helper. Components MUST NOT format dates ad-hoc. | `grep 'toLocaleDateString\|new Date('` |
| **FED-07** | Timezone-sensitive display MUST derive from the institution timezone, not the browser default, once multi-campus is enabled. | Review |

---

## 5. Auth and session (`FEA`)

| ID | Rule | Detect |
| :--- | :--- | :--- |
| **FEA-01** | The backend access token MUST stay server-side (httpOnly cookie) or in per-tab `sessionStorage` as an explicit documented trade-off. It MUST NOT be written to `localStorage`. | `grep 'localStorage.*token'` |
| **FEA-02** | Global `window.fetch` MUST NOT be monkey-patched. Use a single typed `apiFetch` wrapper imported by callers. | `grep 'window.fetch ='` |
| **FEA-03** | While authentication is unresolved, protected children MUST NOT mount. Render a blocking state instead of a hidden subtree. | `grep 'hidden.*children'` |
| **FEA-04** | Station locks (`GATE_KIOSK` → `/terminal`, `RECEPTION` → `/pending`) are UX guards. Server-side `@Roles` remains the only real control. | Review |
| **FEA-05** | Unknown or missing role MUST route to denied/login, never to a default home. | Review role dispatcher |
| **FEA-06** | Real-time auth (SSE) MUST NOT carry the access token in the query string. Use a short-lived ticket or a header-capable transport. | `grep 'stream?token='` |
| **FEA-07** | Session expiry (401) MUST clear local auth state and redirect once, without a redirect loop or retry storm. | Review interceptor |

---

## 6. Legacy Exceptions Register

Accepted violations today. New code MUST NOT copy them. Expired entries are
blocking.

| ID | Rule | Current violation | Location | Remediation target |
| :--- | :--- | :--- | :--- | :--- |
| FX-01 | FE-01 | Single component of ~97 KB | `src/components/TeacherCohortWorkspace.tsx` | Next substantial change to that screen |
| FX-02 | FE-01 | Large shared primitives | `CoverCard.tsx` (~20 KB), `AdminShell.tsx` (~15.5 KB) | Split when touched |
| FX-03 | FEA-02 | `window.fetch` monkey-patch injecting `Authorization` | `src/components/AuthProvider.tsx:24-57` | Replace with `apiFetch` wrapper |
| FX-04 | FEA-03 | Children rendered inside a hidden div while auth resolves | `src/components/AuthProvider.tsx:200-210` | Immediate |
| FX-05 | FEA-06 | SSE token in query string | `src/components/AuthProvider.tsx:137` | With realtime refactor |
| FX-06 | FED-03 | Mutations staged in `localStorage`, flushed on `pagehide` | `ScheduleStoreProvider.tsx`, `AttendanceStoreProvider.tsx`, `BrowserSyncStoreProvider.tsx` | With offline/optimistic rework |
| FX-07 | FED-05 | Provider fetch plus page fetch on first load | pages consumed by sync stores | With FED-04 work |
| FX-08 | FEA-05 | Missing role defaults to `"admin"` when signing the session cookie | `src/lib/auth.ts:25` | Immediate |
| FX-09 | FEA-01 | Literal fallback JWT secret in the BFF | `src/lib/auth.ts:8` | Immediate |

---

## 7. Review checklist

```text
STRUCTURE
[ ] Component ≤ 400 lines / 25 KB                                (FE-01)
[ ] Fetch, calculation and presentation are separated            (FE-02)
[ ] Reused primitives, no duplicate UI                           (FE-03)
[ ] Large tables paginated/windowed                              (FE-04)
[ ] Destructive actions confirmed with object identity           (FE-05)
[ ] Semantic status colours only                                 (FE-06)

DATA
[ ] All calls go through the BFF                                 (FED-01)
[ ] BFF narrows/validates response shape                         (FED-02)
[ ] No localStorage write queue; failure path exists             (FED-03)
[ ] Cache invalidated by SSE, not polling                        (FED-04)
[ ] No duplicate mount fetch                                     (FED-05)
[ ] Shared date/number/currency formatting                       (FED-06)

AUTH
[ ] Token not in localStorage, not in a URL                       (FEA-01, FEA-06)
[ ] No global fetch monkey-patch                                 (FEA-02)
[ ] Protected children do not mount before auth resolves         (FEA-03)
[ ] Unknown role denies                                          (FEA-05)
[ ] 401 handling is single-shot                                  (FEA-07)
```

---

## 8. Enforcement

| Layer | Check | Blocking |
| :--- | :--- | :--- |
| Pre-commit | Prettier, ESLint, `tsc --noEmit` | Yes |
| CI | `tsc --noEmit`, `npm run lint`, `npm run build` | Yes |
| CI (custom) | file-size budget (400 lines / 25 KB per component) | Yes |
| CI (custom) | banned patterns: `window.fetch =`, `stream?token=`, `role || "admin"`, `JWT_SECRET ||` | Yes |
| Review | §7 checklist | Yes |

---

## 9. Change log

| Version | Date | Change | Author |
| :--- | :--- | :--- | :--- |
| 1.0 | 2026-12-12 | Initial frontend standard: inherited P1–P10, FE-01…06, FED-01…07, FEA-01…07, legacy exceptions FX-01…FX-09. | Architecture review |
