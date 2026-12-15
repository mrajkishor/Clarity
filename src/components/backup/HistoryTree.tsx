import { useMemo } from 'react';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { describeChanges, describeTime, type HistoryEntry } from '@/lib/history';
import { buildGraph, type GraphEdge, type GraphNode } from '@/lib/historyGraph';
import { cn } from '@/lib/utils';

/**
 * The whole history as a git-style tree. Newest first.
 *   left lane   Changes (the main line)
 *   middle lane "You went back" and "You opened a file" merge into the main line here
 *   right lane  Saved files, branching off the Change they were saved from
 * Clicking a row jumps to that item in its tab; hovering shows a summary.
 */

const ROW = 56;
const X = { change: 16, merge: 40, file: 64 } as const;
const WIDTH = 84;

const fullTime = (iso: string) =>
  new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

const STROKE: Record<GraphEdge['kind'], string> = {
  line: 'hsl(var(--brand))',
  branch: 'hsl(var(--brand-2))',
  import: 'hsl(var(--brand-2))',
  restore: 'hsl(var(--status-in-progress))',
};

const nodeX = (n: GraphNode) => (n.kind === 'change' ? X.change : X.file);
const nodeY = (n: GraphNode) => n.row * ROW + ROW / 2;

function pathFor(e: GraphEdge) {
  const x1 = nodeX(e.from);
  const y1 = nodeY(e.from);
  const x2 = nodeX(e.to);
  const y2 = nodeY(e.to);
  if (e.kind === 'restore') {
    // both ends on the main line: bow out to the middle lane
    return `M ${x1} ${y1} C ${X.merge + 14} ${y1}, ${X.merge + 14} ${y2}, ${x2} ${y2}`;
  }
  if (x1 === x2) return `M ${x1} ${y1} L ${x2} ${y2}`;
  const mid = (y1 + y2) / 2;
  return `M ${x1} ${y1} C ${x1} ${mid}, ${x2} ${mid}, ${x2} ${y2}`;
}

function storyText(entry: HistoryEntry) {
  if (entry.folder === 'imports') return entry.valid ? 'Saved file' : 'Unreadable file';
  if (entry.reason === 'import') return 'You opened a file';
  if (entry.reason === 'restore') return 'You went back';
  return 'You made changes';
}

function Summary({ node, graph }: { node: GraphNode; graph: ReturnType<typeof buildGraph> }) {
  const { entry } = node;
  const notes: string[] = [];
  const edgesOf = graph.edges.filter((e) => e.from === node || e.to === node);

  for (const e of edgesOf) {
    const other = e.from === node ? e.to : e.from;
    if (e.kind === 'restore' && e.to === node) notes.push(`Went back to ${e.from.code}`);
    if (e.kind === 'restore' && e.from === node) notes.push(`Went back to this in ${other.code}`);
    if (e.kind === 'import' && e.to === node) notes.push(`Opened file ${e.from.code}`);
    if (e.kind === 'import' && e.from === node) notes.push(`Opened in ${other.code}`);
    if (e.kind === 'branch' && !e.loose && e.from === node) notes.push(`Saved as file ${other.code}`);
    if (e.kind === 'branch' && !e.loose && e.to === node) notes.push(`Same data as ${e.from.code}`);
  }

  const changes = node.kind === 'change' ? describeChanges(entry.summary, node.olderChange?.summary) : [];

  return (
    <div className="space-y-2 text-sm">
      <div className="flex items-center gap-2">
        <span className="font-mono text-xs font-semibold rounded px-1.5 py-0.5 bg-secondary">{node.code}</span>
        <span className="font-medium">{storyText(entry)}</span>
      </div>
      <p className="text-muted-foreground">{fullTime(entry.timestamp)}</p>
      {node.kind === 'file' && <p className="text-muted-foreground break-all">{entry.name}</p>}
      {changes.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {changes.map((c) => (
            <span
              key={c.text}
              className={cn(
                'text-xs rounded-full px-2 py-0.5',
                c.tone === 'up' && 'bg-status-done/10 text-status-done',
                c.tone === 'down' && 'bg-destructive/10 text-destructive',
                c.tone === 'same' && 'bg-secondary text-secondary-foreground'
              )}
            >
              {c.text}
            </span>
          ))}
        </div>
      )}
      {entry.summary && (
        <p className="text-xs text-muted-foreground">
          {entry.summary.goals} goals · {entry.summary.tasks} tasks ({entry.summary.done} done) · {entry.summary.waves} waves
        </p>
      )}
      {notes.map((n) => (
        <p key={n} className="text-xs font-medium text-brand-2">
          {n}
        </p>
      ))}
      <p className="text-xs text-muted-foreground">Click to find it in the list</p>
    </div>
  );
}

