import { contextBridge, ipcRenderer } from "electron";

// --------- Expose some API to the Renderer process ---------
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

  // MongoDB specific methods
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
});
