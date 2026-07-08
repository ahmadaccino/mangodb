Implemented Feature 5: Connection Health & Status.

Changed files:
- `electron/main.ts` — Added `ping-connection` IPC handler
- `electron/preload.ts` — Exposed `pingConnection`
- `src/types/electron.d.ts` — Added type declaration
- `src/hooks/useConnectionHealth.ts` — New hook (created)
- `src/components/sidebar/nav-main.tsx` — Added HealthDot component + wired into both MongoConnectionItem and DynamoConnectionItem

Validation:
- `npx tsc --noEmit` — clean
- `npx vite build` — all 3 bundles built successfully