---

Implemented Feature 3: Query History.

Changed files:
- `src/atoms/queryHistoryAtom.ts` (new)
- `src/components/QueryHistory.tsx` (new)
- `src/pages/home.tsx` (modified — added history integration)
- `src/components/sidebar/nav-main.tsx` (fixed merge conflicts from parallel subagents)

Validation: `npx tsc --noEmit` passes, `npx vite build` succeeds.

Open risks/questions: Other subagents modified home.tsx and nav-main.tsx concurrently (AI Query Bar, Connection Health, Collection Inspector). I resolved the merge conflicts to make everything compile.