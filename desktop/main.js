const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const { writeAutosave } = require("./autosave-writer");

// Autosave folder (see autosave-writer.js for the layout).
// Override it with the CLARITY_BACKUP_DIR environment variable.
const BACKUP_DIR =
  process.env.CLARITY_BACKUP_DIR ||
  (app.isPackaged ? "C:\\Abyss\\Clarity\\backupJson" : path.join(__dirname, "../backupJson"));

ipcMain.handle("clarity:autosave", (_event, fileName, json) => {
  try {
    return writeAutosave(BACKUP_DIR, fileName, json);
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Write failed" };
  }
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
    },
  });

  const indexPath = app.isPackaged
    ? path.join(process.resourcesPath, "app.asar", "dist", "index.html")
    : path.join(__dirname, "../dist/index.html");

  win.loadFile(indexPath);

  win.once("ready-to-show", () => {
    win.show();
  });
}

app.whenReady().then(createWindow);
