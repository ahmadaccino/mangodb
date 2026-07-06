import type { QueryTab } from "@/atoms/queriesAtom";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useCollectionSchema } from "@/hooks/useCollectionSchema";
import { cn } from "@/lib/utils";
import type { SchemaFieldInfo, SchemaSnapshot } from "@/types/electron.d";
import Editor, { type OnMount } from "@monaco-editor/react";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Loader2,
  RefreshCw,
} from "lucide-react";
import type { editor, IDisposable, languages, Position } from "monaco-editor";
import { useCallback, useEffect, useRef } from "react";

// MongoDB query operators categorized by compatible types
const COMPARISON_OPERATORS = [
  { label: "$eq", detail: "Matches values equal to a specified value" },
  {
    label: "$ne",
    detail: "Matches all values that are not equal to a specified value",
  },
  {
    label: "$gt",
    detail: "Matches values greater than a specified value",
    types: ["number", "Date", "Long", "Int32"],
  },
  {
    label: "$gte",
    detail: "Matches values greater than or equal to a specified value",
    types: ["number", "Date", "Long", "Int32"],
  },
  {
    label: "$lt",
    detail: "Matches values less than a specified value",
    types: ["number", "Date", "Long", "Int32"],
  },
  {
    label: "$lte",
    detail: "Matches values less than or equal to a specified value",
    types: ["number", "Date", "Long", "Int32"],
  },
  { label: "$in", detail: "Matches any of the values specified in an array" },
  {
    label: "$nin",
    detail: "Matches none of the values specified in an array",
  },
];

const LOGICAL_OPERATORS = [
  {
    label: "$and",
    detail: "Joins query clauses with a logical AND",
    snippet: "$and: [{ }, { }]",
  },
  {
    label: "$or",
    detail: "Joins query clauses with a logical OR",
    snippet: "$or: [{ }, { }]",
  },
  {
    label: "$not",
    detail: "Inverts the effect of a query expression",
    snippet: "$not: { }",
  },
  {
    label: "$nor",
    detail: "Joins query clauses with a logical NOR",
    snippet: "$nor: [{ }, { }]",
  },
];

const ELEMENT_OPERATORS = [
  {
    label: "$exists",
    detail: "Matches documents that have the specified field",
    snippet: "$exists: true",
  },
  {
    label: "$type",
    detail: "Selects documents if a field is of the specified type",
  },
];

const ARRAY_OPERATORS = [
  {
    label: "$all",
    detail: "Matches arrays that contain all elements specified",
    types: ["Array"],
  },
  {
    label: "$elemMatch",
    detail: "Matches documents that contain an array field with elements",
    types: ["Array"],
    snippet: "$elemMatch: { }",
  },
  {
    label: "$size",
    detail: "Selects documents if the array field is a specified size",
    types: ["Array"],
  },
];

const STRING_OPERATORS = [
  {
    label: "$regex",
    detail: "Selects documents where values match a specified regex",
    types: ["string"],
    snippet: "$regex: /pattern/",
  },
  {
    label: "$options",
    detail: "Modifies $regex behavior (i, m, x, s)",
    types: ["string"],
  },
];

const EVALUATION_OPERATORS = [
  {
    label: "$expr",
    detail: "Allows use of aggregation expressions within the query",
    snippet: "$expr: { }",
  },
  {
    label: "$mod",
    detail: "Performs a modulo operation on a field value",
    types: ["number", "Long", "Int32"],
  },
  {
    label: "$text",
    detail: "Performs text search",
    snippet: "$text: { $search: '' }",
  },
  { label: "$where", detail: "Matches documents with a JavaScript expression" },
];

const ALL_QUERY_OPERATORS = [
  ...COMPARISON_OPERATORS,
  ...LOGICAL_OPERATORS,
  ...ELEMENT_OPERATORS,
  ...ARRAY_OPERATORS,
  ...STRING_OPERATORS,
  ...EVALUATION_OPERATORS,
];

