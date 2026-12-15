// Writes Clarity autosave backups to disk. Shared by the Electron app
// (desktop/main.js) and the Vite dev server (vite.config.mts).
//
// <backupDir>/exports/clarity_<name>_<timestamp>.json   the latest backup (one file)
// <backupDir>/exports/history/                          older backups:
//     the last HISTORY_KEEP_LATEST saves, plus the newest save of each of
//     the last HISTORY_KEEP_DAYS days
// <backupDir>/imports/                                  files to import by hand,
//                                                       and copies of web Exports
//
// A save whose data equals the latest backup is skipped (no duplicates in history).
//
// Each backup may carry meta: { reason, source?, exports? } so the History
// flyout can show why it was saved:
//   reason  "edit" | "import" | "restore"
//   source  the imported file name, or the version a restore came from
//   exports timestamps of Exports taken while this version was the latest
const fs = require("fs");
const path = require("path");

// Must match src/lib/backupFileName.ts
const BACKUP_FILE_PATTERN = /^clarity_[A-Za-z0-9-]+_(\d{4}-\d{2}-\d{2})_(\d{2}-\d{2}-\d{2})\.json$/;
const HISTORY_KEEP_LATEST = 10;
const HISTORY_KEEP_DAYS = 30;

const pad = (n) => String(n).padStart(2, "0");
const localDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Sort key from the name: "YYYY-MM-DD_HH-mm-ss"
function stampOf(name) {
  const m = BACKUP_FILE_PATTERN.exec(name);
  return m ? `${m[1]}_${m[2]}` : null;
}

function pruneHistory(historyDir, now = new Date()) {
  const files = fs
    .readdirSync(historyDir)
    .filter((n) => stampOf(n))
    .sort((a, b) => stampOf(b).localeCompare(stampOf(a))); // newest first

  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - (HISTORY_KEEP_DAYS - 1));
  const cutoffDay = localDay(cutoff);

  const keep = new Set(files.slice(0, HISTORY_KEEP_LATEST));
  const daysSeen = new Set();
  for (const name of files) {
    const day = stampOf(name).slice(0, 10);
    if (day >= cutoffDay && !daysSeen.has(day)) {
      daysSeen.add(day);
      keep.add(name); // newest file of that day
    }
  }

  for (const name of files) {
    if (!keep.has(name)) fs.rmSync(path.join(historyDir, name), { force: true });
  }
}

function writeAutosave(backupDir, fileName, json) {
  if (typeof fileName !== "string" || !stampOf(fileName)) {
    return { ok: false, error: "Invalid file name" };
  }
  if (typeof json !== "string") return { ok: false, error: "Missing backup data" };
  const parsed = JSON.parse(json);
  if (typeof parsed?.version !== "number" || typeof parsed?.data !== "object") {
    return { ok: false, error: "Not a Clarity backup" };
  }

  // An Export doesn't change data: it is recorded on the version it exported
  const exported = parsed.meta?.reason === "export";
  if (exported) {
    parsed.meta = { ...parsed.meta, reason: "edit", exports: [parsed.timestamp] };
    json = JSON.stringify(parsed, null, 2);
  }

  const exportsDir = path.join(backupDir, "exports");
  const historyDir = path.join(exportsDir, "history");
  fs.mkdirSync(historyDir, { recursive: true });
  fs.mkdirSync(path.join(backupDir, "imports"), { recursive: true });

  // Skip the write if the data equals the current latest backup
  // (e.g. the save that runs every time the app starts)
  const latest = latestBackup(exportsDir);
  if (latest && sameData(latest.backup.data, parsed.data)) {
    if (exported) {
      const meta = latest.backup.meta || { reason: "edit" };
      latest.backup.meta = { ...meta, exports: [...(meta.exports || []), parsed.timestamp] };
      writeAtomic(latest.file, JSON.stringify(latest.backup, null, 2));
    }
    return { ok: true, skipped: true, file: latest.file, savedAt: latest.backup.timestamp };
  }

  const target = path.join(exportsDir, fileName);
  writeAtomic(target, json);

  // Move the previous latest backup(s) into history
  for (const name of fs.readdirSync(exportsDir)) {
    if (name !== fileName && stampOf(name)) {
      fs.renameSync(path.join(exportsDir, name), path.join(historyDir, name));
    }
  }
  pruneHistory(historyDir);

  return { ok: true, file: target, savedAt: parsed.timestamp };
}

