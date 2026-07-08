import {
  DescribeTableCommand,
  DynamoDBClient,
  ListTablesCommand,
} from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  ExecuteStatementCommand,
  QueryCommand,
  ScanCommand,
} from "@aws-sdk/lib-dynamodb";
import { app, BrowserWindow, dialog, ipcMain } from "electron";
import fs from "node:fs";
import * as flatted from "flatted";
import { Int32, Long, MongoClient, ObjectId, UUID } from "mongodb";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.mjs
// │
process.env.APP_ROOT = path.join(__dirname, "..");

// 🚧 Use ['ENV_NAME'] avoid vite:define plugin - Vite@2.x
export const VITE_DEV_SERVER_URL = process.env["VITE_DEV_SERVER_URL"];
export const MAIN_DIST = path.join(process.env.APP_ROOT, "dist-electron");
export const RENDERER_DIST = path.join(process.env.APP_ROOT, "dist");

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL
  ? path.join(process.env.APP_ROOT, "public")
  : RENDERER_DIST;

let win: BrowserWindow | null;
let mongoClient: MongoClient | null = null;

const mongoHelperFunctions = {
  ISODate: (input?: string | number | Date) =>
    input instanceof Date ? input : new Date(input ?? Date.now()),
  ObjectId: (input?: string) => new ObjectId(input),
  ObjectID: (input?: string) => new ObjectId(input),
  NumberLong: (value?: string | number | Long) =>
    typeof value === "undefined"
      ? Long.fromNumber(0)
      : typeof value === "string"
        ? Long.fromString(value)
        : Long.fromNumber(Number(value)),
  NumberInt: (value?: string | number | Int32) =>
    value instanceof Int32 ? value : new Int32(Number(value ?? 0)),
  UUID: (value?: string) => new UUID(value),
};
const helperDestructure = Object.keys(mongoHelperFunctions).join(", ");

async function resolveCountFromResult(result: unknown): Promise<number> {
  if (result === null || typeof result === "undefined") {
    return 0;
  }

  if (typeof result === "number") {
    return result;
  }

  if (Array.isArray(result)) {
    return result.length;
  }

  if (typeof result === "object") {
    const maybeObject = result as Record<string, unknown>;

    if ("count" in maybeObject && typeof maybeObject.count === "function") {
      try {
        const count = await (maybeObject.count as () => Promise<number>)();
        if (typeof count === "number") {
          return count;
        }
      } catch (error) {
        console.warn("Failed to use cursor.count()", error);
      }
    }

    if (
      "countDocuments" in maybeObject &&
      typeof maybeObject.countDocuments === "function"
    ) {
      try {
        const count = await (
          maybeObject.countDocuments as () => Promise<number>
        )();
        if (typeof count === "number") {
          return count;
        }
      } catch (error) {
        console.warn("Failed to use countDocuments()", error);
      }
    }

    if ("toArray" in maybeObject && typeof maybeObject.toArray === "function") {
      const documents = await (
        maybeObject.toArray as () => Promise<unknown[]>
      )();
      return Array.isArray(documents) ? documents.length : 0;
    }

    // Treat any other object (e.g., findOne result) as a single document
    return 1;
  }

  return 0;
}

function createWindow() {
  win = new BrowserWindow({
    icon: path.join(process.env.VITE_PUBLIC, "electron-vite.svg"),
    titleBarStyle: "hiddenInset",
    webPreferences: {
      preload: path.join(__dirname, "preload.mjs"),
    },
  });

  // Test active push message to Renderer-process.
  win.webContents.on("did-finish-load", () => {
    win?.webContents.send("main-process-message", new Date().toLocaleString());
  });

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    // win.loadFile('dist/index.html')
    win.loadFile(path.join(RENDERER_DIST, "index.html"));
  }
}