const AGGREGATION_STAGES = [
  { label: "$match", detail: "Filters documents", snippet: "$match: { }" },
  {
    label: "$group",
    detail: "Groups documents by expression",
    snippet: "$group: { _id: null }",
  },
  { label: "$project", detail: "Reshapes documents", snippet: "$project: { }" },
  {
    label: "$sort",
    detail: "Sorts documents",
    snippet: "$sort: { field: 1 }",
  },
  {
    label: "$limit",
    detail: "Limits the number of documents",
    snippet: "$limit: 10",
  },
  { label: "$skip", detail: "Skips documents", snippet: "$skip: 0" },
  {
    label: "$lookup",
    detail: "Performs a left outer join",
    snippet: "$lookup: { from: '', localField: '', foreignField: '', as: '' }",
  },
  {
    label: "$unwind",
    detail: "Deconstructs an array field",
    snippet: "$unwind: '$field'",
  },
  {
    label: "$addFields",
    detail: "Adds new fields",
    snippet: "$addFields: { }",
  },
  {
    label: "$set",
    detail: "Adds or modifies fields (alias for $addFields)",
    snippet: "$set: { }",
  },
  { label: "$unset", detail: "Removes fields", snippet: "$unset: ['field']" },
  {
    label: "$replaceRoot",
    detail: "Replaces document with specified document",
    snippet: "$replaceRoot: { newRoot: '$field' }",
  },
  { label: "$count", detail: "Counts documents", snippet: "$count: 'count'" },
  {
    label: "$facet",
    detail: "Processes multiple aggregation pipelines",
    snippet: "$facet: { }",
  },
  {
    label: "$bucket",
    detail: "Categorizes documents into groups",
    snippet: "$bucket: { groupBy: '$field', boundaries: [], default: 'Other' }",
  },
  {
    label: "$bucketAuto",
    detail: "Automatically categorizes documents",
    snippet: "$bucketAuto: { groupBy: '$field', buckets: 5 }",
  },
  {
    label: "$sortByCount",
    detail: "Groups and counts documents",
    snippet: "$sortByCount: '$field'",
  },
  {
    label: "$out",
    detail: "Writes results to a collection",
    snippet: "$out: 'collectionName'",
  },
  {
    label: "$merge",
    detail: "Merges results into a collection",
    snippet: "$merge: { into: '' }",
  },
];

const UPDATE_OPERATORS = [
  { label: "$set", detail: "Sets the value of a field", snippet: "$set: { }" },
  {
    label: "$unset",
    detail: "Removes a field",
    snippet: "$unset: { field: '' }",
  },
  {
    label: "$inc",
    detail: "Increments the value of a field",
    snippet: "$inc: { field: 1 }",
  },
  {
    label: "$mul",
    detail: "Multiplies the value of a field",
    snippet: "$mul: { field: 2 }",
  },
  {
    label: "$rename",
    detail: "Renames a field",
    snippet: "$rename: { old: 'new' }",
  },
  {
    label: "$min",
    detail: "Updates if specified value is less than existing",
    snippet: "$min: { field: value }",
  },
  {
    label: "$max",
    detail: "Updates if specified value is greater than existing",
    snippet: "$max: { field: value }",
  },
  {
    label: "$currentDate",
    detail: "Sets value to current date",
    snippet: "$currentDate: { field: true }",
  },
  {
    label: "$push",
    detail: "Adds element to array",
    snippet: "$push: { arrayField: value }",
  },
  {
    label: "$addToSet",
    detail: "Adds element to array if not exists",
    snippet: "$addToSet: { arrayField: value }",
  },
  { label: "$pop", detail: "Removes first/last element of array" },
  {
    label: "$pull",
    detail: "Removes matching elements from array",
    snippet: "$pull: { arrayField: value }",
  },
  {
    label: "$pullAll",
    detail: "Removes all matching values from array",
    snippet: "$pullAll: { arrayField: [value1, value2] }",
  },
];

