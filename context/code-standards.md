# Code Standards (Frontend)

## TypeScript, Next.js 16 & React 19

- `"strict": true` (`tsconfig.json`, `@/*` -> `./src/*`).
- Follow `node_modules/next/dist/docs/` guidance referenced in `AGENTS.md`:
  - Never call `new Date()` during Client Component initial render/prerender (`cacheComponents` enabled); initialize date state to `""` and populate inside `useEffect`.
  - Avoid synchronous `setState` directly inside `useEffect` (`react-hooks/set-state-in-effect`) and impure calls like `Date.now()` in render (`react-hooks/purity`) so `npm run lint` stays at `0` errors.
- Client components must call local `/api/*` BFF route handlers rather than `BACKEND_API_URL` directly.
- BFF route handlers must use `cache: "no-store"` and `getAccessToken()` so per-tab Bearer tokens forward cleanly.
- Never embed secrets or credentials in client code or source control.

## Verification

- `npx tsc --noEmit`
- `npm run lint` (must pass with `0` errors)
- `npm run build` (only when `next dev` / `next start` is not actively serving `.next/`)
