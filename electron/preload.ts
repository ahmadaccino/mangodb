import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("ipcRenderer", {
  on(...args: Parameters<typeof ipcRenderer.on>) {
    const [channel, listener] = args;
    return ipcRenderer.on(channel, (event, ...args) =>
      listener(event, ...args)
    );
  },
  off(...args: Parameters<typeof ipcRenderer.off>) {
    const [channel, ...omit] = args;
    return ipcRenderer.off(channel, ...omit);
  },
  send(...args: Parameters<typeof ipcRenderer.send>) {
    const [channel, ...omit] = args;
    return ipcRenderer.send(channel, ...omit);
  },
  invoke(...args: Parameters<typeof ipcRenderer.invoke>) {
    const [channel, ...omit] = args;
    return ipcRenderer.invoke(channel, ...omit);
  },

  // MongoDB
  connectToMongoDB: (connectionUri: string) =>
    ipcRenderer.invoke("connect-to-mongodb", connectionUri),
  listCollections: (connectionUri: string) =>
    ipcRenderer.invoke("list-collections", connectionUri),
  executeQuery: (connectionUri: string, queryString: string) =>
    ipcRenderer.invoke("execute-query", connectionUri, queryString),
  countDocuments: (connectionUri: string, queryString: string) =>
    ipcRenderer.invoke("count-documents", connectionUri, queryString),
  introspectCollection: (
    connectionUri: string,
    collectionName: string,
    sampleSize?: number
  ) =>
    ipcRenderer.invoke(
      "introspect-collection",
      connectionUri,
      collectionName,
      sampleSize
    ),

  // DynamoDB
  dynamoListTables: (endpoint: string) =>
    ipcRenderer.invoke("dynamo-list-tables", endpoint),
  dynamoExecuteQuery: (endpoint: string, statement: string) =>
    ipcRenderer.invoke("dynamo-execute-query", endpoint, statement),
  dynamoDescribeTable: (endpoint: string, tableName: string) =>
    ipcRenderer.invoke("dynamo-describe-table", endpoint, tableName),
  dynamoScan: (endpoint: string, params: Record<string, unknown>) =>
    ipcRenderer.invoke("dynamo-scan", endpoint, params),
  dynamoQuery: (endpoint: string, params: Record<string, unknown>) =>
    ipcRenderer.invoke("dynamo-query", endpoint, params),
  pingConnection: (uri: string, type: string) =>
    ipcRenderer.invoke("ping-connection", uri, type),

  // Export
  exportSaveFile: (opts: {
    defaultName: string;
    content: string;
    fileType: "json" | "csv";
  }) => ipcRenderer.invoke("export-save-file", opts),

  // Environment
  getEnvVars: (keys: string[]) => ipcRenderer.invoke("get-env-vars", keys),
});
