# Feature 2: Collection/Table Inspector — Progress

## Status: ✅ Complete

## Changes Made

### New file: `src/components/CollectionInspector.tsx`

- Sheet-based slide-out panel showing schema details
- MongoDB mode: fetches schema via `introspectCollection` IPC, shows collapsible field tree with types, occurrence counts, and example values
- DynamoDB mode: fetches table info via `dynamoDescribeTable` IPC, shows key schema (PK/SK), GSIs, LSIs, table status, item count, size, and billing mode
- Loading skeleton states while fetching
- Error handling with display

### Updated: `src/components/sidebar/nav-main.tsx`

- Added `Info` icon (lucide) next to each collection/table name in sidebar sub-items
- Icon appears on hover (opacity-0 → group-hover:opacity-100)
- Clicking the info icon opens the CollectionInspector sheet for that specific collection/table
- Each connection item tracks `inspecting` state independently
- Fixed pre-existing health dot naming issue in DynamoConnectionItem

## Validation

- `npx tsc --noEmit` passes with 0 errors
- `npx vite build` passes cleanly (3 builds)
