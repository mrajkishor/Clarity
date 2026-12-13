const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const path = require("path");
const fs = require("fs");
const { writeAutosave, listHistory, readHistoryFile } = require("./autosave-writer");

// Autosave folder (see autosave-writer.js for the layout). In the project it is
// backups-web/, shared with the web app; installed copies keep the older Documents/Clarity/backupJson
// so that nobody's existing backups go missing.
// Override it with the CLARITY_BACKUP_DIR environment variable.
// An installed app uses the project folder when this PC has one (the
// developer's own setup), and Documents/Clarity/backupJson everywhere else.
const PROJECT_DIR = "C:\\Abyss\\Clarity";
const installedBackupDir = () =>
  fs.existsSync(PROJECT_DIR)
    ? path.join(PROJECT_DIR, "backups-web")
    : path.join(app.getPath("documents"), "Clarity", "backupJson");
const BACKUP_DIR =
  process.env.CLARITY_BACKUP_DIR ||
  (app.isPackaged ? installedBackupDir() : path.join(__dirname, "../backups-web"));

ipcMain.handle("clarity:autosave", (_event, fileName, json) => {
  try {
    return writeAutosave(BACKUP_DIR, fileName, json);
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Write failed" };
  }
});

// History flyout: list versions + imports, and read one file
const safely = (fn) => {
  try {
    return fn();
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Failed" };
  }
};
ipcMain.handle("clarity:list-history", () => safely(() => listHistory(BACKUP_DIR)));
ipcMain.handle("clarity:read-history", (_event, id) => safely(() => readHistoryFile(BACKUP_DIR, id)));

// Import: native open dialog that starts in the imports folder
ipcMain.handle("clarity:open-backup", async (event) => {
  const importsDir = path.join(BACKUP_DIR, "imports");
  fs.mkdirSync(importsDir, { recursive: true });
  const { canceled, filePaths } = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
    title: "Import Clarity backup",
    defaultPath: importsDir,
    filters: [{ name: "Clarity backup", extensions: ["json"] }],
    properties: ["openFile"],
  });
  if (canceled || !filePaths[0]) return null;
  return { name: path.basename(filePaths[0]), content: fs.readFileSync(filePaths[0], "utf8") };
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

  // Export: the save dialog starts in the imports folder (files you keep).
  // Not exports/, because autosave moves any backup there into history.
  win.webContents.session.on("will-download", (_event, item) => {
    const importsDir = path.join(BACKUP_DIR, "imports");
    fs.mkdirSync(importsDir, { recursive: true });
    item.setSaveDialogOptions({
      title: "Export Clarity backup",
      defaultPath: path.join(importsDir, item.getFilename()),
      filters: [{ name: "Clarity backup", extensions: ["json"] }],
    });
  });

  win.loadFile(indexPath);

  win.once("ready-to-show", () => {
    win.show();
  });
}

app.whenReady().then(createWindow);
