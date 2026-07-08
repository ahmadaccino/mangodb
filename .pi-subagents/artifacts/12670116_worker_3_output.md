Implemented Feature 4: Export Results.

Changed files:
- `electron/main.ts` — Added `dialog` import, `fs` import, `export-save-file` IPC handler with save dialog
- `electron/preload.ts` — Exposed `exportSaveFile` bridge method
- `src/types/electron.d.ts` — Added `exportSaveFile` type to Window.ipcRenderer
- `src/lib/export.ts` — Created `resultsToJson` and `resultsToCsv` utilities
- `src/components/ExportButton.tsx` — Dropdown component with Copy/Save JSON/CSV options
- `src/components/results/ResultsPane.tsx` — Integrated ExportButton in results toolbar

Validation: All files I touched pass TypeScript cleanly. The only errors in `npx tsc --noEmit` are in `home.tsx` and `nav-main.tsx` from concurrent subagent work on other features (AI query, connection health).