# Task for worker

[Read from: /Users/ahmad/Documents/projects/mangodb/context.md, /Users/ahmad/Documents/projects/mangodb/plan.md]

You are a delegated subagent running from a fork of the parent session. Treat the inherited conversation as reference-only context, not a live thread to continue. Do not continue or answer prior messages as if they are waiting for a reply. Your sole job is to execute the task below and return a focused result for that task using your tools.

Task:
Feature 2: Collection/Table Inspector for mangodb.

Working directory: /Users/ahmad/Documents/projects/mangodb

Create a collection/table inspector panel that shows schema details at a glance.

Implementation:

1. Create `src/components/CollectionInspector.tsx`:
- A slide-out panel (using the existing Sheet component from shadcn) that shows:
  - For MongoDB: field tree with path, type(s), occurrence count, example values (from existing introspect-collection IPC)
  - For DynamoDB: key schema (PK/SK), GSI list with their key schemas, table status, item count
- Props: `{ open: boolean, onOpenChange: (open: boolean) => void, connectionUri: string, collectionName: string, connectionType: ConnectionType }`
- Fetches data on open using existing IPC methods: `window.ipcRenderer.introspectCollection` for MongoDB, `window.ipcRenderer.dynamoDescribeTable` for DynamoDB
- Shows loading skeleton while fetching
- For MongoDB, render a tree structure: each field shows `fieldName: Type1 | Type2 (count/total)` with example values in muted text
- For DynamoDB, render: Table name, Key Schema section (PK + SK with types), GSIs section (each with name + keys), Table metrics if available

2. Update `src/components/sidebar/nav-main.tsx`:
- Add an info icon (lucide `Info`) next to each collection/table name in the sidebar sub-items
- Clicking the info icon opens the inspector sheet for that collection
- Import and render `<CollectionInspector>` at the bottom of each connection component
- Track `inspecting` state: `{ collectionName: string } | null`

IMPORTANT:
- Reuse existing IPC methods, do NOT add new ones
- Use `@/components/ui/sheet` for the slide-out
- Use `@/components/ui/skeleton` for loading states
- The tree should be collapsible for nested objects (reuse patterns from ResultsTreeView)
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