// MongoDB IPC handlers
ipcMain.handle("connect-to-mongodb", async (_event, connectionUri: string) => {
  try {
    if (mongoClient) {
      await mongoClient.close();
    }

    mongoClient = new MongoClient(connectionUri);
    await mongoClient.connect();

    return { success: true, message: "Connected to MongoDB" };
  } catch (error) {
    console.error("MongoDB connection error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
});

ipcMain.handle("list-collections", async (_event, connectionUri: string) => {
  try {
    if (!mongoClient) {
      mongoClient = new MongoClient(connectionUri);
      await mongoClient.connect();
    }

    const db = mongoClient.db();
    const collections = await db.listCollections().toArray();

    return {
      success: true,
      collections: collections.map((col: { name: string }) => col.name),
    };
  } catch (error) {
    console.error("Error listing collections:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
});

// Schema introspection types
type SchemaFieldInfo = {
  path: string;
  types: string[];
  count: number;
  examples: unknown[];
  children?: Record<string, SchemaFieldInfo>;
};

type SchemaSnapshot = {
  collectionName: string;
  fields: Record<string, SchemaFieldInfo>;
  totalSampled: number;
  timestamp: number;
};

function inferType(value: unknown): string {
  if (value === null) return "null";
  if (value === undefined) return "undefined";
  if (value instanceof ObjectId) return "ObjectId";
  if (value instanceof Date) return "Date";
  if (value instanceof Long) return "Long";
  if (value instanceof Int32) return "Int32";
  if (value instanceof UUID) return "UUID";
  if (Array.isArray(value)) return "Array";
  if (typeof value === "object") return "Object";
  return typeof value; // string, number, boolean
}

function mergeIntoSchema(
  fields: Record<string, SchemaFieldInfo>,
  doc: Record<string, unknown>,
  prefix = ""
): void {
  for (const [key, value] of Object.entries(doc)) {
    const path = prefix ? `${prefix}.${key}` : key;
    const type = inferType(value);

    if (!fields[key]) {
      fields[key] = {
        path,
        types: [],
        count: 0,
        examples: [],
        children: undefined,
      };
    }

    const field = fields[key];
    field.count++;

    if (!field.types.includes(type)) {
      field.types.push(type);
    }

    // Store up to 3 example values
    if (field.examples.length < 3 && value !== null && value !== undefined) {
      const exampleValue =
        value instanceof ObjectId
          ? value.toString()
          : value instanceof Date
            ? value.toISOString()
            : value instanceof Long || value instanceof Int32
              ? Number(value)
              : value instanceof UUID
                ? value.toString()
                : Array.isArray(value)
                  ? `Array(${value.length})`
                  : typeof value === "object"
                    ? "{...}"
                    : value;
      if (!field.examples.includes(exampleValue)) {
        field.examples.push(exampleValue);
      }
    }

    // Recurse into nested objects
    if (type === "Object" && value && typeof value === "object") {
      if (!field.children) {
        field.children = {};
      }
      mergeIntoSchema(field.children, value as Record<string, unknown>, path);
    }

    // Recurse into arrays to capture element schemas
    if (type === "Array" && Array.isArray(value) && value.length > 0) {
      const firstElement = value[0];
      if (
        firstElement &&
        typeof firstElement === "object" &&
        !Array.isArray(firstElement) &&
        !(firstElement instanceof ObjectId) &&
        !(firstElement instanceof Date) &&
        !(firstElement instanceof Long) &&
        !(firstElement instanceof Int32) &&
        !(firstElement instanceof UUID)
      ) {
        if (!field.children) {
          field.children = {};
        }
        mergeIntoSchema(
          field.children,
          firstElement as Record<string, unknown>,
          path
        );
      }
    }
  }
}

ipcMain.handle(
  "introspect-collection",
  async (
    _event,
    connectionUri: string,
    collectionName: string,
    sampleSize = 100
  ) => {
    try {
      if (!mongoClient) {
        mongoClient = new MongoClient(connectionUri);
        await mongoClient.connect();
      }

      const db = mongoClient.db();
      const collection = db.collection(collectionName);

      // Try $sample first, fall back to find().limit()
      let docs: Record<string, unknown>[];
      try {
        docs = (await collection
          .aggregate([{ $sample: { size: sampleSize } }])
          .toArray()) as Record<string, unknown>[];
      } catch {
        docs = (await collection
          .find({})
          .limit(sampleSize)
          .toArray()) as Record<string, unknown>[];
      }

      const fields: Record<string, SchemaFieldInfo> = {};
      for (const doc of docs) {
        mergeIntoSchema(fields, doc);
      }

      const schema: SchemaSnapshot = {
        collectionName,
        fields,
        totalSampled: docs.length,
        timestamp: Date.now(),
      };

      return { success: true, schema };
    } catch (error) {
      console.error("Error introspecting collection:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }
);

ipcMain.handle(
  "execute-query",
  async (_event, connectionUri: string, queryString: string) => {
    console.log("execute-query", connectionUri, queryString);
    try {
      if (!mongoClient) {
        mongoClient = new MongoClient(connectionUri);
        await mongoClient.connect();
      }
      const db = mongoClient.db();

      const query = queryString.replace(/\.getCollection\(/g, ".collection(");
      console.log("query", query);
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const execute = new Function(
        "db",
        "helpers",
        `
        const { ${helperDestructure} } = helpers;
        return ${query};
      `
      );
      let result: any = await execute(db, mongoHelperFunctions);
      // Normalize Cursor results to an array and enforce default limit of 50 unless user specified one
      const userLimitSpecified =
        queryString.includes(".limit(") || queryString.includes(".limit (");
      if (result && typeof (result as any).toArray === "function") {
        const cursorAny: any = result;
        if (!userLimitSpecified) {
          if (typeof cursorAny.limit === "function") {
            // Apply default limit of 50 to the cursor
            result = await cursorAny.limit(50).toArray();
          } else {
            const arr = await cursorAny.toArray();
            result =
              Array.isArray(arr) && arr.length > 50 ? arr.slice(0, 50) : arr;
          }
        } else {
          // User has specified a limit; respect it by not overriding
          if (typeof cursorAny.toArray === "function") {
            result = await cursorAny.toArray();
          }
        }
      }
      console.log("connected to mongo");

      console.log("number of rows returned", result.length);
      return { success: true, result: flatted.stringify(result) };
    } catch (error) {
      console.error("Error executing query:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }
);

ipcMain.handle(
  "count-documents",
  async (_event, connectionUri: string, queryString: string) => {
    console.log("count-documents", connectionUri, queryString);
    try {
      if (!queryString || !queryString.trim()) {
        return {
          success: false,
          error: "Query cannot be empty",
        };
      }

      if (!mongoClient) {
        mongoClient = new MongoClient(connectionUri);
        await mongoClient.connect();
      }

      const db = mongoClient.db();
      const query = queryString.replace(/\.getCollection\(/g, ".collection(");
      const execute = new Function(
        "db",
        "helpers",
        `
        const { ${helperDestructure} } = helpers;
        return ${query};
      `
      );

      const result = await execute(db, mongoHelperFunctions);
      const count = await resolveCountFromResult(result);

      return {
        success: true,
        result: flatted.stringify({ count }),
      };
    } catch (error) {
      console.error("Error counting documents:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }
);

// --- DynamoDB IPC handlers ---

function createDynamoClient(endpoint: string) {
  return DynamoDBDocumentClient.from(
    new DynamoDBClient({
      endpoint,
      region: "us-east-1",
      credentials: { accessKeyId: "test", secretAccessKey: "test" },
      requestHandler: { requestTimeout: 5000 } as any,
    })
  );
}

ipcMain.handle("dynamo-list-tables", async (_event, endpoint: string) => {
  try {
    const client = new DynamoDBClient({
      endpoint,
      region: "us-east-1",
      credentials: { accessKeyId: "test", secretAccessKey: "test" },
      requestHandler: { requestTimeout: 5000 } as any,
    });
    const res = await client.send(new ListTablesCommand({}));
    return { success: true, tables: res.TableNames ?? [] };
  } catch (error) {
    console.error("DynamoDB list tables error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
});

ipcMain.handle(
  "dynamo-execute-query",
  async (_event, endpoint: string, statement: string) => {
    try {
      const docClient = createDynamoClient(endpoint);

      // PartiQL on DynamoDB doesn't support LIMIT keyword —
      // strip it and pass as the Limit API parameter instead.
      let limit: number | undefined;
      const limitMatch = statement.match(/\bLIMIT\s+(\d+)\s*$/i);
      if (limitMatch) {
        limit = parseInt(limitMatch[1], 10);
        statement = statement.slice(0, limitMatch.index).trim();
      }

      const res = await docClient.send(
        new ExecuteStatementCommand({
          Statement: statement,
          ...(limit ? { Limit: limit } : {}),
        })
      );
      const items = res.Items ?? [];
      return { success: true, result: flatted.stringify(items) };
    } catch (error) {
      console.error("DynamoDB execute error:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }
);

ipcMain.handle(
  "dynamo-describe-table",
  async (_event, endpoint: string, tableName: string) => {
    try {
      const client = new DynamoDBClient({
        endpoint,
        region: "us-east-1",
        credentials: { accessKeyId: "test", secretAccessKey: "test" },
        requestHandler: { requestTimeout: 5000 } as any,
      });
      const res = await client.send(
        new DescribeTableCommand({ TableName: tableName })
      );
      return { success: true, result: flatted.stringify(res.Table) };
    } catch (error) {
      console.error("DynamoDB describe table error:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }
);

ipcMain.handle(
  "dynamo-scan",
  async (
    _event,
    endpoint: string,
    params: {
      tableName: string;
      indexName?: string;
      filterExpression?: string;
      expressionAttributeNames?: Record<string, string>;
      expressionAttributeValues?: Record<string, unknown>;
      limit?: number;
    }
  ) => {
    try {
      const docClient = createDynamoClient(endpoint);
      const res = await docClient.send(
        new ScanCommand({
          TableName: params.tableName,
          ...(params.indexName && { IndexName: params.indexName }),
          ...(params.filterExpression && {
            FilterExpression: params.filterExpression,
          }),
          ...(params.expressionAttributeNames && {
            ExpressionAttributeNames: params.expressionAttributeNames,
          }),
          ...(params.expressionAttributeValues && {
            ExpressionAttributeValues: params.expressionAttributeValues,
          }),
          ...(params.limit && { Limit: params.limit }),
        })
      );
      return {
        success: true,
        result: flatted.stringify(res.Items ?? []),
        count: res.Count,
        scannedCount: res.ScannedCount,
      };
    } catch (error) {
      console.error("DynamoDB scan error:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }
);

ipcMain.handle(
  "dynamo-query",
  async (
    _event,
    endpoint: string,
    params: {
      tableName: string;
      indexName?: string;
      keyConditionExpression: string;
      filterExpression?: string;
      expressionAttributeNames?: Record<string, string>;
      expressionAttributeValues?: Record<string, unknown>;
      limit?: number;
      scanIndexForward?: boolean;
    }
  ) => {
    try {
      const docClient = createDynamoClient(endpoint);
      const res = await docClient.send(
        new QueryCommand({
          TableName: params.tableName,
          KeyConditionExpression: params.keyConditionExpression,
          ...(params.indexName && { IndexName: params.indexName }),
          ...(params.filterExpression && {
            FilterExpression: params.filterExpression,
          }),
          ...(params.expressionAttributeNames && {
            ExpressionAttributeNames: params.expressionAttributeNames,
          }),
          ...(params.expressionAttributeValues && {
            ExpressionAttributeValues: params.expressionAttributeValues,
          }),
          ...(params.limit && { Limit: params.limit }),
          ...(params.scanIndexForward !== undefined && {
            ScanIndexForward: params.scanIndexForward,
          }),
        })
      );
      return {
        success: true,
        result: flatted.stringify(res.Items ?? []),
        count: res.Count,
        scannedCount: res.ScannedCount,
      };
    } catch (error) {
      console.error("DynamoDB query error:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }
);

// --- Export IPC handler ---

ipcMain.handle(
  "export-save-file",
  async (
    _event,
    opts: { defaultName: string; content: string; fileType: "json" | "csv" }
  ) => {
    try {
      const filters =
        opts.fileType === "json"
          ? [{ name: "JSON", extensions: ["json"] }]
          : [{ name: "CSV", extensions: ["csv"] }];

      const result = await dialog.showSaveDialog({
        defaultPath: opts.defaultName,
        filters,
      });

      if (result.canceled || !result.filePath) {
        return { success: false };
      }

      fs.writeFileSync(result.filePath, opts.content, "utf-8");
      return { success: true, filePath: result.filePath };
    } catch (error) {
      console.error("Export save file error:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }
);

ipcMain.handle(
  "ping-connection",
  async (_event, uri: string, type: "mongodb" | "dynamodb") => {
    const start = performance.now();
    try {
      if (type === "dynamodb") {
        const client = new DynamoDBClient({
          endpoint: uri,
          region: "us-east-1",
          credentials: { accessKeyId: "test", secretAccessKey: "test" },
          requestHandler: { requestTimeout: 3000 } as any,
        });
        await client.send(new ListTablesCommand({ Limit: 1 }));
        const latencyMs = Math.round(performance.now() - start);
        return { success: true, latencyMs };
      } else {
        const client = new MongoClient(uri, {
          serverSelectionTimeoutMS: 3000,
          connectTimeoutMS: 3000,
        });
        try {
          await client.db().admin().ping();
          const latencyMs = Math.round(performance.now() - start);
          return { success: true, latencyMs };
        } finally {
          await client.close();
        }
      }
    } catch (error) {
      const latencyMs = Math.round(performance.now() - start);
      return {
        success: false,
        latencyMs,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }
);

ipcMain.handle("get-env-vars", async (_event, keys: string[]) => {
  const result: Record<string, string | undefined> = {};
  for (const key of keys) {
    result[key] = process.env[key];
  }
  return result;
});

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
    win = null;
  }
});

app.on("activate", () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.whenReady().then(createWindow);
