import { useProductivityStore } from '@/store/productivityStore';
import { validateBackup, type BackupFile } from '@/lib/backup';
import { autosaveAvailable, flushAutosave, tagNextSave } from '@/lib/autosave';

/**
 * History flyout data: the autosaved versions (exports/ + exports/history/)
 * and the files waiting in imports/. Read through the desktop app
 * (desktop/preload.js) or the dev server (vite.config.mts); both use
 * listHistory/readHistoryFile in desktop/autosave-writer.js.
 *
 * Restoring a version is itself autosaved as a new version, so every
 * restore can be undone the same way.
 */

export interface BackupSummary {
  goals: number;
  categories: number;
  tasks: number;
  done: number;
  waves: number;
  /** Characters of note text */
  notes: number;
}

export interface HistoryEntry {
  /** "<folder>/<file name>" */
  id: string;
  folder: 'exports' | 'history' | 'imports';
  name: string;
  timestamp: string;
  valid: boolean;
  reason?: 'edit' | 'import' | 'restore' | string;
  source?: string;
  /** Times this version was exported */
  exports: string[];
  summary?: BackupSummary;
  /** Same data gives the same fingerprint, whichever list the file is in */
  fingerprint?: string;
}

export interface HistoryListResult {
  ok: boolean;
  versions?: HistoryEntry[];
  imports?: HistoryEntry[];
  error?: string;
}

export interface HistoryFileResult {
  ok: boolean;
  name?: string;
  content?: string;
  error?: string;
}

export const HISTORY_ENDPOINT = '/__clarity/history';

export const historyAvailable = (): boolean =>
  Boolean(window.clarityDesktop?.listHistory) || (import.meta.env.DEV && autosaveAvailable());

export async function listHistory(): Promise<HistoryListResult> {
  if (window.clarityDesktop?.listHistory) return window.clarityDesktop.listHistory();
  const res = await fetch(HISTORY_ENDPOINT);
  return res.json();
}

async function readHistoryFile(id: string): Promise<HistoryFileResult> {
  if (window.clarityDesktop?.readHistoryFile) return window.clarityDesktop.readHistoryFile(id);
  const res = await fetch(`${HISTORY_ENDPOINT}?id=${encodeURIComponent(id)}`);
  return res.json();
}

/** The data inside a listed file, for comparing two copies */
export async function loadEntryData(entry: HistoryEntry): Promise<Record<string, unknown>> {
  const file = await readHistoryFile(entry.id);
  if (!file.ok || !file.content) throw new Error(file.error || 'Could not read the file');
  const backup = JSON.parse(file.content) as BackupFile;
  return (backup.data ?? {}) as unknown as Record<string, unknown>;
}

/**
 * Replaces the current data with a listed file (a version or an import).
 * Pending edits are saved first, so the state being replaced is in history.
 */
export async function restoreEntry(entry: HistoryEntry): Promise<{ success: boolean; message: string }> {
  try {
    const file = await readHistoryFile(entry.id);
    if (!file.ok || !file.content) {
      return { success: false, message: file.error || 'Could not read the file' };
    }
    const backup = JSON.parse(file.content) as BackupFile;
    const validation = validateBackup(backup);
    if (!validation.valid) {
      return { success: false, message: validation.error || 'Not a valid backup' };
    }

    await flushAutosave();
    tagNextSave(
      entry.folder === 'imports'
        ? { reason: 'import', source: entry.name }
        : { reason: 'restore', source: entry.timestamp }
    );
    const store = useProductivityStore.getState();
    // Keep the tab you're on
    store.restoreFromBackup({ ...backup.data, activeTab: store.activeTab });
    await flushAutosave();

    return { success: true, message: `Restored ${describeTime(entry.timestamp)}` };
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : 'Restore failed' };
  }
}

// ---- display helpers ----

export interface Change {
  text: string;
  tone: 'up' | 'down' | 'same';
}

const plural = (n: number, word: string) =>
  `${n} ${n === 1 ? word : word === 'category' ? 'categories' : `${word}s`}`;

/** Standard names for every counted item, in the order they are shown */
export const ITEM_LABELS: { key: keyof BackupSummary; label: string }[] = [
  { key: 'goals', label: 'Goals' },
  { key: 'categories', label: 'Categories' },
  { key: 'tasks', label: 'Tasks' },
  { key: 'done', label: 'Completed tasks' },
  { key: 'waves', label: 'Waves' },
  { key: 'notes', label: 'Notes (characters)' },
];

/** Plain words for what changed between two versions: "Added 2 tasks" */
export function describeChanges(current?: BackupSummary, previous?: BackupSummary): Change[] {
  if (!current || !previous) return [];
  const changes: Change[] = [];
  const count = (key: keyof BackupSummary, word: string, added = 'Added', removed = 'Removed') => {
    const delta = current[key] - previous[key];
    if (delta > 0) changes.push({ text: `${added} ${plural(delta, word)}`, tone: 'up' });
    if (delta < 0) changes.push({ text: `${removed} ${plural(-delta, word)}`, tone: 'down' });
  };
  count('done', 'task', 'Finished', 'Reopened');
  count('tasks', 'task');
  count('categories', 'category');
  count('waves', 'wave');
  count('goals', 'goal');
  if (current.notes !== previous.notes) changes.push({ text: 'Changed notes', tone: 'same' });
  return changes;
}

export function describeTime(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const seconds = Math.round((now.getTime() - date.getTime()) / 1000);
  if (seconds < 45) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const sameDay = date.toDateString() === now.toDateString();
  if (sameDay) return `today ${time}`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return `yesterday ${time}`;
  return `${date.toLocaleDateString([], { day: 'numeric', month: 'short' })} ${time}`;
}