const MONGO_HELPER_FUNCTIONS = [
  {
    label: "ObjectId",
    detail: "Creates a new ObjectId",
    snippet: 'ObjectId("$1")',
  },
  {
    label: "ISODate",
    detail: "Creates a new Date from ISO string",
    snippet: 'ISODate("$1")',
  },
  {
    label: "NumberLong",
    detail: "Creates a 64-bit integer",
    snippet: "NumberLong($1)",
  },
  {
    label: "NumberInt",
    detail: "Creates a 32-bit integer",
    snippet: "NumberInt($1)",
  },
  { label: "UUID", detail: "Creates a new UUID", snippet: 'UUID("$1")' },
];

type MonacoType = typeof import("monaco-editor");

interface MongoQueryEditorProps {
  tab: QueryTab | undefined;
  value: string;
  onChange: (value: string | undefined) => void;
  readOnly?: boolean;
  onValidationChange?: (errors: editor.IMarkerData[]) => void;
}

export function MongoQueryEditor({
  tab,
  value,
  onChange,
  readOnly = false,
  onValidationChange,
}: MongoQueryEditorProps) {
  const isDynamo = tab?.connectionType === "dynamodb";
  const { schema, loading, error, refresh, collectionName } =
    useCollectionSchema(isDynamo ? undefined : tab);
  const monacoRef = useRef<MonacoType | null>(null);
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const disposablesRef = useRef<IDisposable[]>([]);

  // Helper to flatten schema fields into completion items
  const flattenSchemaFields = useCallback(
    (
      fields: Record<string, SchemaFieldInfo>,
      prefix = ""
    ): { path: string; field: SchemaFieldInfo }[] => {
      const result: { path: string; field: SchemaFieldInfo }[] = [];
      for (const [key, field] of Object.entries(fields)) {
        const fullPath = prefix ? `${prefix}.${key}` : key;
        result.push({ path: fullPath, field });
        if (field.children) {
          result.push(...flattenSchemaFields(field.children, fullPath));
        }
      }
      return result;
    },
    []
  );

  // Determine context from cursor position
  const getQueryContext = useCallback(
    (
      model: editor.ITextModel,
      position: Position
    ): {
      context:
        | "filter"
        | "projection"
        | "sort"
        | "update"
        | "pipeline"
        | "unknown";
      inOperatorValue: boolean;
      parentFieldTypes: string[];
    } => {
      const textUntilPosition = model.getValueInRange({
        startLineNumber: 1,
        startColumn: 1,
        endLineNumber: position.lineNumber,
        endColumn: position.column,
      });

      // Simple heuristic-based context detection
      const hasFind = /\.find\s*\(/.test(textUntilPosition);
      const hasFindOne = /\.findOne\s*\(/.test(textUntilPosition);
      const hasAggregate = /\.aggregate\s*\(/.test(textUntilPosition);
      const hasUpdate = /\.update(One|Many)?\s*\(/.test(textUntilPosition);
      const hasDelete = /\.delete(One|Many)?\s*\(/.test(textUntilPosition);

      // Count open brackets to understand nesting
      let bracketDepth = 0;

      for (const char of textUntilPosition) {
        if (char === "[") bracketDepth++;
        if (char === "]") bracketDepth--;
      }

      // Check if we're inside an operator value (e.g., after $gte:)
      const operatorValueMatch = textUntilPosition.match(
        /\$(?:gt|gte|lt|lte|eq|ne|in|nin|regex)\s*:\s*$/
      );
      const inOperatorValue = !!operatorValueMatch;

      // Try to determine the field type we're working with
      const fieldMatch = textUntilPosition.match(
        /["']?(\w+(?:\.\w+)*)["']?\s*:\s*\{\s*$/
      );
      let parentFieldTypes: string[] = [];
      if (fieldMatch && schema) {
        const fieldPath = fieldMatch[1];
        const flatFields = flattenSchemaFields(schema.fields);
        const found = flatFields.find((f) => f.path === fieldPath);
        if (found) {
          parentFieldTypes = found.field.types;
        }
      }

      // Determine context
      let context:
        | "filter"
        | "projection"
        | "sort"
        | "update"
        | "pipeline"
        | "unknown" = "unknown";

      if (hasAggregate && bracketDepth > 0) {
        context = "pipeline";
      } else if (hasUpdate) {
        // In update, first arg is filter, second is update doc
        // Simple heuristic: if we're past the first comma at depth 1, we're in update
        const afterFirstArg = textUntilPosition.match(
          /\.update(?:One|Many)?\s*\([^,]+,/
        );
        context = afterFirstArg ? "update" : "filter";
      } else if (hasFind || hasFindOne) {
        // In find, first arg is filter, second is projection
        const afterFirstArg = textUntilPosition.match(
          /\.find(?:One)?\s*\([^,]+,/
        );
        context = afterFirstArg ? "projection" : "filter";
      } else if (hasDelete) {
        context = "filter";
      }

      return { context, inOperatorValue, parentFieldTypes };
    },
    [schema, flattenSchemaFields]
  );

  // Create completion items from schema
  const createFieldCompletions = useCallback(
    (
      monaco: MonacoType,
      schema: SchemaSnapshot,
      range: languages.CompletionItem["range"]
    ): languages.CompletionItem[] => {
      const flatFields = flattenSchemaFields(schema.fields);
      return flatFields.map(({ path, field }) => {
        const typeStr = field.types.join(" | ");
        const examplesStr =
          field.examples.length > 0
            ? `\n\nExamples: ${field.examples.slice(0, 3).join(", ")}`
            : "";
        return {
          label: path,
          kind: monaco.languages.CompletionItemKind.Field,
          detail: `${typeStr} (${field.count} occurrences)`,
          documentation: `Field: ${path}${examplesStr}`,
          insertText: path,
          range,
        };
      });
    },
    [flattenSchemaFields]
  );

  // Create operator completions
  const createOperatorCompletions = useCallback(
    (
      monaco: MonacoType,
      operators: typeof ALL_QUERY_OPERATORS,
      range: languages.CompletionItem["range"],
      filterTypes?: string[]
    ): languages.CompletionItem[] => {
      return operators
        .filter((op) => {
          if (!filterTypes || filterTypes.length === 0) return true;
          if (!("types" in op) || !op.types) return true;
          return op.types.some((t) => filterTypes.includes(t));
        })
        .map((op) => ({
          label: op.label,
          kind: monaco.languages.CompletionItemKind.Keyword,
          detail: op.detail,
          insertText: "snippet" in op && op.snippet ? op.snippet : op.label,
          insertTextRules:
            "snippet" in op && op.snippet
              ? monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet
              : undefined,
          range,
        }));
    },
    []
  );

  // Register Monaco providers
  const registerProviders = useCallback(
    (monaco: MonacoType, currentSchema: SchemaSnapshot | null) => {
      // Dispose existing providers
      disposablesRef.current.forEach((d) => d.dispose());
      disposablesRef.current = [];

      // Register completion provider
      const completionProvider =
        monaco.languages.registerCompletionItemProvider("javascript", {
          triggerCharacters: [".", '"', "'", "$", "{", ":"],
          provideCompletionItems: (model, position) => {
            const word = model.getWordUntilPosition(position);
            const range = {
              startLineNumber: position.lineNumber,
              endLineNumber: position.lineNumber,
              startColumn: word.startColumn,
              endColumn: word.endColumn,
            };

            const { context, inOperatorValue, parentFieldTypes } =
              getQueryContext(model, position);

            const suggestions: languages.CompletionItem[] = [];

            // Check what character triggered completion
            const textBeforeCursor = model.getValueInRange({
              startLineNumber: position.lineNumber,
              startColumn: 1,
              endLineNumber: position.lineNumber,
              endColumn: position.column,
            });

            const isAfterColon = /:\s*$/.test(textBeforeCursor);
            const isStartingOperator = /\$\w*$/.test(textBeforeCursor);
            const isInObjectKey =
              /[{,]\s*["']?\w*$/.test(textBeforeCursor) ||
              /^\s*["']?\w*$/.test(textBeforeCursor);

            // Add field completions if schema available
            if (currentSchema && isInObjectKey && !isStartingOperator) {
              suggestions.push(
                ...createFieldCompletions(monaco, currentSchema, range)
              );
            }

            // Add operator completions
            if (isStartingOperator || isInObjectKey) {
              if (context === "pipeline") {
                // Aggregation pipeline stages
                suggestions.push(
                  ...createOperatorCompletions(
                    monaco,
                    AGGREGATION_STAGES,
                    range
                  )
                );
              } else if (context === "update") {
                // Update operators
                suggestions.push(
                  ...createOperatorCompletions(monaco, UPDATE_OPERATORS, range)
                );
              } else if (context === "filter" || context === "unknown") {
                // Query operators (filter by field types if known)
                suggestions.push(
                  ...createOperatorCompletions(
                    monaco,
                    ALL_QUERY_OPERATORS,
                    range,
                    parentFieldTypes
                  )
                );
              }
            }

            // Add helper functions when typing values
            if (isAfterColon && !inOperatorValue) {
              suggestions.push(
                ...MONGO_HELPER_FUNCTIONS.map((fn) => ({
                  label: fn.label,
                  kind: monaco.languages.CompletionItemKind.Function,
                  detail: fn.detail,
                  insertText: fn.snippet,
                  insertTextRules:
                    monaco.languages.CompletionItemInsertTextRule
                      .InsertAsSnippet,
                  range,
                }))
              );
            }

            // Add common query patterns
            if (context === "unknown" || context === "filter") {
              const queryPatterns = [
                {
                  label: "db.getCollection",
                  snippet: 'db.getCollection("$1").find({$2})',
                  detail: "Query a collection",
                },
                {
                  label: "db.collection.find",
                  snippet: "db.$1.find({$2})",
                  detail: "Find documents",
                },
                {
                  label: "db.collection.aggregate",
                  snippet: "db.$1.aggregate([{$2}])",
                  detail: "Run aggregation pipeline",
                },
                {
                  label: "db.collection.findOne",
                  snippet: "db.$1.findOne({$2})",
                  detail: "Find one document",
                },
                {
                  label: "db.collection.updateOne",
                  snippet: "db.$1.updateOne({$2}, {\\$set: {$3}})",
                  detail: "Update one document",
                },
                {
                  label: "db.collection.deleteOne",
                  snippet: "db.$1.deleteOne({$2})",
                  detail: "Delete one document",
                },
              ];

              const lineContent = model.getLineContent(position.lineNumber);
              if (
                lineContent.trim().startsWith("db") ||
                lineContent.trim() === ""
              ) {
                suggestions.push(
                  ...queryPatterns.map((p) => ({
                    label: p.label,
                    kind: monaco.languages.CompletionItemKind.Snippet,
                    detail: p.detail,
                    insertText: p.snippet,
                    insertTextRules:
                      monaco.languages.CompletionItemInsertTextRule
                        .InsertAsSnippet,
                    range,
                  }))
                );
              }
            }

            return { suggestions };
          },
        });

      disposablesRef.current.push(completionProvider);

      // Register hover provider for field information
      if (currentSchema) {
        const hoverProvider = monaco.languages.registerHoverProvider(
          "javascript",
          {
            provideHover: (model, position) => {
              const word = model.getWordAtPosition(position);
              if (!word) return null;

              // Check if hovering over a field name
              const flatFields = flattenSchemaFields(currentSchema.fields);
              const field = flatFields.find(
                (f) =>
                  f.path === word.word ||
                  f.path.endsWith(`.${word.word}`) ||
                  f.field.path.split(".").pop() === word.word
              );

              if (field) {
                const contents = [
                  {
                    value: `**Field: ${field.path}**`,
                  },
                  {
                    value: `Type: \`${field.field.types.join(" | ")}\``,
                  },
                  {
                    value: `Occurrences: ${field.field.count}/${currentSchema.totalSampled} sampled docs`,
                  },
                ];

                if (field.field.examples.length > 0) {
                  contents.push({
                    value: `Examples: ${field.field.examples
                      .slice(0, 3)
                      .map((e) => `\`${e}\``)
                      .join(", ")}`,
                  });
                }

                return {
                  range: {
                    startLineNumber: position.lineNumber,
                    endLineNumber: position.lineNumber,
                    startColumn: word.startColumn,
                    endColumn: word.endColumn,
                  },
                  contents,
                };
              }

              // Check if hovering over an operator
              const operator = ALL_QUERY_OPERATORS.find(
                (op) => op.label === word.word || op.label === `$${word.word}`
              );
              if (operator) {
                return {
                  range: {
                    startLineNumber: position.lineNumber,
                    endLineNumber: position.lineNumber,
                    startColumn: word.startColumn,
                    endColumn: word.endColumn,
                  },
                  contents: [
                    { value: `**${operator.label}**` },
                    { value: operator.detail },
                  ],
                };
              }

              return null;
            },
          }
        );
        disposablesRef.current.push(hoverProvider);
      }
    },
    [
      getQueryContext,
      createFieldCompletions,
      createOperatorCompletions,
      flattenSchemaFields,
    ]
  );

  // Re-register providers when schema changes
  useEffect(() => {
    if (monacoRef.current) {
      registerProviders(monacoRef.current, schema);
    }
  }, [schema, registerProviders]);

  // Validate query and emit markers
  const validateQuery = useCallback(
    (model: editor.ITextModel, currentSchema: SchemaSnapshot | null) => {
      if (!monacoRef.current) return;
      const monaco = monacoRef.current;

      const markers: editor.IMarkerData[] = [];
      const text = model.getValue();

      // Check for unknown fields if schema available
      if (currentSchema) {
        const flatFields = flattenSchemaFields(currentSchema.fields);
        const knownPaths = new Set(flatFields.map((f) => f.path));

        // Simple regex to find potential field references in object keys
        const fieldPattern = /["']?(\w+(?:\.\w+)*)["']?\s*:/g;
        let match;
        while ((match = fieldPattern.exec(text)) !== null) {
          const fieldName = match[1];
          // Skip operators and special fields
          if (fieldName.startsWith("$") || fieldName === "_id") continue;

          // Check if field exists in schema
          const fieldExists =
            knownPaths.has(fieldName) ||
            // Also check if it's a prefix of known paths
            [...knownPaths].some(
              (p) => p.startsWith(fieldName + ".") || p === fieldName
            );

          if (!fieldExists && currentSchema.totalSampled > 0) {
            const pos = model.getPositionAt(match.index);
            markers.push({
              severity: monaco.MarkerSeverity.Warning,
              message: `Field "${fieldName}" was not found in sampled documents. It may not exist or may be sparse.`,
              startLineNumber: pos.lineNumber,
              startColumn: pos.column,
              endLineNumber: pos.lineNumber,
              endColumn: pos.column + match[0].length,
            });
          }
        }
      }

      // Basic syntax validation
      try {
        // Try to parse as JS expression
        new Function(`return (${text})`);
      } catch (e) {
        if (e instanceof SyntaxError) {
          // Find approximate position of syntax error
          const errorMatch = e.message.match(/position (\d+)/);
          if (errorMatch) {
            const pos = model.getPositionAt(parseInt(errorMatch[1]));
            markers.push({
              severity: monaco.MarkerSeverity.Error,
              message: `Syntax error: ${e.message}`,
              startLineNumber: pos.lineNumber,
              startColumn: pos.column,
              endLineNumber: pos.lineNumber,
              endColumn: pos.column + 1,
            });
          } else {
            // Put error at end
            const lineCount = model.getLineCount();
            markers.push({
              severity: monaco.MarkerSeverity.Error,
              message: `Syntax error: ${e.message}`,
              startLineNumber: lineCount,
              startColumn: 1,
              endLineNumber: lineCount,
              endColumn: model.getLineMaxColumn(lineCount),
            });
          }
        }
      }

      monaco.editor.setModelMarkers(model, "mongo-validation", markers);
      onValidationChange?.(markers);
    },
    [flattenSchemaFields, onValidationChange]
  );

  // Debounced validation
  const validationTimeoutRef = useRef<NodeJS.Timeout>();
  useEffect(() => {
    if (editorRef.current && monacoRef.current) {
      const model = editorRef.current.getModel();
      if (model) {
        clearTimeout(validationTimeoutRef.current);
        validationTimeoutRef.current = setTimeout(() => {
          validateQuery(model, schema);
        }, 500);
      }
    }
    return () => clearTimeout(validationTimeoutRef.current);
  }, [value, schema, validateQuery]);

  const handleEditorMount: OnMount = useCallback(
    (editor, monaco) => {
      editorRef.current = editor;
      monacoRef.current = monaco;

      // Configure JavaScript language defaults for better autocomplete
      monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions({
        noSemanticValidation: true,
        noSyntaxValidation: true,
      });

      // Register providers
      registerProviders(monaco, schema);

      // Initial validation
      const model = editor.getModel();
      if (model) {
        validateQuery(model, schema);
      }
    },
    [schema, registerProviders, validateQuery]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disposablesRef.current.forEach((d) => d.dispose());
      clearTimeout(validationTimeoutRef.current);
    };
  }, []);

  // Determine schema status
  const schemaStatus = collectionName
    ? loading
      ? "loading"
      : error
        ? "error"
        : schema
          ? "ready"
          : "none"
    : "no-collection";

  return (
    <div className="relative h-full flex flex-col">
      {/* Schema status bar */}
      {isDynamo ? (
        <div className="flex items-center px-3 py-1.5 bg-muted/50 border-b text-xs">
          <Database className="h-3.5 w-3.5 text-muted-foreground mr-2" />
          <span className="text-muted-foreground">
            DynamoDB &middot; PartiQL
          </span>
        </div>
      ) : (
        <div className="flex items-center justify-between px-3 py-1.5 bg-muted/50 border-b text-xs">
          <div className="flex items-center gap-2">
            <Database className="h-3.5 w-3.5 text-muted-foreground" />
            {collectionName ? (
              <span className="text-muted-foreground">
                Collection:{" "}
                <span className="font-medium text-foreground">
                  {collectionName}
                </span>
              </span>
            ) : (
              <span className="text-muted-foreground italic">
                No collection detected in query
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {/* Schema status indicator */}
            {schemaStatus === "loading" && (
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Loading schema...</span>
              </div>
            )}
            {schemaStatus === "error" && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex items-center gap-1.5 text-destructive cursor-help">
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>Schema error</span>
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="max-w-xs">{error}</p>
                </TooltipContent>
              </Tooltip>
            )}
            {schemaStatus === "ready" && schema && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex items-center gap-1.5 text-green-600 dark:text-green-500 cursor-help">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>
                      Schema loaded ({Object.keys(schema.fields).length} fields)
                    </span>
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>
                    Sampled {schema.totalSampled} documents
                    <br />
                    Last updated:{" "}
                    {new Date(schema.timestamp).toLocaleTimeString()}
                  </p>
                </TooltipContent>
              </Tooltip>
            )}
            {schemaStatus === "none" && collectionName && (
              <span className="text-muted-foreground">No schema available</span>
            )}
            {/* Refresh button */}
            {collectionName && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={refresh}
                    disabled={loading}
                  >
                    <RefreshCw
                      className={cn("h-3.5 w-3.5", loading && "animate-spin")}
                    />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Refresh schema</p>
                </TooltipContent>
              </Tooltip>
            )}
          </div>
        </div>
      )}
      {/* Editor */}
      <div className="flex-1">
        <Editor
          height="100%"
          defaultLanguage={isDynamo ? "sql" : "javascript"}
          language={isDynamo ? "sql" : "javascript"}
          options={{
            readOnly,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            fontSize: 14,
            tabSize: 2,
            automaticLayout: true,
            quickSuggestions: {
              other: true,
              comments: false,
              strings: true,
            },
            suggestOnTriggerCharacters: true,
            acceptSuggestionOnEnter: "on",
            wordBasedSuggestions: isDynamo ? "currentDocument" : "off",
          }}
          value={value}
          onChange={onChange}
          onMount={isDynamo ? undefined : handleEditorMount}
          theme="vs-dark"
        />
      </div>
    </div>
  );
}
