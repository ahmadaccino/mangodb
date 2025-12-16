import { atom } from "jotai";

export type TabResults = Record<string, unknown>;

export const resultsAtom = atom<TabResults>({});
