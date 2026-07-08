import { localJsonStorage as localJSONStorage } from "@/lib/utils";
import { atomWithStorage } from "jotai/utils";
import type { ConnectionType } from "./mongoConnectionsAtom";

export type QueryTab = {
  id: string;
  /**
   * Base label for the tab, e.g. collection name or "Query 3".
   * Numbering for duplicates is handled at render time.
   */
  label: string;
  query: string;
  connectionUri: string;
  connectionType?: ConnectionType;
  /** When true, auto-execute on first activation */
  autoRun?: boolean;
};

// All query tabs
export const queryTabsAtom = atomWithStorage<QueryTab[]>(
  "query-tabs-v1",
  [],
  localJSONStorage
);

// Active tab id
export const activeQueryTabIdAtom = atomWithStorage<string | null>(
  "active-query-tab-id-v1",
  null,
  localJSONStorage
);

const COLLECTION_REGEXES = [
  /db\.getCollection\(["'`](?<name>[\w.-]+)["'`]\)/i,
  /db\.collection\(["'`](?<name>[\w.-]+)["'`]\)/i,
  /db\.(?<name>[\w.-]+)\.find/i,
];

export function extractCollectionName(
  query: string | undefined
): string | null {
  if (!query) return null;
  for (const regex of COLLECTION_REGEXES) {
    const match = query.match(regex);
    if (match?.groups?.name) {
      return match.groups.name;
    }
  }
  return null;
}

export function deriveBaseLabel(
  query: string | undefined,
  fallbackLabel: string
): string {
  return extractCollectionName(query) ?? fallbackLabel;
}

export function getDisplayLabel(tab: QueryTab, tabs: QueryTab[]): string {
  const base = tab.label?.trim() || "Query";
  const group = tabs.filter(
    (candidate) => (candidate.label?.trim() || "Query") === base
  );
  if (group.length <= 1) return base;
  const index = group.findIndex((candidate) => candidate.id === tab.id);
  return `${base} ${index + 1}`;
}
