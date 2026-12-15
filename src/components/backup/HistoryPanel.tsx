import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import {
  ChevronDown,
  CloudOff,
  Copy,
  FileCheck2,
  FileJson,
  History,
  Info,
  Loader2,
  Pencil,
  RotateCcw,
  Undo2,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ToastAction } from '@/components/ui/toast';
import { useToast } from '@/hooks/use-toast';
import { getAutosaveStatus, subscribeAutosaveStatus } from '@/lib/autosave';
import {
  describeChanges,
  describeTime,
  historyAvailable,
  loadEntryData,
  listHistory,
  restoreEntry,
  type HistoryEntry,
} from '@/lib/history';
import { HistoryTree } from '@/components/backup/HistoryTree';
import { entryCode, type GraphNode } from '@/lib/historyGraph';
import { diffBackups, type DiffSection } from '@/lib/historyDiff';
import { cn } from '@/lib/utils';

// Folded away until asked for, so the list stays the first thing you see
function HowItWorks() {
  return (
    <details
      className="group mx-5 mb-3 shrink-0 rounded-xl border border-border/60 bg-card/60 text-sm"
      data-testid="history-help"
    >
      <summary className="flex items-center gap-2 px-3.5 py-2.5 cursor-pointer select-none list-none font-medium touch-manipulation [&::-webkit-details-marker]:hidden">
        <Info className="w-4 h-4 text-brand" />
        How does this work?
        <ChevronDown className="w-4 h-4 ml-auto text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="max-h-[40vh] overflow-y-auto px-3.5 pb-3 space-y-3 text-muted-foreground">
        <section>
          <h3 className="font-semibold text-foreground">Changes</h3>
          <ul className="list-disc pl-4 mt-1 space-y-1">
            <li>Clarity saves a full copy a moment after you stop making changes.</li>
            <li>
              <b>Go back</b> brings an older copy back. You can undo that too.
            </li>
            <li>
              <b>Undo</b> goes back one step. Press it again to get your change back.
            </li>
            <li>We keep your last 10 changes, and one a day for 30 days.</li>
          </ul>
        </section>
        <section>
          <h3 className="font-semibold text-foreground">Saved files</h3>
          <ul className="list-disc pl-4 mt-1 space-y-1">
            <li>
              Copies you <b>Export</b> into the <b>imports</b> folder show up here. Clarity never deletes them.
            </li>
            <li>
              <b>Open</b> replaces everything you have now. It does not mix the two. You can undo it.
            </li>
          </ul>
        </section>
      </div>
    </details>
  );
}

/**
 * History flyout: a simple list of "what happened", newest first, with one
 * button to go back. Kept deliberately plain: short words, big targets.
 */

const fullTime = (iso: string) =>
  new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

// "clarity_defaults_2026-12-07_09-54-59.json" -> "Defaults"
function friendlyName(fileName: string) {
  const m = /^clarity_(.+?)_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.json$/i.exec(fileName);
  const base = (m ? m[1] : fileName.replace(/\.json$/i, '')).replace(/[_-]+/g, ' ').trim();
  return base.charAt(0).toUpperCase() + base.slice(1);
}

// Most files are called "Backup", so the date and time make each one tell apart
const fileTitle = (f: HistoryEntry) => `${friendlyName(f.name)} · ${fullTime(f.timestamp)}`;

function storyOf(entry: HistoryEntry) {
  switch (entry.reason) {
    case 'import':
      return { icon: Upload, text: 'You opened a file', tone: 'text-brand-2 bg-brand-2/15' };
    case 'restore':
      return { icon: RotateCcw, text: 'You went back', tone: 'text-status-in-progress bg-status-in-progress/15' };
    default:
      return { icon: Pencil, text: 'You made changes', tone: 'text-brand bg-brand/15' };
  }
}