export function HistoryTree({
  versions,
  files,
  onOpen,
}: {
  versions: HistoryEntry[];
  files: HistoryEntry[];
  onOpen: (node: GraphNode) => void;
}) {
  const graph = useMemo(() => buildGraph(versions, files), [versions, files]);
  const height = graph.nodes.length * ROW;
  const newestChange = graph.nodes.find((n) => n.kind === 'change');

  return (
    <div>
      <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-label="Key">
        <li className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-brand" /> Change (C)
        </li>
        <li className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-brand-2" /> Saved file (F)
        </li>
        <li className="inline-flex items-center gap-1.5">
          <span className="w-4 h-0.5 rounded bg-status-in-progress" /> Went back
        </li>
      </ul>

      <div className="relative" style={{ height }} data-testid="history-tree">
        <svg className="absolute left-0 top-0" width={WIDTH} height={height} aria-hidden="true">
          {graph.edges.map((e, i) => (
            <path
              key={i}
              d={pathFor(e)}
              fill="none"
              stroke={STROKE[e.kind]}
              strokeWidth={2}
              strokeLinecap="round"
              strokeDasharray={e.loose ? '3 4' : undefined}
              opacity={0.85}
            />
          ))}
          {graph.nodes.map((n) => (
            <circle
              key={n.code}
              cx={nodeX(n)}
              cy={nodeY(n)}
              r={n === newestChange ? 7 : 5.5}
              fill={n.kind === 'change' ? 'hsl(var(--brand))' : 'hsl(var(--brand-2))'}
              stroke="hsl(var(--background))"
              strokeWidth={2.5}
            />
          ))}
        </svg>

        {graph.nodes.map((n) => (
          <HoverCard key={n.code} openDelay={120} closeDelay={60}>
            <HoverCardTrigger asChild>
              <button
                type="button"
                onClick={() => onOpen(n)}
                className="absolute right-0 flex items-center gap-2.5 rounded-lg pr-2 text-left outline-none hover:bg-secondary/60 focus-visible:ring-2 focus-visible:ring-brand/50"
                style={{ top: n.row * ROW + 4, height: ROW - 8, left: WIDTH }}
                data-testid="history-tree-node"
                data-code={n.code}
              >
                <span
                  className={cn(
                    'shrink-0 font-mono text-xs font-semibold rounded px-1.5 py-0.5',
                    n.kind === 'change' ? 'bg-brand/15 text-brand' : 'bg-brand-2/15 text-brand-2'
                  )}
                >
                  {n.code}
                </span>
                <span className="min-w-0 leading-tight">
                  <span className="block text-sm font-medium truncate">{storyText(n.entry)}</span>
                  <span className="block text-xs text-muted-foreground truncate">{describeTime(n.entry.timestamp)}</span>
                </span>
              </button>
            </HoverCardTrigger>
            <HoverCardContent side="left" align="center" className="w-72 z-[60]">
              <Summary node={n} graph={graph} />
            </HoverCardContent>
          </HoverCard>
        ))}
      </div>
    </div>
  );
}
