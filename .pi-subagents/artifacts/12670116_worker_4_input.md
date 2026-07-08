# Task for worker

[Read from: /Users/ahmad/Documents/projects/mangodb/context.md, /Users/ahmad/Documents/projects/mangodb/plan.md]

You are a delegated subagent running from a fork of the parent session. Treat the inherited conversation as reference-only context, not a live thread to continue. Do not continue or answer prior messages as if they are waiting for a reply. Your sole job is to execute the task below and return a focused result for that task using your tools.

Task:
Feature 5: Connection Health & Status for mangodb.

Working directory: /Users/ahmad/Documents/projects/mangodb

Add connection health indicators to the sidebar.

Implementation:

1. Add IPC handler in `electron/main.ts` (add AFTER the existing dynamo handlers, BEFORE the app.on lines):
- Add: ipcMain.handle('ping-connection', async (_event, uri: string, type: 'mongodb' | 'dynamodb') => { ... })
- For dynamodb: create a new DynamoDBClient with endpoint=uri, requestHandler requestTimeout 3000, and send ListTablesCommand({Limit:1})
- For mongodb: create a new MongoClient with serverSelectionTimeoutMS:3000, call db().admin().ping(), then close
- Return { success: true, latencyMs } or { success: false, latencyMs, error }
- Do NOT reuse the existing mongoClient singleton

2. Add to preload (`electron/preload.ts`):
- pingConnection: (uri: string, type: string) => ipcRenderer.invoke('ping-connection', uri, type)

3. Add to types (`src/types/electron.d.ts`):
- Add pingConnection: (uri: string, type: string) => Promise<{ success: boolean; latencyMs: number; error?: string }>

4. Create `src/hooks/useConnectionHealth.ts`:
- Export type HealthStatus = 'connected' | 'error' | 'checking' | 'unknown'
- Export function useConnectionHealth(connection: MongoConnection): { status: HealthStatus, latencyMs: number | null }
- On mount: set status to 'checking', call pingConnection, set result
- Set up 60-second interval to re-check
- Cleanup on unmount

5. Update `src/components/sidebar/nav-main.tsx`:
- Import useConnectionHealth
- In MongoConnectionItem and DynamoConnectionItem, call the hook
- Add a colored dot (div with size-2 rounded-full) next to connection name:
  - bg-green-500 for 'connected'
  - bg-red-500 for 'error'
  - bg-amber-500 animate-pulse for 'checking'
  - bg-gray-500 for 'unknown'
- Show latency as subtle text when connected: `(23ms)`

IMPORTANT:
- Use fresh clients for ping, never reuse singletons
- Always use requestTimeout/serverSelectionTimeoutMS of 3000 to prevent hangs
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