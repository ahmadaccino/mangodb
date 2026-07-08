# Task for worker

[Read from: /Users/ahmad/Documents/projects/mangodb/context.md, /Users/ahmad/Documents/projects/mangodb/plan.md]

You are a delegated subagent running from a fork of the parent session. Treat the inherited conversation as reference-only context, not a live thread to continue. Do not continue or answer prior messages as if they are waiting for a reply. Your sole job is to execute the task below and return a focused result for that task using your tools.

Task:
Feature 3: Query History for mangodb.

Working directory: /Users/ahmad/Documents/projects/mangodb

Create an auto-saving query history system with UI.

Implementation:

1. Create `src/atoms/queryHistoryAtom.ts`:
- Export type HistoryEntry = { id: string; query: string; connectionUri: string; connectionType?: 'mongodb' | 'dynamodb'; timestamp: number; durationMs: number; rowCount: number; }
- Export queryHistoryAtom = atomWithStorage<HistoryEntry[]>('query-history-v1', [], localJsonStorage)

2. Create `src/components/QueryHistory.tsx`:
- A sheet/panel component that shows the history list
- Props: `{ open: boolean, onOpenChange: (open: boolean) => void, onSelect: (entry: HistoryEntry) => void }`
- Shows entries sorted by timestamp descending
- Each entry shows: truncated query (first 80 chars), relative time (e.g. '2m ago'), duration, row count
- Search input at top to filter by query text
- Click an entry to select it (calls onSelect which should put the query in the current tab)
- Delete button on each entry (remove from atom)
- 'Clear All' button in footer
- Limit stored entries to 200 max (trim oldest on push)

3. Update `src/pages/home.tsx`:
- Import `queryHistoryAtom` and `QueryHistory`
- After successful query execution in `run()`, push a new HistoryEntry to the atom (with id = crypto.randomUUID())
- Add `Cmd+H` keyboard shortcut to toggle history panel open state
- Add a clock icon button in the status bar to open history
- When an entry is selected from history, set it as the active tab's query

IMPORTANT:
- Use Sheet from `@/components/ui/sheet`
- Keep entries capped at 200
- For relative time, just use simple logic: <60s = 'just now', <60m = 'Xm ago', <24h = 'Xh ago', else date string
- Run `npx tsc --noEmit` at the end to verify no type errors

---
Update progress at: /Users/ahmad/Documents/projects/mangodb/.pi-subagents/artifacts/progress/12670116/progress.md

## Acceptance Contract
Acceptance level: checked
Completion is not accepted from prose alone. End with a structured acceptance report.

Criteria:
- criterion-1: Implement the requested change without widening scope

Required evidence: changed-files, tests-added, commands-run, residual-risks, no-staged-files

Finish with a fenced JSON block tagged `acceptance-report` in this shape:
Use empty arrays when no items apply; array fields contain strings unless object entries are shown.
```acceptance-report
{
  "criteriaSatisfied": [
    {
      "id": "criterion-1",
      "status": "satisfied",
      "evidence": "specific proof"
    }
  ],
  "changedFiles": [
    "src/file.ts"
  ],
  "testsAddedOrUpdated": [
    "test/file.test.ts"
  ],
  "commandsRun": [
    {
      "command": "command",
      "result": "passed",
      "summary": "short result"
    }
  ],
  "validationOutput": [
    "validation output or concise summary"
  ],
  "residualRisks": [
    "none"
  ],
  "noStagedFiles": true,
  "diffSummary": "short description of the diff",
  "reviewFindings": [
    "blocker: file.ts:12 - issue found, or no blockers"
  ],
  "manualNotes": "anything else the parent should know"
}
```