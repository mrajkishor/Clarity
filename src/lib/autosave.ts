import { useProductivityStore, STORE_VERSION, isStarterData } from '@/store/productivityStore';
import { listHistory } from '@/lib/history';
import type { BackupFile } from '@/lib/backup';
import { backupFileName } from '@/lib/backupFileName';
import type { HistoryListResult, HistoryFileResult } from '@/lib/history';

/**
 * Autosave: shortly after every data change, writes one backup file (same
 * format as Export) to <backup dir>/exports, moving the previous one to
 * exports/history. See backups/README.md.
 *
 * - Desktop (Electron): written by the main process via desktop/preload.js,
 *   into backups/.
 * - Dev server (`npm run dev`): written by the Vite middleware in
 *   vite.config.mts, into the same backups/.
 * - Anywhere else (plain browser, Android WebView): off.
 */

export interface AutosaveResult {
  ok: boolean;
  skipped?: boolean;
  file?: string;
  savedAt?: string;
  error?: string;
}

declare global {
  interface Window {
    clarityDesktop?: {
      autosave: (fileName: string, json: string) => Promise<AutosaveResult>;
      /** Native open dialog in the imports folder; null if cancelled */
      openBackupFile?: () => Promise<{ name: string; content: string } | null>;
      /** History flyout (see src/lib/history.ts) */
      listHistory?: () => Promise<HistoryListResult>;
      readHistoryFile?: (id: string) => Promise<HistoryFileResult>;
    };
  }
}

// ---- status, for the header label ----

export type AutosaveStatus =
  | { state: 'starting' }
  | { state: 'saving' }
  | { state: 'saved'; savedAt: string; file?: string }
  | { state: 'off' }
  /** Only the starter examples are here, so the existing backup was left alone */
  | { state: 'starter' }
  | { state: 'error'; error: string };

let status: AutosaveStatus = { state: 'starting' };
const listeners = new Set<() => void>();

function setStatus(next: AutosaveStatus) {
  status = next;
  listeners.forEach((l) => l());
}

export function getAutosaveStatus(): AutosaveStatus {
  return status;
}

export function subscribeAutosaveStatus(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// ---- writing ----

const DEBOUNCE_MS = 1500;
export const AUTOSAVE_ENDPOINT = '/__clarity/autosave';

const hasWriter = () => Boolean(window.clarityDesktop?.autosave) || import.meta.env.DEV;

async function writeBackup(fileName: string, json: string): Promise<AutosaveResult> {
  if (window.clarityDesktop?.autosave) {
    return window.clarityDesktop.autosave(fileName, json);
  }
  const res = await fetch(AUTOSAVE_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName, json }),
  });
  return res.json();
}

// ---- why a save happened (shown in the History flyout) ----

export type SaveReason = 'edit' | 'import' | 'restore' | 'export';
export interface SaveMeta {
  reason: SaveReason;
  /** Imported file name, or the version a restore came from */
  source?: string;
}

// Set just before an import/restore changes the data; used by the next save
let nextMeta: SaveMeta | null = null;

export function tagNextSave(meta: SaveMeta): void {
  nextMeta = meta;
}

export const autosaveAvailable = (): boolean => hasWriter();

let started = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let lastSavedKey = '';
let running: Promise<void> = Promise.resolve();

/** Saves pending changes now (e.g. before an import replaces them). */
export function flushAutosave(): Promise<void> {
  if (!started || !hasWriter()) return Promise.resolve();
  clearTimeout(timer);
  running = running.then(() => flush(false));
  return running;
}

/** Records an Export on the current version (saving pending changes first). */
export function recordExport(): Promise<void> {
  if (!started || !hasWriter()) return Promise.resolve();
  clearTimeout(timer);
  running = running.then(() => flush(false)).then(() => flush(true));
  return running;
}

async function flush(exported: boolean): Promise<void> {
  const snapshot = useProductivityStore.getState().getSnapshot();
  // Switching tabs alone is not a data change
  const key = JSON.stringify({
    goals: snapshot.goals,
    categories: snapshot.categories,
    waves: snapshot.waves,
    notes: snapshot.notes,
  });
  if (key === lastSavedKey && !exported) return;

  const now = new Date();
  const meta: SaveMeta = exported ? { reason: 'export' } : nextMeta ?? { reason: 'edit' };
  if (!exported) nextMeta = null;
  const backup: BackupFile = {
    version: STORE_VERSION,
    timestamp: now.toISOString(),
    data: snapshot,
    meta,
  };

  setStatus({ state: 'saving' });
  try {
    // A browser with no data yet shows the starter examples. Those must not
    // replace real data as the latest backup. Imports and restores always save.
    if ((meta.reason === 'edit' || meta.reason === 'export') && isStarterData(snapshot)) {
      const history = await listHistory();
      if (!history.ok || history.versions?.length) {
        setStatus({ state: 'starter' });
        return;
      }
    }
    const result = await writeBackup(backupFileName(now), JSON.stringify(backup, null, 2));
    if (result.ok) {
      lastSavedKey = key;
      setStatus({ state: 'saved', savedAt: result.savedAt ?? backup.timestamp, file: result.file });
    } else {
      setStatus({ state: 'error', error: result.error || 'Could not write the backup file' });
    }
  } catch (error) {
    setStatus({ state: 'error', error: error instanceof Error ? error.message : 'Could not write the backup file' });
  }
}

export function startAutosave(): void {
  if (started) return;
  started = true;

  if (!hasWriter()) {
    setStatus({ state: 'off' });
    return;
  }

  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      running = running.then(() => flush(false));
    }, DEBOUNCE_MS);
  };

  useProductivityStore.subscribe(schedule);
  // Check once on startup; the writer skips it if nothing changed
  schedule();
}
