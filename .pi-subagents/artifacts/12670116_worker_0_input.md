# Task for worker

[Read from: /Users/ahmad/Documents/projects/mangodb/context.md, /Users/ahmad/Documents/projects/mangodb/plan.md]

You are a delegated subagent running from a fork of the parent session. Treat the inherited conversation as reference-only context, not a live thread to continue. Do not continue or answer prior messages as if they are waiting for a reply. Your sole job is to execute the task below and return a focused result for that task using your tools.

Task:
Feature 1: AI Query Generator for mangodb.

Working directory: /Users/ahmad/Documents/projects/mangodb

Create an AI-powered natural language to query generator. The user types English and gets a MongoDB or DynamoDB PartiQL query.

Implementation:

1. Create `src/lib/ai.ts`:
- Export `generateQuery(opts: { prompt: string, schema: string | null, connectionType: 'mongodb' | 'dynamodb', apiKey: string, model?: string }): Promise<string>`
- Use Vercel AI SDK: `import { generateText } from 'ai'` and `import { createOpenAI } from '@ai-sdk/openai'`
- System prompt should instruct the LLM to generate ONLY the query, no explanation. For MongoDB output JavaScript expressions like `db.getCollection('users').find({...})`. For DynamoDB output PartiQL like `SELECT * FROM "table" WHERE ...`
- Pass schema context if available
- Default model: `gpt-4o-mini`

2. Create `src/atoms/aiSettingsAtom.ts`:
- `aiApiKeyAtom` - atomWithStorage persisted to localStorage key `ai-api-key`
- `aiModelAtom` - atomWithStorage persisted to localStorage key `ai-model`, default `gpt-4o-mini`

3. Create `src/components/AiQueryBar.tsx`:
- A compact bar that appears above the Monaco editor when toggled
- Input field with placeholder 'Describe what you want to query...'
- A sparkle/wand icon button to submit
- Loading state while generating
- On success: inserts the generated query into the editor (calls `onChange` prop)
- If no API key is set, show a small inline prompt to configure it
- A gear icon that opens a small popover to set API key + model
- Props: `{ connectionType: ConnectionType, schema: SchemaSnapshot | null, onQueryGenerated: (query: string) => void, visible: boolean }`

4. Integrate in `src/pages/home.tsx`:
- Add a state `showAiBar` (default false)
- Add keyboard shortcut `Cmd+K` to toggle `showAiBar`
- Add a small sparkle button in the header next to Run
- Render `<AiQueryBar>` above the editor panel when `showAiBar` is true
- Pass the current tab's connectionType, schema from useCollectionSchema, and onQueryGenerated that sets the query in the active tab

IMPORTANT:
- Do NOT modify electron/main.ts - this all runs in the renderer process
- Use dynamic import for AI SDK to avoid bundling issues
- The API key input should be type='password'
- Keep the bar minimal - single line, not a modal
- Run `npx tsc --noEmit` at the end to verify no type errors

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