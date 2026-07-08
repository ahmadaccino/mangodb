# Task for worker

[Read from: /Users/ahmad/Documents/projects/mangodb/context.md, /Users/ahmad/Documents/projects/mangodb/plan.md]

You are a delegated subagent running from a fork of the parent session. Treat the inherited conversation as reference-only context, not a live thread to continue. Do not continue or answer prior messages as if they are waiting for a reply. Your sole job is to execute the task below and return a focused result for that task using your tools.

Task:
Feature 4: Export Results for mangodb.

Working directory: /Users/ahmad/Documents/projects/mangodb

Add JSON and CSV export for query results.

Implementation:

1. Add IPC handler in `electron/main.ts` (add AFTER the existing dynamo handlers, BEFORE the app.on lines):
- Import `dialog` at the top: change `import { app, BrowserWindow, ipcMain } from 'electron'` to `import { app, BrowserWindow, dialog, ipcMain } from 'electron'`
- Add: ipcMain.handle('export-save-file', async (_event, opts: { defaultName: string, content: string, fileType: 'json' | 'csv' }) => { ... use dialog.showSaveDialog and fs.writeFileSync ... return { success: true, filePath } or { success: false } })

2. Add to preload (`electron/preload.ts`) in the DynamoDB section:
- exportSaveFile: (opts: { defaultName: string, content: string, fileType: 'json' | 'csv' }) => ipcRenderer.invoke('export-save-file', opts)

3. Add to types (`src/types/electron.d.ts`):
- Add exportSaveFile to the Window.ipcRenderer interface with appropriate type

4. Create `src/lib/export.ts`:
- `resultsToJson(data: unknown): string` — JSON.stringify(data, null, 2)
- `resultsToCsv(data: unknown): string` — if array of objects: collect all unique keys as headers, map each row, handle nested objects by stringifying, escape commas and quotes

5. Create `src/components/ExportButton.tsx`:
- A dropdown button using DropdownMenu from `@/components/ui/dropdown-menu`
- Options: 'Copy JSON', 'Copy CSV', 'Save as JSON...', 'Save as CSV...'
- Copy uses navigator.clipboard.writeText()
- Save uses the new exportSaveFile IPC
- Props: `{ data: unknown }`
- Uses Download icon from lucide
- Only renders/enabled when data is a non-empty array

6. Integrate in `src/components/results/ResultsPane.tsx`:
- Import ExportButton
- Render it in the toolbar div next to the ToggleGroup, with the current `result` as data prop

IMPORTANT:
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