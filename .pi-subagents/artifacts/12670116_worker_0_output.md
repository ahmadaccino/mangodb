No staged files.

---

Implemented Feature 1: AI Query Generator.

Changed files:
- `src/atoms/aiSettingsAtom.ts` (new) — API key and model atoms persisted to localStorage
- `src/lib/ai.ts` (new) — `generateQuery()` using Vercel AI SDK with dynamic imports
- `src/components/AiQueryBar.tsx` (new) — compact inline bar with input, settings popover, generate button
- `src/pages/home.tsx` (modified) — added `showAiBar` state, `Cmd+K` shortcut, sparkle button in header, `AiQueryBar` rendered above editor

Validation: `npx tsc --noEmit` passes, `npx vite build` succeeds (3 bundles built).