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
    };
  }
}
