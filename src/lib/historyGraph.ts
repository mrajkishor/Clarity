import type { HistoryEntry } from '@/lib/history';

/**
 * The whole history as a git-style graph.
 *
 * Every autosaved version is a Change node (code "C-…") and every file in the
 * Saved files tab is a File node (code "F-…"). Edges:
 *  - Change to older Change: the main line
 *  - File to the Change holding the same data: the file branched off it
 *  - "You went back" Change to the Change it restored: a merge
 *  - "You opened a file" Change to the File it opened: a merge
 */

export type NodeKind = 'change' | 'file';

export interface GraphNode {
  code: string;
  kind: NodeKind;
  entry: HistoryEntry;
  /** Row in the tree, 0 is the newest */
  row: number;
  /** Older Change in the same list (for comparing) */
  olderChange?: HistoryEntry;
}

export type EdgeKind = 'line' | 'branch' | 'restore' | 'import';

export interface GraphEdge {
  from: GraphNode;
  to: GraphNode;
  kind: EdgeKind;
  /** Branch with no exact match: drawn dashed */
  loose?: boolean;
}

export interface HistoryGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  byCode: Map<string, GraphNode>;
}

// Stable: the same file always gets the same code, even after older ones are pruned.
// 5 characters of the time in seconds repeat only after about 1.9 years.
export function entryCode(entry: HistoryEntry): string {
  const seconds = Math.floor(new Date(entry.timestamp).getTime() / 1000) || 0;
  const tail = (seconds % 36 ** 5).toString(36).toUpperCase().padStart(5, '0');
  return `${entry.folder === 'imports' ? 'F' : 'C'}-${tail}`;
}

export function buildGraph(versions: HistoryEntry[], files: HistoryEntry[]): HistoryGraph {
  const time = (e: HistoryEntry) => new Date(e.timestamp).getTime();
  const nodes: GraphNode[] = [
    ...versions.map((entry, i) => ({
      code: entryCode(entry),
      kind: 'change' as const,
      entry,
      row: 0,
      olderChange: versions[i + 1],
    })),
    ...files.map((entry) => ({ code: entryCode(entry), kind: 'file' as const, entry, row: 0 })),
  ].sort((a, b) => time(b.entry) - time(a.entry) || (a.kind === b.kind ? 0 : a.kind === 'change' ? -1 : 1));
  nodes.forEach((n, i) => (n.row = i));

  const changes = nodes.filter((n) => n.kind === 'change');
  const fileNodes = nodes.filter((n) => n.kind === 'file');
  const byCode = new Map(nodes.map((n) => [n.code, n]));
  const edges: GraphEdge[] = [];

  changes.forEach((n, i) => {
    const older = changes[i + 1];
    if (older) edges.push({ from: older, to: n, kind: 'line' });

    const { reason, source } = n.entry;
    if (reason === 'restore' && source) {
      const target = changes.find((c) => c.entry.timestamp === source && c !== n);
      if (target && target !== older) edges.push({ from: target, to: n, kind: 'restore' });
    }
    if (reason === 'import' && source) {
      const file = fileNodes.find((f) => f.entry.name === source);
      if (file) edges.push({ from: file, to: n, kind: 'import' });
    }
  });

  for (const f of fileNodes) {
    const exact = f.entry.fingerprint
      ? changes.find((c) => c.entry.fingerprint === f.entry.fingerprint && time(c.entry) <= time(f.entry)) ??
        changes.find((c) => c.entry.fingerprint === f.entry.fingerprint)
      : undefined;
    if (exact) edges.push({ from: exact, to: f, kind: 'branch' });
    else {
      const before = changes.find((c) => time(c.entry) <= time(f.entry));
      if (before) edges.push({ from: before, to: f, kind: 'branch', loose: true });
    }
  }

  return { nodes, edges, byCode };
}
