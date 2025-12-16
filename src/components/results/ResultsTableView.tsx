import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

interface ResultsTableViewProps {
  data: unknown;
  onDrillDown: (...keys: string[]) => void;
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
  // Handle MongoDB ObjectId
  if (
    value &&
    typeof value === "object" &&
    "$oid" in value &&
    typeof (value as Record<string, unknown>).$oid === "string"
  ) {
    return `ObjectId("${(value as { $oid: string }).$oid}")`;
  }
  // Handle ObjectId with toString method (from driver)
  if (
    value &&
    typeof value === "object" &&
    "toString" in value &&
    typeof (value as { toString: unknown }).toString === "function" &&
    Object.prototype.toString.call(value).includes("ObjectID")
  ) {
    return `ObjectId("${value.toString()}")`;
  }
  return null;
}

function formatDate(value: unknown): string | null {
  // Handle MongoDB Date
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

function CellValue({
  value,
  fieldKey,
  rowIndex,
  onDrillDown,
}: {
  value: unknown;
  fieldKey: string;
  rowIndex: number | null;
  onDrillDown: (...keys: string[]) => void;
}) {
  // Handle ObjectId
  const objectIdStr = formatObjectId(value);
  if (objectIdStr) {
    return (
      <span className="font-mono text-xs text-muted-foreground">
        {objectIdStr}
      </span>
    );
  }

  // Handle Date
  const dateStr = formatDate(value);
  if (dateStr) {
    return <span className="text-muted-foreground">{dateStr}</span>;
  }

  // Handle primitives
  if (isPrimitive(value)) {
    return (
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
    );
  }

  // Handle arrays
  if (Array.isArray(value)) {
    const handleClick = () => {
      if (rowIndex !== null) {
        onDrillDown(String(rowIndex), fieldKey);
      } else {
        onDrillDown(fieldKey);
      }
    };
    return (
      <button
        onClick={handleClick}
        className="rounded bg-muted px-2 py-0.5 font-mono text-xs hover:bg-muted/80"
      >
        [{value.length}]
      </button>
    );
  }

  // Handle objects
  if (typeof value === "object" && value !== null) {
    const handleClick = () => {
      if (rowIndex !== null) {
        onDrillDown(String(rowIndex), fieldKey);
      } else {
        onDrillDown(fieldKey);
      }
    };
    return (
      <button
        onClick={handleClick}
        className="rounded bg-muted px-2 py-0.5 font-mono text-xs hover:bg-muted/80"
      >
        {"{...}"}
      </button>
    );
  }

  return <span>-</span>;
}

export function ResultsTableView({ data, onDrillDown }: ResultsTableViewProps) {
  // Handle null/undefined
  if (data === null || data === undefined) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        No data to display
      </div>
    );
  }

  // Handle primitives - show single value
  if (isPrimitive(data)) {
    return (
      <div className="p-4">
        <span className="font-mono">{formatPrimitive(data)}</span>
      </div>
    );
  }

  // Handle array of documents (main case)
  if (Array.isArray(data)) {
    if (data.length === 0) {
      return (
        <div className="flex h-full items-center justify-center text-muted-foreground">
          Empty array
        </div>
      );
    }

    // Collect all unique keys from all objects in the array
    const allKeys = new Set<string>();
    data.forEach((item) => {
      if (item && typeof item === "object" && !Array.isArray(item)) {
        Object.keys(item).forEach((key) => allKeys.add(key));
      }
    });

    // Ensure _id is first if present
    const keys = Array.from(allKeys);
    const idIndex = keys.indexOf("_id");
    if (idIndex > 0) {
      keys.splice(idIndex, 1);
      keys.unshift("_id");
    }

    // If array of primitives
    if (keys.length === 0) {
      return (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">#</TableHead>
              <TableHead>Value</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((item, idx) => (
              <TableRow key={idx}>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {idx}
                </TableCell>
                <TableCell>
                  <CellValue
                    value={item}
                    fieldKey="value"
                    rowIndex={idx}
                    onDrillDown={onDrillDown}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      );
    }

    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-16 sticky left-0 bg-background">
              #
            </TableHead>
            {keys.map((key) => (
              <TableHead key={key}>{key}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((item, idx) => (
            <TableRow key={idx}>
              <TableCell className="font-mono text-xs text-muted-foreground sticky left-0 bg-background">
                {idx}
              </TableCell>
              {keys.map((key) => {
                const value =
                  item && typeof item === "object"
                    ? (item as Record<string, unknown>)[key]
                    : undefined;
                return (
                  <TableCell key={key}>
                    <CellValue
                      value={value}
                      fieldKey={key}
                      rowIndex={idx}
                      onDrillDown={onDrillDown}
                    />
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  }

  // Handle single object
  if (typeof data === "object") {
    const entries = Object.entries(data as Record<string, unknown>);

    if (entries.length === 0) {
      return (
        <div className="flex h-full items-center justify-center text-muted-foreground">
          Empty object
        </div>
      );
    }

    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Key</TableHead>
            <TableHead>Value</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map(([key, value]) => (
            <TableRow key={key}>
              <TableCell className="font-mono text-sm font-medium">
                {key}
              </TableCell>
              <TableCell>
                <CellValue
                  value={value}
                  fieldKey={key}
                  rowIndex={null}
                  onDrillDown={onDrillDown}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  }

  return (
    <div className="flex h-full items-center justify-center text-muted-foreground">
      Unable to display data as table
    </div>
  );
}