// Keeps a copy of an Export in imports/, so it is listed under "Saved files".
// The web app needs this: its Export is a browser download, which can't choose a
// folder. A file already there is never overwritten.
function writeSavedFile(backupDir, fileName, json) {
  if (typeof fileName !== "string" || !stampOf(fileName)) {
    return { ok: false, error: "Invalid file name" };
  }
  if (typeof json !== "string") return { ok: false, error: "Missing backup data" };
  const parsed = JSON.parse(json);
  if (typeof parsed?.version !== "number" || typeof parsed?.data !== "object") {
    return { ok: false, error: "Not a Clarity backup" };
  }
  const importsDir = path.join(backupDir, "imports");
  fs.mkdirSync(importsDir, { recursive: true });
  const file = path.join(importsDir, fileName);
  try {
    fs.writeFileSync(file, json, { encoding: "utf8", flag: "wx" });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    return { ok: true, skipped: true, file };
  }
  return { ok: true, file };
}

function latestBackup(exportsDir) {
  const name = fs
    .readdirSync(exportsDir)
    .filter((n) => stampOf(n))
    .sort((a, b) => stampOf(b).localeCompare(stampOf(a)))[0];
  if (!name) return null;
  const file = path.join(exportsDir, name);
  try {
    return { file, backup: JSON.parse(fs.readFileSync(file, "utf8")) };
  } catch {
    return null; // unreadable file: write a fresh backup
  }
}

function writeAtomic(file, text) {
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, text, "utf8");
  fs.renameSync(tmp, file);
}

// ---- reading, for the History flyout ----

const FOLDERS = { exports: "exports", history: "exports/history", imports: "imports" };

// Small numbers that describe a backup, so the flyout can show what changed
function summarize(data) {
  const categories = Array.isArray(data?.categories) ? data.categories : [];
  const tasks = categories.flatMap((c) => (Array.isArray(c?.subCategories) ? c.subCategories : []));
  return {
    goals: Array.isArray(data?.goals) ? data.goals.length : 0,
    categories: categories.length,
    tasks: tasks.length,
    done: tasks.filter((t) => t?.status === "done").length,
    waves: Array.isArray(data?.waves) ? data.waves.length : 0,
    notes: typeof data?.notes === "string" ? data.notes.replace(/<[^>]*>/g, "").trim().length : 0,
  };
}

function readEntry(backupDir, folder, name) {
  const file = path.join(backupDir, FOLDERS[folder], name);
  let backup = null;
  try {
    backup = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    // unreadable: still listed, but can't be restored
  }
  const valid = typeof backup?.version === "number" && backup?.data && typeof backup.data === "object";
  return {
    id: `${folder}/${name}`,
    folder,
    name,
    timestamp: (valid && backup.timestamp) || fs.statSync(file).mtime.toISOString(),
    valid: Boolean(valid),
    reason: valid ? backup.meta?.reason || "edit" : undefined,
    source: valid ? backup.meta?.source : undefined,
    exports: valid ? backup.meta?.exports || [] : [],
    summary: valid ? summarize(backup.data) : undefined,
    // Same data = same fingerprint, so a saved file can be matched to a change
    fingerprint: valid ? fingerprint(backup.data) : undefined,
  };
}

// Versions (latest first) and the files waiting in imports/
function listHistory(backupDir) {
  const list = (folder, filter) => {
    const dir = path.join(backupDir, FOLDERS[folder]);
    if (!fs.existsSync(dir)) return [];
    return fs
      .readdirSync(dir)
      .filter(filter)
      .map((name) => readEntry(backupDir, folder, name));
  };
  const byTime = (a, b) => b.timestamp.localeCompare(a.timestamp);
  const versions = [...list("exports", (n) => stampOf(n)), ...list("history", (n) => stampOf(n))].sort(byTime);
  const imports = list("imports", (n) => n.toLowerCase().endsWith(".json")).sort(byTime);
  return { ok: true, versions, imports };
}

// Reads one listed file; the id must name a file in one of the three folders
function readHistoryFile(backupDir, id) {
  const m = /^(exports|history|imports)\/([^/\\]+\.json)$/i.exec(String(id));
  if (!m || m[2].startsWith(".")) return { ok: false, error: "Unknown file" };
  const file = path.join(backupDir, FOLDERS[m[1]], m[2]);
  if (!fs.existsSync(file)) return { ok: false, error: "File not found" };
  return { ok: true, name: m[2], content: fs.readFileSync(file, "utf8") };
}

// The open tab is not data, so ignore it when comparing
function sameData(a, b) {
  const strip = (d) => JSON.stringify({ ...d, activeTab: undefined });
  return strip(a) === strip(b);
}

function fingerprint(data) {
  return require("crypto")
    .createHash("sha1")
    .update(JSON.stringify({ ...data, activeTab: undefined }))
    .digest("hex");
}

module.exports = { writeAutosave, writeSavedFile, pruneHistory, listHistory, readHistoryFile, BACKUP_FILE_PATTERN, HISTORY_KEEP_LATEST, HISTORY_KEEP_DAYS };
