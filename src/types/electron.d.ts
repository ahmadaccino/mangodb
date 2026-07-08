export type SchemaFieldInfo = {
  path: string;
  types: string[];
  count: number;
  examples: unknown[];
  children?: Record<string, SchemaFieldInfo>;
};

export type SchemaSnapshot = {
  collectionName: string;
  fields: Record<string, SchemaFieldInfo>;
  totalSampled: number;
  timestamp: number;
};

declare global {
  interface Window {
    ipcRenderer: {
      on(...args: unknown[]): void;
      off(...args: unknown[]): void;
      send(...args: unknown[]): void;
      invoke(...args: unknown[]): Promise<unknown>;

      // MongoDB
      connectToMongoDB: (
        connectionUri: string
      ) => Promise<{ success: boolean; message?: string; error?: string }>;
      listCollections: (connectionUri: string) => Promise<{
        success: boolean;
        collections?: string[];
        error?: string;
      }>;
      executeQuery: (
        connectionUri: string,
        queryString: string
      ) => Promise<{ success: boolean; result?: unknown; error?: string }>;
      countDocuments: (
        connectionUri: string,
        queryString: string
      ) => Promise<{ success: boolean; result?: unknown; error?: string }>;
      introspectCollection: (
        connectionUri: string,
        collectionName: string,
        sampleSize?: number
      ) => Promise<{
        success: boolean;
        schema?: SchemaSnapshot;
        error?: string;
      }>;

      // DynamoDB
      dynamoListTables: (endpoint: string) => Promise<{
        success: boolean;
        tables?: string[];
        error?: string;
      }>;
      dynamoExecuteQuery: (
        endpoint: string,
        statement: string
      ) => Promise<{ success: boolean; result?: unknown; error?: string }>;
      dynamoDescribeTable: (
        endpoint: string,
        tableName: string
      ) => Promise<{ success: boolean; result?: unknown; error?: string }>;
      dynamoScan: (
        endpoint: string,
        params: {
          tableName: string;
          indexName?: string;
          filterExpression?: string;
          expressionAttributeNames?: Record<string, string>;
          expressionAttributeValues?: Record<string, unknown>;
          limit?: number;
        }
      ) => Promise<{
        success: boolean;
        result?: unknown;
        count?: number;
        scannedCount?: number;
        error?: string;
      }>;
      dynamoQuery: (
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
      ) => Promise<{
        success: boolean;
        result?: unknown;
        count?: number;
        scannedCount?: number;
        error?: string;
      }>;

      // Export
      exportSaveFile: (opts: {
        defaultName: string;
        content: string;
        fileType: "json" | "csv";
      }) => Promise<{
        success: boolean;
        filePath?: string;
        error?: string;
      }>;

      // Health
      pingConnection: (
        uri: string,
        type: string
      ) => Promise<{ success: boolean; latencyMs: number; error?: string }>;

      // Environment
      getEnvVars: (
        keys: string[]
      ) => Promise<Record<string, string | undefined>>;
    };
  }
}
