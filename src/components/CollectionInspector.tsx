import type { ConnectionType } from "@/atoms/mongoConnectionsAtom";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { SchemaFieldInfo, SchemaSnapshot } from "@/types/electron.d";
import * as flatted from "flatted";
import { ChevronDown, ChevronRight, Database, Key, Zap } from "lucide-react";
import { useEffect, useState } from "react";

interface CollectionInspectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  connectionUri: string;
  collectionName: string;
  connectionType: ConnectionType;
}

// --- MongoDB schema tree node ---

function SchemaFieldNode({
  name,
  field,
  totalSampled,
  level,
  defaultExpanded,
}: {
  name: string;
  field: SchemaFieldInfo;
  totalSampled: number;
  level: number;
  defaultExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded ?? level < 1);
  const hasChildren = field.children && Object.keys(field.children).length > 0;

  return (
    <div>
      <button
        onClick={() => hasChildren && setExpanded(!expanded)}
        className={cn(
          "flex w-full items-center gap-1.5 py-1 text-xs hover:bg-muted/50 rounded-sm px-1",
          !hasChildren && "cursor-default"
        )}
        style={{ paddingLeft: `${level * 14 + 4}px` }}
      >
        {hasChildren ? (
          expanded ? (
            <ChevronDown className="size-3 shrink-0 text-muted-foreground" />
          ) : (
            <ChevronRight className="size-3 shrink-0 text-muted-foreground" />
          )
        ) : (
          <span className="w-3 shrink-0" />
        )}
        <span className="font-medium text-foreground">{name}</span>
        <span className="text-muted-foreground">{field.types.join(" | ")}</span>
        <span className="ml-auto text-muted-foreground/70 tabular-nums">
          {field.count}/{totalSampled}
        </span>
      </button>
      {field.examples.length > 0 && expanded && (
        <div
          className="text-[10px] text-muted-foreground/60 truncate"
          style={{ paddingLeft: `${level * 14 + 22}px` }}
        >
          e.g. {field.examples.slice(0, 3).join(", ")}
        </div>
      )}
      {hasChildren && expanded && (
        <div>
          {Object.entries(field.children!).map(([childName, childField]) => (
            <SchemaFieldNode
              key={childName}
              name={childName}
              field={childField}
              totalSampled={totalSampled}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// --- MongoDB inspector content ---

function MongoInspectorContent({
  connectionUri,
  collectionName,
}: {
  connectionUri: string;
  collectionName: string;
}) {
  const [schema, setSchema] = useState<SchemaSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const result = await window.ipcRenderer.introspectCollection(
          connectionUri,
          collectionName
        );
        if (cancelled) return;
        if (result.success && result.schema) {
          setSchema(result.schema);
        } else {
          setError(result.error ?? "Failed to introspect collection");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unknown error");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [connectionUri, collectionName]);

  if (loading) {
    return (
      <div className="space-y-3 p-4">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-4 w-3/5" />
        <Skeleton className="h-4 w-2/5" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 text-sm text-destructive">
        <p>Failed to load schema:</p>
        <p className="mt-1 font-mono text-xs">{error}</p>
      </div>
    );
  }

  if (!schema) return null;

  const fieldCount = Object.keys(schema.fields).length;

  return (
    <div className="flex flex-col gap-4 p-4">
      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-md border p-2.5">
          <div className="text-muted-foreground">Fields</div>
          <div className="text-lg font-semibold">{fieldCount}</div>
        </div>
        <div className="rounded-md border p-2.5">
          <div className="text-muted-foreground">Sampled</div>
          <div className="text-lg font-semibold">{schema.totalSampled}</div>
        </div>
      </div>

      {/* Field tree */}
      <div>
        <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
          Fields
        </h4>
        <div className="rounded-md border divide-y">
          {Object.entries(schema.fields).map(([name, field]) => (
            <SchemaFieldNode
              key={name}
              name={name}
              field={field}
              totalSampled={schema.totalSampled}
              level={0}
              defaultExpanded
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// --- DynamoDB inspector content ---

type DynamoTableInfo = {
  TableName?: string;
  TableStatus?: string;
  ItemCount?: number;
  TableSizeBytes?: number;
  KeySchema?: { AttributeName: string; KeyType: string }[];
  AttributeDefinitions?: { AttributeName: string; AttributeType: string }[];
  GlobalSecondaryIndexes?: {
    IndexName: string;
    IndexStatus?: string;
    KeySchema: { AttributeName: string; KeyType: string }[];
    ItemCount?: number;
  }[];
  LocalSecondaryIndexes?: {
    IndexName: string;
    KeySchema: { AttributeName: string; KeyType: string }[];
    ItemCount?: number;
  }[];
  BillingModeSummary?: { BillingMode?: string };
};

function DynamoInspectorContent({
  connectionUri,
  collectionName,
}: {
  connectionUri: string;
  collectionName: string;
}) {
  const [tableInfo, setTableInfo] = useState<DynamoTableInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const result = await window.ipcRenderer.dynamoDescribeTable(
          connectionUri,
          collectionName
        );
        if (cancelled) return;
        if (result.success && result.result) {
          const parsed =
            typeof result.result === "string"
              ? flatted.parse(result.result)
              : result.result;
          setTableInfo(parsed as DynamoTableInfo);
        } else {
          setError(
            (result as { error?: string }).error ?? "Failed to describe table"
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unknown error");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [connectionUri, collectionName]);

  if (loading) {
    return (
      <div className="space-y-3 p-4">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 text-sm text-destructive">
        <p>Failed to load table info:</p>
        <p className="mt-1 font-mono text-xs">{error}</p>
      </div>
    );
  }

  if (!tableInfo) return null;

  const attrTypes: Record<string, string> = {};
  for (const attr of tableInfo.AttributeDefinitions ?? []) {
    attrTypes[attr.AttributeName] = attr.AttributeType;
  }

  function renderKeySchema(keys: { AttributeName: string; KeyType: string }[]) {
    return keys.map((k) => (
      <div key={k.AttributeName} className="flex items-center gap-2 text-xs">
        <Key className="size-3 text-muted-foreground" />
        <span className="font-medium">{k.AttributeName}</span>
        <span className="text-muted-foreground">
          ({k.KeyType === "HASH" ? "Partition" : "Sort"})
        </span>
        {attrTypes[k.AttributeName] && (
          <span className="text-muted-foreground/70">
            {attrTypes[k.AttributeName]}
          </span>
        )}
      </div>
    ));
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      {/* Summary stats */}
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-md border p-2.5">
          <div className="text-muted-foreground">Status</div>
          <div className="font-semibold text-green-600 dark:text-green-500">
            {tableInfo.TableStatus ?? "Unknown"}
          </div>
        </div>
        <div className="rounded-md border p-2.5">
          <div className="text-muted-foreground">Items</div>
          <div className="text-lg font-semibold">
            {tableInfo.ItemCount?.toLocaleString() ?? "—"}
          </div>
        </div>
        {tableInfo.TableSizeBytes != null && (
          <div className="rounded-md border p-2.5">
            <div className="text-muted-foreground">Size</div>
            <div className="font-semibold">
              {formatBytes(tableInfo.TableSizeBytes)}
            </div>
          </div>
        )}
        {tableInfo.BillingModeSummary?.BillingMode && (
          <div className="rounded-md border p-2.5">
            <div className="text-muted-foreground">Billing</div>
            <div className="font-semibold text-xs">
              {tableInfo.BillingModeSummary.BillingMode === "PAY_PER_REQUEST"
                ? "On-Demand"
                : "Provisioned"}
            </div>
          </div>
        )}
      </div>

      {/* Primary Key */}
      {tableInfo.KeySchema && (
        <div>
          <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
            Primary Key
          </h4>
          <div className="rounded-md border p-3 space-y-1.5">
            {renderKeySchema(tableInfo.KeySchema)}
          </div>
        </div>
      )}

      {/* GSIs */}
      {tableInfo.GlobalSecondaryIndexes &&
        tableInfo.GlobalSecondaryIndexes.length > 0 && (
          <div>
            <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
              Global Secondary Indexes (
              {tableInfo.GlobalSecondaryIndexes.length})
            </h4>
            <div className="space-y-2">
              {tableInfo.GlobalSecondaryIndexes.map((gsi) => (
                <div key={gsi.IndexName} className="rounded-md border p-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-medium">{gsi.IndexName}</span>
                    {gsi.IndexStatus && (
                      <span className="text-[10px] text-muted-foreground">
                        {gsi.IndexStatus}
                      </span>
                    )}
                  </div>
                  <div className="space-y-1">
                    {renderKeySchema(gsi.KeySchema)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      {/* LSIs */}
      {tableInfo.LocalSecondaryIndexes &&
        tableInfo.LocalSecondaryIndexes.length > 0 && (
          <div>
            <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
              Local Secondary Indexes ({tableInfo.LocalSecondaryIndexes.length})
            </h4>
            <div className="space-y-2">
              {tableInfo.LocalSecondaryIndexes.map((lsi) => (
                <div key={lsi.IndexName} className="rounded-md border p-3">
                  <span className="text-xs font-medium mb-1.5 block">
                    {lsi.IndexName}
                  </span>
                  <div className="space-y-1">
                    {renderKeySchema(lsi.KeySchema)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
    </div>
  );
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

// --- Main component ---

export function CollectionInspector({
  open,
  onOpenChange,
  connectionUri,
  collectionName,
  connectionType,
}: CollectionInspectorProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-[360px] sm:max-w-[400px] overflow-y-auto"
      >
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            {connectionType === "dynamodb" ? (
              <Zap className="size-4" />
            ) : (
              <Database className="size-4" />
            )}
            {collectionName}
          </SheetTitle>
          <SheetDescription>
            {connectionType === "dynamodb"
              ? "DynamoDB table schema and indexes"
              : "Collection schema from sampled documents"}
          </SheetDescription>
        </SheetHeader>
        {connectionType === "dynamodb" ? (
          <DynamoInspectorContent
            connectionUri={connectionUri}
            collectionName={collectionName}
          />
        ) : (
          <MongoInspectorContent
            connectionUri={connectionUri}
            collectionName={collectionName}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
