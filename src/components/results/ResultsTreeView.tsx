import { cn } from "@/lib/utils";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";

interface ResultsTreeViewProps {
  data: unknown;
}

type PrimitiveValue = string | number | boolean | null | undefined;

function isPrimitive(value: unknown): value is PrimitiveValue {
  return (
    value === null ||
    value === undefined ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  );
}

function formatPrimitive(value: PrimitiveValue): string {
  if (value === null) return "null";
  if (value === undefined) return "undefined";
  if (typeof value === "string") return `"${value}"`;
  if (typeof value === "boolean") return value ? "true" : "false";
  return String(value);
}

function formatObjectId(value: unknown): string | null {
  if (
    value &&
    typeof value === "object" &&
    "$oid" in value &&
    typeof (value as Record<string, unknown>).$oid === "string"
  ) {
    return `ObjectId("${(value as { $oid: string }).$oid}")`;
  }
  return null;
}

function formatDate(value: unknown): string | null {
  if (value && typeof value === "object" && "$date" in value) {
    const dateVal = (value as { $date: unknown }).$date;
    if (typeof dateVal === "string" || typeof dateVal === "number") {
      return new Date(dateVal).toISOString();
    }
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  return null;
}

function getTypeLabel(value: unknown): string {
  if (value === null) return "null";
  if (value === undefined) return "undefined";
  if (Array.isArray(value)) return `Array(${value.length})`;
  if (typeof value === "object") {
    const objectIdStr = formatObjectId(value);
    if (objectIdStr) return "ObjectId";
    const dateStr = formatDate(value);
    if (dateStr) return "Date";
    return `Object`;
  }
  return typeof value;
}

interface TreeNodeProps {
  name: string;
  value: unknown;
  level: number;
  defaultExpanded?: boolean;
}

function TreeNode({
  name,
  value,
  level,
  defaultExpanded = false,
}: TreeNodeProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const objectIdStr = formatObjectId(value);
  const dateStr = formatDate(value);

  // Handle special MongoDB types
  if (objectIdStr) {
    return (
      <div
        className="flex items-center gap-1 py-0.5"
        style={{ paddingLeft: `${level * 16}px` }}
      >
        <span className="w-4" />
        <span className="font-medium text-foreground">{name}:</span>
        <span className="font-mono text-xs text-muted-foreground">
          {objectIdStr}
        </span>
      </div>
    );
  }

  if (dateStr) {
    return (
      <div
        className="flex items-center gap-1 py-0.5"
        style={{ paddingLeft: `${level * 16}px` }}
      >
        <span className="w-4" />
        <span className="font-medium text-foreground">{name}:</span>
        <span className="text-muted-foreground">{dateStr}</span>
      </div>
    );
  }

  // Handle primitives
  if (isPrimitive(value)) {
    return (
      <div
        className="flex items-center gap-1 py-0.5"
        style={{ paddingLeft: `${level * 16}px` }}
      >
        <span className="w-4" />
        <span className="font-medium text-foreground">{name}:</span>
        <span
          className={cn(
            "font-mono text-xs",
            value === null && "text-muted-foreground italic",
            typeof value === "string" && "text-green-600 dark:text-green-400",
            typeof value === "number" && "text-blue-600 dark:text-blue-400",
            typeof value === "boolean" && "text-purple-600 dark:text-purple-400"
          )}
        >
          {formatPrimitive(value)}
        </span>
      </div>
    );
  }

  // Handle arrays and objects
  const isArray = Array.isArray(value);
  const entries = isArray
    ? (value as unknown[]).map((v, i) => [String(i), v] as [string, unknown])
    : Object.entries(value as Record<string, unknown>);

  return (
    <div>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex w-full items-center gap-1 py-0.5 hover:bg-muted/50"
        style={{ paddingLeft: `${level * 16}px` }}
      >
        {isExpanded ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
        )}
        <span className="font-medium text-foreground">{name}</span>
        <span className="text-xs text-muted-foreground">
          {getTypeLabel(value)}
        </span>
      </button>
      {isExpanded && (
        <div>
          {entries.map(([key, val]) => (
            <TreeNode
              key={key}
              name={key}
              value={val}
              level={level + 1}
              defaultExpanded={false}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function ResultsTreeView({ data }: ResultsTreeViewProps) {
  if (data === null || data === undefined) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        No data to display
      </div>
    );
  }

  if (isPrimitive(data)) {
    return (
      <div className="p-4">
        <span className="font-mono">{formatPrimitive(data)}</span>
      </div>
    );
  }

  // For array results, show each document as a top-level expandable node
  if (Array.isArray(data)) {
    if (data.length === 0) {
      return (
        <div className="flex h-full items-center justify-center text-muted-foreground">
          Empty array
        </div>
      );
    }

    return (
      <div className="p-2 font-mono text-sm">
        {data.map((item, idx) => (
          <TreeNode
            key={idx}
            name={`[${idx}]`}
            value={item}
            level={0}
            defaultExpanded={idx === 0}
          />
        ))}
      </div>
    );
  }

  // Single object
  return (
    <div className="p-2 font-mono text-sm">
      {Object.entries(data as Record<string, unknown>).map(([key, val]) => (
        <TreeNode key={key} name={key} value={val} level={0} defaultExpanded />
      ))}
    </div>
  );
}




