import { atomWithStorage } from "jotai/utils";

export const tablesAtom = atomWithStorage<string[]>("tables", []);