// Every change between a copy and the one before it, like a git diff
function DiffView({ entry, previous }: { entry: HistoryEntry; previous?: HistoryEntry }) {
  const [state, setState] = useState<{ sections: DiffSection[] } | { error: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setState(null);
    if (!previous) return;
    Promise.all([loadEntryData(previous), loadEntryData(entry)])
      .then(([before, after]) => !cancelled && setState({ sections: diffBackups(before, after) }))
      .catch((e) => !cancelled && setState({ error: e instanceof Error ? e.message : 'Could not compare' }));
    return () => {
      cancelled = true;
    };
  }, [entry, previous]);

  if (!previous) return null;
  if (!state) return <p className="text-sm text-muted-foreground">Comparing…</p>;
  if ('error' in state) return <p className="text-sm text-destructive">{state.error}</p>;
  if (state.sections.length === 0) {
    return <p className="text-sm text-muted-foreground">Nothing you can see changed (only small settings).</p>;
  }
  return (
    <div className="max-h-[50vh] overflow-y-auto space-y-3 rounded-lg border border-border/60 bg-card/60 p-2 font-mono text-xs" data-testid="history-diff">
      {state.sections.map((section) => (
        <section key={section.title}>
          <h3 className="px-1 pb-1 font-sans text-xs font-semibold text-muted-foreground">{section.title}</h3>
          {section.lines.map((line, i) => (
            <div
              key={i}
              className={cn(
                'flex gap-2 rounded px-1.5 py-0.5 whitespace-pre-wrap break-words',
                line.sign === '+' && 'bg-status-done/15 text-foreground',
                line.sign === '-' && 'bg-destructive/15 text-foreground'
              )}
              data-sign={line.sign}
            >
              <span aria-hidden="true" className={cn('shrink-0 font-bold', line.sign === '+' ? 'text-status-done' : 'text-destructive')}>
                {line.sign}
              </span>
              <span className="min-w-0">{line.text}</span>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

// Short code in front of each item: C-… for a change, F-… for a saved file
function CodeTag({ code }: { code: string }) {
  return (
    <span
      className={cn(
        'mr-2 align-middle font-mono text-[11px] font-semibold rounded px-1.5 py-0.5',
        code.startsWith('F') ? 'bg-brand-2/15 text-brand-2' : 'bg-brand/15 text-brand'
      )}
      data-testid="history-code"
    >
      {code}
    </span>
  );
}

type Pending = { entry: HistoryEntry; kind: 'undo' | 'version' | 'file' };

export function HistoryPanel() {
  const { toast } = useToast();
  const available = historyAvailable();
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [versions, setVersions] = useState<HistoryEntry[]>([]);
  const [files, setFiles] = useState<HistoryEntry[]>([]);
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState('changes');
  const [flash, setFlash] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ entry: HistoryEntry; previous?: HistoryEntry } | null>(null);

  const status = useSyncExternalStore(subscribeAutosaveStatus, getAutosaveStatus);
  const savedAt = status.state === 'saved' ? status.savedAt : undefined;

  const refresh = useCallback(async () => {
    if (!available) return null;
    try {
      const result = await listHistory();
      if (!result.ok) throw new Error(result.error || 'Could not load history');
      setVersions(result.versions ?? []);
      setFiles(result.imports ?? []);
      setError(null);
      return result;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load history');
      return null;
    } finally {
      setLoaded(true);
    }
  }, [available]);

  // Load when opened, and again after each autosave while open
  useEffect(() => {
    if (open) void refresh();
  }, [open, savedAt, refresh]);

  const goBack = useCallback(
    async (entry: HistoryEntry, offerUndo = true) => {
      setBusy(true);
      const result = await restoreEntry(entry);
      setBusy(false);
      if (!result.success) {
        toast({ title: 'That didn’t work', description: result.message, variant: 'destructive' });
        return;
      }
      const latest = await refresh();
      // What you had a moment ago is now second in the list
      const before = latest?.versions?.[1];
      toast({
        title: entry.folder === 'imports' ? 'File opened' : 'Done! You went back.',
        description: offerUndo && before ? 'Changed your mind? Press Undo.' : undefined,
        action:
          offerUndo && before ? (
            <ToastAction altText="Undo" onClick={() => void goBack(before, false)}>
              Undo
            </ToastAction>
          ) : undefined,
      });
    },
    [refresh, toast]
  );

  const confirm = async () => {
    if (!pending) return;
    const { entry } = pending;
    setPending(null);
    await goBack(entry);
  };

  const previous = versions[1];

  // Tree click: open the item's tab, scroll to it and light it up for a moment
  const showItem = useCallback((node: GraphNode) => {
    setTab(node.kind === 'change' ? 'changes' : 'files');
    setFlash(node.code);
    window.setTimeout(() => {
      document
        .getElementById(`history-item-${node.code}`)
        ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 60);
    window.setTimeout(() => setFlash((f) => (f === node.code ? null : f)), 2200);
  }, []);

  // Saved files and changes with the same data are the same moment: link them
  const links = useMemo(() => {
    const filesByPrint = new Map<string, HistoryEntry[]>();
    for (const f of files) {
      if (f.fingerprint) filesByPrint.set(f.fingerprint, [...(filesByPrint.get(f.fingerprint) ?? []), f]);
    }
    const versionByPrint = new Map<string, HistoryEntry>();
    for (const v of versions) {
      // newest wins when several versions hold the same data
      if (v.fingerprint && !versionByPrint.has(v.fingerprint)) versionByPrint.set(v.fingerprint, v);
    }
    return { filesByPrint, versionByPrint };
  }, [files, versions]);

  const filesFor = (v: HistoryEntry) => (v.fingerprint ? links.filesByPrint.get(v.fingerprint) ?? [] : []);
  const versionFor = (f: HistoryEntry) => (f.fingerprint ? links.versionByPrint.get(f.fingerprint) : undefined);

  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 h-9 sm:h-8 px-3 touch-manipulation"
            data-testid="history-button"
            title="History: see changes and go back"
          >
            <History className="h-4 w-4" />
            <span className="hidden md:inline">History</span>
          </Button>
        </SheetTrigger>

        <SheetContent
          side="right"
          className="w-full sm:max-w-md p-0 flex flex-col gap-0 bg-background/95 backdrop-blur-xl"
          data-testid="history-panel"
        >
          <SheetHeader className="px-5 pt-5 pb-4 text-left space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="grid place-items-center w-9 h-9 rounded-xl bg-brand-gradient text-brand-foreground shadow-[0_6px_16px_-8px_hsl(var(--brand)/0.8)]">
                <History className="w-5 h-5" />
              </span>
              <SheetTitle className="font-serif text-2xl font-medium">History</SheetTitle>
            </div>
            <SheetDescription className="text-sm">
              Everything you did, newest first. Made a mistake? Go back.
            </SheetDescription>
          </SheetHeader>

          {!available ? (
            <div className="flex-1 grid place-items-center px-8 text-center">
              <div className="space-y-2">
                <CloudOff className="w-9 h-9 mx-auto text-muted-foreground" />
                <p className="font-medium">History lives in the desktop app</p>
                <p className="text-sm text-muted-foreground">Here, press Export to save a copy.</p>
              </div>
            </div>
          ) : (
            <Tabs value={tab} onValueChange={setTab} className="flex-1 flex flex-col min-h-0">
              <HowItWorks />
              <TabsList className="mx-5 grid grid-cols-3 h-10">
                <TabsTrigger value="changes" className="h-8">
                  Changes
                </TabsTrigger>
                <TabsTrigger value="files" className="h-8">
                  Saved files
                </TabsTrigger>
                <TabsTrigger value="tree" className="h-8" data-testid="history-tree-tab">
                  Tree
                </TabsTrigger>
              </TabsList>

              {error && <p className="mx-5 mt-3 text-sm text-destructive">{error}</p>}

              <TabsContent value="changes" className="flex-1 min-h-0 overflow-y-auto px-5 pb-6 mt-4">
                {/* The one button most people need */}
                {previous && (
                  <Button
                    className="w-full h-14 mb-5 gap-3 justify-start px-4 text-base rounded-xl bg-brand-gradient text-brand-foreground hover:opacity-95 shadow-[0_8px_20px_-10px_hsl(var(--brand)/0.9)]"
                    disabled={busy}
                    onClick={() => setPending({ entry: previous, kind: 'undo' })}
                    data-testid="history-undo-last"
                  >
                    {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Undo2 className="w-5 h-5" />}
                    <span className="text-left leading-tight">
                      <span className="block font-semibold">Undo</span>
                      <span className="block text-xs opacity-85 font-normal">Go back one step</span>
                    </span>
                  </Button>
                )}

                {loaded && versions.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-10">
                    Nothing yet. Make a change and it shows up here.
                  </p>
                ) : (
                  <ol className="relative" data-testid="history-versions">
                    {versions.map((v, i) => {
                      const story = storyOf(v);
                      const Icon = story.icon;
                      const now = i === 0;
                      const changes = describeChanges(v.summary, versions[i + 1]?.summary).slice(0, 3);
                      const last = i === versions.length - 1;
                      const matched = filesFor(v);
                      return (
                        <li
                          key={v.id}
                          id={`history-item-${entryCode(v)}`}
                          className="stagger-item relative pl-11 pb-3"
                          style={{ '--i': i } as React.CSSProperties}
                          data-testid="history-version"
                        >
                          {/* timeline line + icon */}
                          {!last && (
                            <span aria-hidden="true" className="absolute left-[15px] top-9 bottom-0 w-0.5 rounded bg-border" />
                          )}
                          <span
                            aria-hidden="true"
                            className={cn(
                              'absolute left-0 top-1.5 grid place-items-center w-8 h-8 rounded-full ring-4 ring-background',
                              now ? 'bg-brand-gradient text-brand-foreground' : story.tone
                            )}
                          >
                            <Icon className="w-4 h-4" />
                          </span>

                          <div
                            className={cn(
                              'flex items-center gap-3 rounded-xl border px-3.5 py-3',
                              now ? 'border-brand/40 bg-brand/5' : 'border-border/60 bg-card/60',
                              matched.length > 0 && 'border-brand-2/60 bg-brand-2/10 ring-1 ring-brand-2/40',
                              flash === entryCode(v) && 'ring-2 ring-brand animate-pulse'
                            )}
                            data-matched={matched.length > 0 || undefined}
                          >
                            <button
                              type="button"
                              className="min-w-0 flex-1 text-left rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
                              onClick={() => setDetail({ entry: v, previous: versions[i + 1] })}
                              title="See all changes"
                              data-testid="history-version-open"
                            >
                              <span className="block font-medium leading-snug">
                                <CodeTag code={entryCode(v)} />
                                {story.text}
                              </span>
                              <span className="block text-sm text-muted-foreground" title={fullTime(v.timestamp)}>
                                {describeTime(v.timestamp)}
                              </span>
                              {(changes.length > 0 || v.exports.length > 0 || matched.length > 0) && (
                                <span className="flex flex-wrap gap-1.5 mt-2">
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
                                  {v.exports.length > 0 && (
                                    <span
                                      className="inline-flex items-center gap-1 text-xs rounded-full px-2 py-0.5 bg-brand-2/10 text-brand-2"
                                      title={v.exports.map(fullTime).join('\n')}
                                    >
                                      <Copy className="w-3 h-3" />
                                      Copy saved
                                    </span>
                                  )}
                                  {matched.length > 0 && (
                                    <span
                                      className="inline-flex items-center gap-1 text-xs font-medium rounded-full px-2 py-0.5 bg-brand-2 text-white"
                                      title={matched.map(fileTitle).join('\n')}
                                    >
                                      <FileCheck2 className="w-3 h-3" />
                                      {matched.length === 1 ? 'Matches a saved file' : `Matches ${matched.length} saved files`}
                                    </span>
                                  )}
                                </span>
                              )}
                            </button>
                            {now ? (
                              <span className="shrink-0 text-xs font-semibold text-brand bg-brand/10 rounded-full px-2.5 py-1">
                                Now
                              </span>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={busy || !v.valid}
                                className="shrink-0 h-9 px-3 gap-1.5 hover:text-brand hover:border-brand/40"
                                onClick={() => setPending({ entry: v, kind: 'version' })}
                              >
                                <RotateCcw className="w-4 h-4" />
                                Go back
                              </Button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}

                {versions.length > 0 && (
                  <p className="text-xs text-muted-foreground text-center mt-3">
                    We keep your last 10 changes, and one a day for 30 days.
                  </p>
                )}
              </TabsContent>

              <TabsContent value="files" className="flex-1 min-h-0 overflow-y-auto px-5 pb-6 mt-4">
                {loaded && files.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-10">
                    No saved files yet. Press Export to save one.
                  </p>
                ) : (
                  <ul className="space-y-2.5" data-testid="history-files">
                    {files.map((f, i) => {
                      const match = versionFor(f);
                      return (
                      <li
                        key={f.id}
                        id={`history-item-${entryCode(f)}`}
                        className={cn(
                          'stagger-item flex items-center gap-3 rounded-xl border px-3.5 py-3',
                          match ? 'border-brand-2/60 bg-brand-2/10 ring-1 ring-brand-2/40' : 'border-border/60 bg-card/60',
                          flash === entryCode(f) && 'ring-2 ring-brand animate-pulse'
                        )}
                        style={{ '--i': i } as React.CSSProperties}
                      >
                        <span className="grid place-items-center w-8 h-8 rounded-full bg-brand-2/15 text-brand-2 shrink-0">
                          <FileJson className="w-4 h-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium truncate" title={f.name}>
                            <CodeTag code={entryCode(f)} />
                            {friendlyName(f.name)}
                          </p>
                          <p className="text-sm text-muted-foreground truncate" title={`${f.name} · ${describeTime(f.timestamp)}`}>
                            {f.valid ? fullTime(f.timestamp) : 'Can’t open this file'}
                          </p>
                          {match && (
                            <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-brand-2">
                              <FileCheck2 className="w-3 h-3" />
                              Same as {entryCode(match)} · {describeTime(match.timestamp)}
                            </p>
                          )}
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busy || !f.valid}
                          className="shrink-0 h-9 px-3 gap-1.5 hover:text-brand hover:border-brand/40"
                          onClick={() => setPending({ entry: f, kind: 'file' })}
                        >
                          <Upload className="w-4 h-4" />
                          Open
                        </Button>
                      </li>
                      );
                    })}
                  </ul>
                )}
              </TabsContent>

              <TabsContent value="tree" className="flex-1 min-h-0 overflow-y-auto px-5 pb-6 mt-4">
                {loaded && versions.length + files.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-10">Nothing yet. Make a change and it shows up here.</p>
                ) : (
                  <HistoryTree versions={versions} files={files} onOpen={showItem} />
                )}
              </TabsContent>
            </Tabs>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={detail !== null} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="sm:max-w-xl" data-testid="history-detail">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle className="font-serif text-xl font-medium">
                  <CodeTag code={entryCode(detail.entry)} />
                  {storyOf(detail.entry).text}
                </DialogTitle>
                <DialogDescription>{fullTime(detail.entry.timestamp)}</DialogDescription>
              </DialogHeader>
              <DiffView entry={detail.entry} previous={detail.previous} />
              {!detail.previous && (
                <p className="text-xs text-muted-foreground">This is the oldest copy we have, so there is nothing to compare it to.</p>
              )}
              {filesFor(detail.entry).length > 0 && (
                <div className="rounded-lg bg-brand-2/10 px-3 py-2 text-sm">
                  <p className="font-medium text-brand-2 inline-flex items-center gap-1.5">
                    <FileCheck2 className="w-4 h-4" />
                    Saved as a file
                  </p>
                  <ul className="mt-1 text-muted-foreground">
                    {filesFor(detail.entry).map((f) => (
                      <li key={f.id}>
                        {entryCode(f)} · {fileTitle(f)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={pending !== null} onOpenChange={(o) => !o && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pending?.kind === 'file'
                ? 'Open this file?'
                : pending?.kind === 'undo'
                  ? 'Undo your last change?'
                  : `Go back to ${pending ? describeTime(pending.entry.timestamp) : ''}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pending?.kind === 'file'
                ? 'It will replace what you have now. Don’t worry, you can undo it.'
                : 'Your things will look like they did before. Don’t worry, you can undo it.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void confirm()} data-testid="history-confirm">
              {pending?.kind === 'file' ? 'Yes, open it' : pending?.kind === 'undo' ? 'Yes, undo' : 'Yes, go back'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
