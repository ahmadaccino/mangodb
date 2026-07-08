import { localJsonStorage } from "@/lib/utils";
import { atomWithStorage } from "jotai/utils";

export type HistoryEntry = {
  id: string;
  query: string;
  connectionUri: string;
  connectionType?: "mongodb" | "dynamodb";
  timestamp: number;
  durationMs: number;
  rowCount: number;
};

export const queryHistoryAtom = atomWithStorage<HistoryEntry[]>(
  "query-history-v1",
  [],
  localJsonStorage
);

const MAX_HISTORY = 200;

export function pushHistoryEntry(
  history: HistoryEntry[],
  entry: HistoryEntry
): HistoryEntry[] {
  const next = [entry, ...history];
  if (next.length > MAX_HISTORY) {
    return next.slice(0, MAX_HISTORY);
  }
  return next;
}
