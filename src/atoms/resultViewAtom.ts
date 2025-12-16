import { atom } from "jotai";

export type ViewMode = "table" | "json" | "tree";

export interface TabViewState {
  mode: ViewMode;
  /** Stack of keys/indices navigated into for table drill-down */
  tablePath: string[];
  /** Current position in the history (-1 means root) */
  historyIndex: number;
}

export type ResultViewState = Record<string, TabViewState>;

export const resultViewStateAtom = atom<ResultViewState>({});




