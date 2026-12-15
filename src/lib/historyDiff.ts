/**
 * Git-style diff between two backups, in plain words.
 *
 * Each goal, category, task, wave and line of notes becomes one line of text.
 * Items are matched by id, so an edited task shows as "- before" / "+ after"
 * and not as a removal plus an addition.
 */

export type DiffSign = '+' | '-' | ' ';

export interface DiffLine {
  sign: DiffSign;
  text: string;
}

export interface DiffSection {
  /** Standard name, the same as the app's tabs and lists */
  title: 'Goals' | 'Categories' | 'Tasks' | 'Waves' | 'Notes';
  lines: DiffLine[];
}

interface Item {
  id: string;
  text: string;
}

const STATUS: Record<string, string> = {
  'in-progress': 'In progress',
  blocked: 'Blocked',
  'on-hold': 'On hold',
  done: 'Done',
  cancelled: 'Cancelled',
};

// Rich text to one plain line
export function plain(html: unknown): string {
  if (typeof html !== 'string') return '';
  return html
    .replace(/<\/(p|div|li|h[1-6]|blockquote|pre)>|<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

const clip = (s: string, n = 140) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const list = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
type Rec = Record<string, unknown>;

function goalItems(data: Rec): Item[] {
  return list<Rec>(data.goals).map((g, i) => ({
    id: String(g.id ?? i),
    text:
      (typeof g.name === 'string' && g.name ? `${g.name}: ` : '') +
      (clip(plain(g.content)) || '(empty goal)' + (g.drawing ? ' · has a drawing' : '')),
  }));
}

function categoryItems(data: Rec): Item[] {
  return list<Rec>(data.categories).map((c, i) => ({
    id: String(c.id ?? i),
    text: `${clip(plain(c.name)) || '(no name)'} · ${String(c.color ?? '')}`.replace(/ · $/, ''),
  }));
}

function taskItems(data: Rec): Item[] {
  return list<Rec>(data.categories).flatMap((c) =>
    list<Rec>(c.subCategories).map((t, i) => {
      const pct = Math.round((Number(t.completion) || 0) * 100);
      const bits = [STATUS[String(t.status)] ?? String(t.status ?? ''), `${String(t.importance ?? '')} importance`];
      if (pct > 0 && t.status !== 'done') bits.push(`${pct}%`);
      return {
        id: String(t.id ?? `${c.id}-${i}`),
        text: `${clip(plain(c.name), 40) || '(no category)'} › ${clip(plain(t.title), 100) || '(no title)'}  (${bits.join(', ')})`,
      };
    })
  );
}

function waveItems(data: Rec): Item[] {
  return list<Rec>(data.waves).map((w, i) => {
    const n =
      w.dataMode === 'snapshot' ? list(w.subCategorySnapshots).length : list(w.subCategoryRefs).length;
    return {
      id: String(w.id ?? i),
      text: `${clip(plain(w.name), 60) || '(no name)'}  (${String(w.startDate ?? '').slice(0, 10)} to ${String(w.endDate ?? '').slice(0, 10)}, ${n} ${n === 1 ? 'task' : 'tasks'})`,
    };
  });
}

// Matched by id: unchanged items are left out
function diffItems(before: Item[], after: Item[]): DiffLine[] {
  const was = new Map(before.map((b) => [b.id, b]));
  const lines: DiffLine[] = [];
  const seen = new Set<string>();
  for (const a of after) {
    seen.add(a.id);
    const b = was.get(a.id);
    if (!b) lines.push({ sign: '+', text: a.text });
    else if (b.text !== a.text) lines.push({ sign: '-', text: b.text }, { sign: '+', text: a.text });
  }
  for (const b of before) if (!seen.has(b.id)) lines.push({ sign: '-', text: b.text });
  return lines;
}

function noteLines(html: unknown): string[] {
  if (typeof html !== 'string') return [];
  return html
    .split(/<\/(?:p|div|li|h[1-6]|blockquote|pre)>|<br\s*\/?>/i)
    .map(plain)
    .filter(Boolean);
}

// Classic line diff (longest common subsequence). Notes are short; a huge pair
// falls back to "all removed, all added" so the panel never freezes.
function diffLines(before: string[], after: string[]): DiffLine[] {
  const n = before.length;
  const m = after.length;
  if (n * m > 4_000_000) {
    return [...before.map((text) => ({ sign: '-' as const, text })), ...after.map((text) => ({ sign: '+' as const, text }))];
  }
  const lcs: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i][j] = before[i] === after[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (before[i] === after[j]) {
      i++;
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) out.push({ sign: '-', text: before[i++] });
    else out.push({ sign: '+', text: after[j++] });
  }
  while (i < n) out.push({ sign: '-', text: before[i++] });
  while (j < m) out.push({ sign: '+', text: after[j++] });
  return out.map((l) => ({ ...l, text: clip(l.text, 200) }));
}

/** Only sections with something to show are returned */
export function diffBackups(before: Rec, after: Rec): DiffSection[] {
  const sections: DiffSection[] = [
    { title: 'Goals', lines: diffItems(goalItems(before), goalItems(after)) },
    { title: 'Categories', lines: diffItems(categoryItems(before), categoryItems(after)) },
    { title: 'Tasks', lines: diffItems(taskItems(before), taskItems(after)) },
    { title: 'Waves', lines: diffItems(waveItems(before), waveItems(after)) },
    { title: 'Notes', lines: diffLines(noteLines(before.notes), noteLines(after.notes)) },
  ];
  return sections.filter((s) => s.lines.length > 0);
}
