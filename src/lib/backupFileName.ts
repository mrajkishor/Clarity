/**
 * Backup files are named clarity_<file_name>_<last-change timestamp>.json,
 * e.g. clarity_backup_2026-12-07_10-15-30.json (local time; no ':' so it is
 * a valid Windows file name). Used by both Export and autosave.
 */
export const BACKUP_FILE_BASE = 'backup';

const pad = (n: number) => String(n).padStart(2, '0');

export function backupFileName(date: Date = new Date(), base: string = BACKUP_FILE_BASE): string {
  const stamp =
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `_${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;
  return `clarity_${base}_${stamp}.json`;
}

// Must match desktop/autosave-writer.js
export const BACKUP_FILE_PATTERN = /^clarity_[A-Za-z0-9-]+_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.json$/;
