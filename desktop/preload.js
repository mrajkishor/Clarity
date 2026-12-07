const { contextBridge, ipcRenderer } = require("electron");

// Exposes autosave to the web app (see src/lib/autosave.ts)
contextBridge.exposeInMainWorld("clarityDesktop", {
  autosave: (fileName, json) => ipcRenderer.invoke("clarity:autosave", fileName, json),
});
