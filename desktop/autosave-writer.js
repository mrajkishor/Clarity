// Writes Clarity autosave backups to disk. Shared by the Electron app
// (desktop/main.js) and the Vite dev server (vite.config.mts).
//
// <backupDir>/exports/clarity_<name>_<timestamp>.json   the latest backup (one file)
// <backupDir>/exports/history/                          older backups:
//     the last HISTORY_KEEP_LATEST saves, plus the newest save of each of
//     the last HISTORY_KEEP_DAYS days
// <backupDir>/imports/                                  files to import by hand
//
// A save whose data equals the latest backup is skipped (no duplicates in history).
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

  const exportsDir = path.join(backupDir, "exports");
  const historyDir = path.join(exportsDir, "history");
  fs.mkdirSync(historyDir, { recursive: true });
  fs.mkdirSync(path.join(backupDir, "imports"), { recursive: true });

  // Skip the write if the data equals the current latest backup
  // (e.g. the save that runs every time the app starts)
  const latest = latestBackup(exportsDir);
  if (latest && sameData(latest.backup.data, parsed.data)) {
    return { ok: true, skipped: true, file: latest.file, savedAt: latest.backup.timestamp };
  }

  const target = path.join(exportsDir, fileName);
  const tmp = `${target}.tmp`;
  fs.writeFileSync(tmp, json, "utf8");
  fs.renameSync(tmp, target);

  // Move the previous latest backup(s) into history
  for (const name of fs.readdirSync(exportsDir)) {
    if (name !== fileName && stampOf(name)) {
      fs.renameSync(path.join(exportsDir, name), path.join(historyDir, name));
    }
  }
  pruneHistory(historyDir);

  return { ok: true, file: target, savedAt: parsed.timestamp };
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

// The open tab is not data, so ignore it when comparing
function sameData(a, b) {
  const strip = (d) => JSON.stringify({ ...d, activeTab: undefined });
  return strip(a) === strip(b);
}

module.exports = { writeAutosave, pruneHistory, BACKUP_FILE_PATTERN, HISTORY_KEEP_LATEST, HISTORY_KEEP_DAYS };
