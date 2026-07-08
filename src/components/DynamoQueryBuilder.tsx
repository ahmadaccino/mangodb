import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import * as flatted from "flatted";
import {
  ArrowDownAZ,
  ArrowUpAZ,
  Loader2,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

type Operation = "scan" | "query";

type FilterCondition = {
  id: string;
  field: string;
  operator: string;
  value: string;
  valueType: "S" | "N" | "BOOL";
};

type IndexInfo = {
  name: string;
  keySchema: { attributeName: string; keyType: "HASH" | "RANGE" }[];
};

type TableDescription = {
  KeySchema?: { AttributeName: string; KeyType: string }[];
  GlobalSecondaryIndexes?: {
    IndexName: string;
    KeySchema: { AttributeName: string; KeyType: string }[];
  }[];
  LocalSecondaryIndexes?: {
    IndexName: string;
    KeySchema: { AttributeName: string; KeyType: string }[];
  }[];
};

const OPERATORS = [
  { value: "=", label: "= (equals)" },
  { value: "<>", label: "≠ (not equals)" },
  { value: "<", label: "< (less than)" },
  { value: "<=", label: "≤ (less or equal)" },
  { value: ">", label: "> (greater than)" },
  { value: ">=", label: "≥ (greater or equal)" },
  { value: "begins_with", label: "begins with" },
  { value: "contains", label: "contains" },
  { value: "attribute_exists", label: "exists" },
  { value: "attribute_not_exists", label: "not exists" },
];

const KEY_OPERATORS = [
  { value: "=", label: "= (equals)" },
  { value: "<", label: "< (less than)" },
  { value: "<=", label: "≤ (less or equal)" },
  { value: ">", label: "> (greater than)" },
  { value: ">=", label: "≥ (greater or equal)" },
  { value: "begins_with", label: "begins with" },
  { value: "between", label: "between" },
];

interface DynamoQueryBuilderProps {
  endpoint: string;
  tableName: string;
  onResults: (results: unknown) => void;
}

export function DynamoQueryBuilder({
  endpoint,
  tableName,
  onResults,
}: DynamoQueryBuilderProps) {
  const [operation, setOperation] = useState<Operation>("scan");
  const [loading, setLoading] = useState(false);
  const [tableDesc, setTableDesc] = useState<TableDescription | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<string>("");
  const [limit, setLimit] = useState<string>("50");
  const [sortAscending, setSortAscending] = useState(true);

  // Query mode: partition key & sort key
  const [partitionKeyValue, setPartitionKeyValue] = useState("");
  const [sortKeyOperator, setSortKeyOperator] = useState("=");
  const [sortKeyValue, setSortKeyValue] = useState("");
  const [sortKeyValue2, setSortKeyValue2] = useState(""); // for between

  // Filters
  const [filters, setFilters] = useState<FilterCondition[]>([]);

  // Fetch table description
  useEffect(() => {
    if (!endpoint || !tableName) return;
    (async () => {
      const res = await window.ipcRenderer.dynamoDescribeTable(
        endpoint,
        tableName
      );
      if (res.success && res.result) {
        const parsed =
          typeof res.result === "string"
            ? flatted.parse(res.result)
            : res.result;
        setTableDesc(parsed as TableDescription);
      }
    })();
  }, [endpoint, tableName]);

  // Derive indexes
  const indexes: IndexInfo[] = (() => {
    if (!tableDesc) return [];
    const result: IndexInfo[] = [];
    // Table primary key
    if (tableDesc.KeySchema) {
      result.push({
        name: "(Table)",
        keySchema: tableDesc.KeySchema.map((k) => ({
          attributeName: k.AttributeName,
          keyType: k.KeyType as "HASH" | "RANGE",
        })),
      });
    }
    for (const gsi of tableDesc.GlobalSecondaryIndexes ?? []) {
      result.push({
        name: gsi.IndexName,
        keySchema: gsi.KeySchema.map((k) => ({
          attributeName: k.AttributeName,
          keyType: k.KeyType as "HASH" | "RANGE",
        })),
      });
    }
    for (const lsi of tableDesc.LocalSecondaryIndexes ?? []) {
      result.push({
        name: lsi.IndexName,
        keySchema: lsi.KeySchema.map((k) => ({
          attributeName: k.AttributeName,
          keyType: k.KeyType as "HASH" | "RANGE",
        })),
      });
    }
    return result;
  })();

  const currentIndex =
    indexes.find((i) => i.name === selectedIndex) ?? indexes[0] ?? null;
  const partitionKey = currentIndex?.keySchema.find(
    (k) => k.keyType === "HASH"
  );
  const sortKey = currentIndex?.keySchema.find((k) => k.keyType === "RANGE");

  // Set default index
  useEffect(() => {
    if (indexes.length > 0 && !selectedIndex) {
      setSelectedIndex(indexes[0].name);
    }
  }, [indexes, selectedIndex]);

  function addFilter() {
    setFilters((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        field: "",
        operator: "=",
        value: "",
        valueType: "S",
      },
    ]);
  }

  function removeFilter(id: string) {
    setFilters((prev) => prev.filter((f) => f.id !== id));
  }

  function updateFilter(id: string, patch: Partial<FilterCondition>) {
    setFilters((prev) =>
      prev.map((f) => (f.id === id ? { ...f, ...patch } : f))
    );
  }

  function coerceValue(val: string, type: "S" | "N" | "BOOL"): unknown {
    if (type === "N") return Number(val);
    if (type === "BOOL") return val.toLowerCase() === "true";
    return val;
  }

  const buildExpressionParts = useCallback((conditions: FilterCondition[]) => {
    const names: Record<string, string> = {};
    const values: Record<string, unknown> = {};
    const expressions: string[] = [];

    conditions.forEach((f, idx) => {
      if (!f.field) return;
      const nameKey = `#f${idx}`;
      const valKey = `:v${idx}`;
      names[nameKey] = f.field;

      if (
        f.operator === "attribute_exists" ||
        f.operator === "attribute_not_exists"
      ) {
        expressions.push(`${f.operator}(${nameKey})`);
      } else if (f.operator === "begins_with" || f.operator === "contains") {
        values[valKey] = coerceValue(f.value, f.valueType);
        expressions.push(`${f.operator}(${nameKey}, ${valKey})`);
      } else {
        values[valKey] = coerceValue(f.value, f.valueType);
        expressions.push(`${nameKey} ${f.operator} ${valKey}`);
      }
    });

    return { names, values, expressions };
  }, []);

  async function execute() {
    setLoading(true);
    try {
      const parsedLimit = limit ? parseInt(limit, 10) : undefined;
      const indexName =
        selectedIndex && selectedIndex !== "(Table)"
          ? selectedIndex
          : undefined;

      if (operation === "scan") {
        const { names, values, expressions } = buildExpressionParts(filters);
        const res = await window.ipcRenderer.dynamoScan(endpoint, {
          tableName,
          indexName,
          filterExpression: expressions.length
            ? expressions.join(" AND ")
            : undefined,
          expressionAttributeNames: Object.keys(names).length
            ? names
            : undefined,
          expressionAttributeValues: Object.keys(values).length
            ? values
            : undefined,
          limit: parsedLimit,
        });
        if (res.success && res.result) {
          onResults(
            typeof res.result === "string"
              ? flatted.parse(res.result)
              : res.result
          );
        } else {
          onResults({ error: res.error ?? "Scan failed" });
        }
      } else {
        // Query mode
        if (!partitionKey || !partitionKeyValue) {
          onResults({ error: "Partition key value is required for Query" });
          return;
        }

        const names: Record<string, string> = {};
        const values: Record<string, unknown> = {};
        const keyParts: string[] = [];

        // Partition key
        names["#pk"] = partitionKey.attributeName;
        values[":pkval"] = partitionKeyValue;
        keyParts.push("#pk = :pkval");

        // Sort key condition
        if (sortKey && sortKeyValue) {
          names["#sk"] = sortKey.attributeName;
          if (sortKeyOperator === "between") {
            values[":skval1"] = sortKeyValue;
            values[":skval2"] = sortKeyValue2;
            keyParts.push("#sk BETWEEN :skval1 AND :skval2");
          } else if (sortKeyOperator === "begins_with") {
            values[":skval"] = sortKeyValue;
            keyParts.push("begins_with(#sk, :skval)");
          } else {
            values[":skval"] = sortKeyValue;
            keyParts.push(`#sk ${sortKeyOperator} :skval`);
          }
        }

        // Filters
        const {
          names: fNames,
          values: fValues,
          expressions,
        } = buildExpressionParts(filters);
        Object.assign(names, fNames);
        Object.assign(values, fValues);

        const res = await window.ipcRenderer.dynamoQuery(endpoint, {
          tableName,
          indexName,
          keyConditionExpression: keyParts.join(" AND "),
          filterExpression: expressions.length
            ? expressions.join(" AND ")
            : undefined,
          expressionAttributeNames: names,
          expressionAttributeValues: values,
          limit: parsedLimit,
          scanIndexForward: sortAscending,
        });
        if (res.success && res.result) {
          onResults(
            typeof res.result === "string"
              ? flatted.parse(res.result)
              : res.result
          );
        } else {
          onResults({ error: res.error ?? "Query failed" });
        }
      }
    } catch (err) {
      onResults({
        error: err instanceof Error ? err.message : "Unknown error",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-full flex-col gap-0 overflow-auto">
      {/* Operation toggle + Index */}
      <div className="flex items-center gap-3 border-b px-4 py-2">
        <div className="flex items-center gap-1 rounded-md border p-0.5">
          <button
            onClick={() => setOperation("scan")}
            className={cn(
              "rounded px-3 py-1 text-xs font-medium transition-colors",
              operation === "scan"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Scan
          </button>
          <button
            onClick={() => setOperation("query")}
            className={cn(
              "rounded px-3 py-1 text-xs font-medium transition-colors",
              operation === "query"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Query
          </button>
        </div>

        <Separator orientation="vertical" className="h-6" />

        {/* Index selector */}
        <div className="flex items-center gap-2">
          <Label className="text-xs text-muted-foreground whitespace-nowrap">
            Index
          </Label>
          <select
            value={selectedIndex}
            onChange={(e) => setSelectedIndex(e.target.value)}
            className="h-8 rounded-md border border-input bg-background px-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring/50"
          >
            {indexes.map((idx) => (
              <option key={idx.name} value={idx.name}>
                {idx.name}
                {idx.keySchema
                  .map(
                    (k) =>
                      ` ${k.attributeName}${k.keyType === "HASH" ? " (PK)" : " (SK)"}`
                  )
                  .join(",")}
              </option>
            ))}
          </select>
        </div>

        <Separator orientation="vertical" className="h-6" />

        <div className="flex items-center gap-2">
          <Label className="text-xs text-muted-foreground">Limit</Label>
          <Input
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            className="h-8 w-16 text-xs"
            type="number"
            min={1}
          />
        </div>

        {operation === "query" && (
          <>
            <Separator orientation="vertical" className="h-6" />
            <Button
              variant="ghost"
              size="sm"
              className="h-8 gap-1 text-xs"
              onClick={() => setSortAscending(!sortAscending)}
            >
              {sortAscending ? (
                <ArrowUpAZ className="size-3.5" />
              ) : (
                <ArrowDownAZ className="size-3.5" />
              )}
              {sortAscending ? "ASC" : "DESC"}
            </Button>
          </>
        )}

        <div className="ml-auto">
          <Button size="sm" onClick={execute} disabled={loading}>
            {loading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Search className="size-3.5" />
            )}
            {operation === "scan" ? "Scan" : "Query"}
          </Button>
        </div>
      </div>

      {/* Key conditions (query mode) */}
      {operation === "query" && (
        <div className="border-b px-4 py-3 space-y-3">
          <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Key Conditions
          </div>
          {/* Partition key */}
          {partitionKey && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium w-32 truncate">
                {partitionKey.attributeName}
                <span className="text-muted-foreground ml-1">(PK)</span>
              </span>
              <span className="text-xs text-muted-foreground">=</span>
              <Input
                value={partitionKeyValue}
                onChange={(e) => setPartitionKeyValue(e.target.value)}
                placeholder="value"
                className="h-8 flex-1 text-xs"
              />
            </div>
          )}
          {/* Sort key */}
          {sortKey && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium w-32 truncate">
                {sortKey.attributeName}
                <span className="text-muted-foreground ml-1">(SK)</span>
              </span>
              <select
                value={sortKeyOperator}
                onChange={(e) => setSortKeyOperator(e.target.value)}
                className="h-8 rounded-md border border-input bg-background px-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring/50"
              >
                {KEY_OPERATORS.map((op) => (
                  <option key={op.value} value={op.value}>
                    {op.label}
                  </option>
                ))}
              </select>
              <Input
                value={sortKeyValue}
                onChange={(e) => setSortKeyValue(e.target.value)}
                placeholder="value"
                className="h-8 flex-1 text-xs"
              />
              {sortKeyOperator === "between" && (
                <>
                  <span className="text-xs text-muted-foreground">AND</span>
                  <Input
                    value={sortKeyValue2}
                    onChange={(e) => setSortKeyValue2(e.target.value)}
                    placeholder="value 2"
                    className="h-8 flex-1 text-xs"
                  />
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="px-4 py-3 space-y-3 flex-1">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Filters
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 text-xs"
            onClick={addFilter}
          >
            <Plus className="size-3" />
            Add filter
          </Button>
        </div>
        {filters.length === 0 && (
          <p className="text-xs text-muted-foreground italic">
            No filters. All items will be returned.
          </p>
        )}
        <div className="space-y-2">
          {filters.map((f) => (
            <div key={f.id} className="flex items-center gap-2">
              <Input
                value={f.field}
                onChange={(e) => updateFilter(f.id, { field: e.target.value })}
                placeholder="attribute"
                className="h-8 w-36 text-xs"
              />
              <select
                value={f.operator}
                onChange={(e) =>
                  updateFilter(f.id, { operator: e.target.value })
                }
                className="h-8 rounded-md border border-input bg-background px-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring/50"
              >
                {OPERATORS.map((op) => (
                  <option key={op.value} value={op.value}>
                    {op.label}
                  </option>
                ))}
              </select>
              {f.operator !== "attribute_exists" &&
                f.operator !== "attribute_not_exists" && (
                  <>
                    <Input
                      value={f.value}
                      onChange={(e) =>
                        updateFilter(f.id, { value: e.target.value })
                      }
                      placeholder="value"
                      className="h-8 flex-1 text-xs"
                    />
                    <select
                      value={f.valueType}
                      onChange={(e) =>
                        updateFilter(f.id, {
                          valueType: e.target.value as "S" | "N" | "BOOL",
                        })
                      }
                      className="h-8 w-16 rounded-md border border-input bg-background px-1 text-xs focus:outline-none focus:ring-2 focus:ring-ring/50"
                    >
                      <option value="S">Str</option>
                      <option value="N">Num</option>
                      <option value="BOOL">Bool</option>
                    </select>
                  </>
                )}
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0"
                onClick={() => removeFilter(f.id)}
              >
                <Trash2 className="size-3.5 text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
