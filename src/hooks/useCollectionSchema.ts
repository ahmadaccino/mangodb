import {
  collectionSchemasAtom,
  type SchemaState,
} from "@/atoms/collectionSchemaAtom";
import { extractCollectionName, type QueryTab } from "@/atoms/queriesAtom";
import type { SchemaSnapshot } from "@/types/electron.d";
import { useAtom } from "jotai/react";
import { useCallback, useEffect, useRef } from "react";

const STALE_TIME_MS = 5 * 60 * 1000; // 5 minutes

function getSchemaKey(connectionUri: string, collectionName: string): string {
  return `${connectionUri}::${collectionName}`;
}

export function useCollectionSchema(tab: QueryTab | undefined): {
  schema: SchemaSnapshot | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
  collectionName: string | null;
} {
  const [schemasMap, setSchemasMap] = useAtom(collectionSchemasAtom);
  const pendingRequests = useRef<Set<string>>(new Set());

  const connectionUri = tab?.connectionUri ?? "";
  const collectionName = tab ? extractCollectionName(tab.query) : null;
  const schemaKey =
    connectionUri && collectionName
      ? getSchemaKey(connectionUri, collectionName)
      : null;

  const currentState: SchemaState | null = schemaKey
    ? schemasMap[schemaKey] ?? null
    : null;

  const fetchSchema = useCallback(
    async (force = false) => {
      if (!connectionUri || !collectionName || !schemaKey) return;

      // Check if already pending
      if (pendingRequests.current.has(schemaKey)) return;

      // Check staleness
      const existing = schemasMap[schemaKey];
      if (
        !force &&
        existing &&
        existing.schema &&
        Date.now() - existing.timestamp < STALE_TIME_MS
      ) {
        return;
      }

      pendingRequests.current.add(schemaKey);

      // Set loading state
      setSchemasMap((prev) => ({
        ...prev,
        [schemaKey]: {
          schema: prev[schemaKey]?.schema ?? null,
          loading: true,
          error: null,
          timestamp: prev[schemaKey]?.timestamp ?? 0,
        },
      }));

      try {
        const result = await window.ipcRenderer.introspectCollection(
          connectionUri,
          collectionName
        );

        if (result.success && result.schema) {
          setSchemasMap((prev) => ({
            ...prev,
            [schemaKey]: {
              schema: result.schema!,
              loading: false,
              error: null,
              timestamp: Date.now(),
            },
          }));
        } else {
          setSchemasMap((prev) => ({
            ...prev,
            [schemaKey]: {
              schema: prev[schemaKey]?.schema ?? null,
              loading: false,
              error: result.error ?? "Unknown error",
              timestamp: prev[schemaKey]?.timestamp ?? 0,
            },
          }));
        }
      } catch (err) {
        setSchemasMap((prev) => ({
          ...prev,
          [schemaKey]: {
            schema: prev[schemaKey]?.schema ?? null,
            loading: false,
            error: err instanceof Error ? err.message : "Unknown error",
            timestamp: prev[schemaKey]?.timestamp ?? 0,
          },
        }));
      } finally {
        pendingRequests.current.delete(schemaKey);
      }
    },
    [connectionUri, collectionName, schemaKey, schemasMap, setSchemasMap]
  );

  // Fetch on mount and when collection changes
  useEffect(() => {
    if (schemaKey) {
      fetchSchema();
    }
  }, [schemaKey, fetchSchema]);

  const refresh = useCallback(() => {
    fetchSchema(true);
  }, [fetchSchema]);

  return {
    schema: currentState?.schema ?? null,
    loading: currentState?.loading ?? false,
    error: currentState?.error ?? null,
    refresh,
    collectionName,
  };
}




