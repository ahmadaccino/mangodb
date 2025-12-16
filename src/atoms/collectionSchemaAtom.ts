import type { SchemaSnapshot } from "@/types/electron.d";
import { atom } from "jotai";

export type SchemaState = {
  schema: SchemaSnapshot | null;
  loading: boolean;
  error: string | null;
  timestamp: number;
};

// Keyed by `${connectionUri}::${collectionName}`
export type CollectionSchemasMap = Record<string, SchemaState>;

export const collectionSchemasAtom = atom<CollectionSchemasMap>({});

// Helper function to get a schema key
export function getSchemaKey(
  connectionUri: string,
  collectionName: string
): string {
  return `${connectionUri}::${collectionName}`;
}




