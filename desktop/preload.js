const { contextBridge, ipcRenderer } = require("electron");

// Exposes desktop-only features to the web app (see src/lib/autosave.ts)
contextBridge.exposeInMainWorld("clarityDesktop", {
  autosave: (fileName, json) => ipcRenderer.invoke("clarity:autosave", fileName, json),
  openBackupFile: () => ipcRenderer.invoke("clarity:open-backup"),
  listHistory: () => ipcRenderer.invoke("clarity:list-history"),
  readHistoryFile: (id) => ipcRenderer.invoke("clarity:read-history", id),
});
