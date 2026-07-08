---

Implemented Feature 2: Collection/Table Inspector.

Changed files:
- `src/components/CollectionInspector.tsx` (new — 14KB)
- `src/components/sidebar/nav-main.tsx` (updated — added Info icon, inspector state, CollectionInspector rendering, fixed DynamoDB health dot naming)

Validation:
- `npx tsc --noEmit` → 0 errors
- `npx vite build` → all 3 bundles built successfully

Open risks/questions:
- None for this feature. The file was also modified by a parallel health subagent; I resolved the merge conflict (unused destructure) in-place.

Recommended next step: None — feature complete.