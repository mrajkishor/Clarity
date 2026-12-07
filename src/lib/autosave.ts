import { useProductivityStore, STORE_VERSION } from '@/store/productivityStore';
import type { BackupFile } from '@/lib/backup';
import { backupFileName } from '@/lib/backupFileName';

/**
 * Autosave: shortly after every data change, writes one backup file (same
 * format as Export) to <backup dir>/exports, moving the previous one to
 * exports/history. See backupJson/README.md.
 *
 * - Desktop (Electron): written by the main process via desktop/preload.js,
 *   into backupJson/.
 * - Dev server (`npm run dev`): written by the Vite middleware in
 *   vite.config.mts, into backupJson-dev/ (its data is separate).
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
      /** Native open dialog in backupJson/imports; null if cancelled */
      openBackupFile?: () => Promise<{ name: string; content: string } | null>;
    };
  }
}

// ---- status, for the header label ----

export type AutosaveStatus =
  | { state: 'starting' }
  | { state: 'saving' }
  | { state: 'saved'; savedAt: string; file?: string }
  | { state: 'off' }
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

let started = false;

export function startAutosave(): void {
  if (started) return;
  started = true;

  if (!hasWriter()) {
    setStatus({ state: 'off' });
    return;
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastSavedKey = '';

  const flush = async () => {
    const snapshot = useProductivityStore.getState().getSnapshot();
    // Switching tabs alone is not a data change
    const key = JSON.stringify({
      goals: snapshot.goals,
      categories: snapshot.categories,
      waves: snapshot.waves,
      notes: snapshot.notes,
    });
    if (key === lastSavedKey) return;

    const now = new Date();
    const backup: BackupFile = {
      version: STORE_VERSION,
      timestamp: now.toISOString(),
      data: snapshot,
    };

    setStatus({ state: 'saving' });
    try {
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
  };

  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(flush, DEBOUNCE_MS);
  };

  useProductivityStore.subscribe(schedule);
  // Check once on startup; the writer skips it if nothing changed
  schedule();
}
