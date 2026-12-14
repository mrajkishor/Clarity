import { useEffect, useState } from 'react';
import { Trash2, Calendar, Lock, Unlock, LayoutGrid, List } from 'lucide-react';
import { Wave } from '@/types/productivity';
import { useProductivity, validateWaveDates } from '@/store/productivityStore';
import { computeWaveStatus } from '@/store/productivityStore';
import { TreeNode } from '@/components/ui/TreeNode';
import { EditableText } from '@/components/ui/EditableText';
import { EditableRichText } from './EditableRichText';
import { WaveTaskTile } from './WaveTaskTile';
import { WaveSubCategoryRef } from './WaveSubCategoryRef';
import { WaveSubCategorySnapshot } from './WaveSubCategorySnapshot';
import { SubCategorySelector } from './SubCategorySelector';
import { WaveTimeline } from './WaveTimeline';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DeleteConfirmDialog } from '@/components/ui/DeleteConfirmDialog';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

type TaskView = 'list' | 'tiles';
const TASK_VIEW_KEY = 'clarity-wave-items-view'; // one entry per wave
const TASK_VIEWS: { value: TaskView; label: string; Icon: typeof List }[] = [
  { value: 'list', label: 'List', Icon: List },
  { value: 'tiles', label: 'Tiles', Icon: LayoutGrid },
];

const plainText = (html: string) => new DOMParser().parseFromString(html, 'text/html').body.textContent || '';

interface WaveItemProps {
  wave: Wave;
}

const statusColors = {
  'planned': 'bg-muted text-muted-foreground',
  'in-progress': 'bg-status-in-progress/20 text-status-in-progress',
  'completed': 'bg-status-done/20 text-status-done',
};

const statusLabels = {
  'planned': 'Planned',
  'in-progress': 'In Progress',
  'completed': 'Completed',
};

export function WaveItem({ wave }: WaveItemProps) {
  const { state, dispatch, getSubCategory, getCategory } = useProductivity();
  const { toast } = useToast();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const status = computeWaveStatus(wave);
  // A date change waiting for the user to agree to reopen a completed wave
  const [pendingReopen, setPendingReopen] = useState<Partial<Wave> | null>(null);

  // How the tasks of this wave are laid out; remembered for the session
  const [taskView, setTaskView] = useState<TaskView>(() => {
    try {
      const saved = sessionStorage.getItem(`${TASK_VIEW_KEY}:${wave.id}`);
      return saved === 'tiles' ? 'tiles' : 'list';
    } catch {
      return 'list';
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem(`${TASK_VIEW_KEY}:${wave.id}`, taskView);
    } catch {
      /* keep it in memory only */
    }
  }, [taskView, wave.id]);
  // The task whose tile was opened; its full item shows in a side panel
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const openRef = wave.dataMode === 'reference' ? wave.subCategoryRefs.find((r) => r.subCategoryId === openTaskId) : undefined;
  const openSnapshot = wave.dataMode === 'snapshot' ? wave.subCategorySnapshots.find((s) => s.id === openTaskId) : undefined;
  const openSub = openRef ? getSubCategory(openRef.categoryId, openRef.subCategoryId) : undefined;
  // Empty when the open task was removed, which closes the panel
  const openTitle = openSub ? plainText(openSub.title) : openSnapshot ? plainText(openSnapshot.title) : null;

  const handleUpdateDates = (field: 'startDate' | 'endDate', value: string) => {
    if (!value) return; // the date picker was cleared; keep the old date
    const updates: Partial<Wave> = { [field]: value };

    // When the start moves, keep the range valid instead of failing on a
    // half-edited range: keep the wave's length if that fits, otherwise end it
    // the day before the next wave starts (e.g. today to Dec 14 before a Dec 15 wave).
    if (field === 'startDate') {
      const day = (iso: string) => {
        const [y, m, d] = iso.split('-').map(Number);
        return Date.UTC(y, m - 1, d);
      };
      const iso = (ms: number) => new Date(ms).toISOString().split('T')[0];
      const others = state.waves.filter((w) => w.id !== wave.id);
      const fits = (start: string, end: string) => validateWaveDates(others, start, end).valid;

      if (value > wave.endDate || !fits(value, wave.endDate)) {
        const length = Math.max(0, (day(wave.endDate) - day(wave.startDate)) / 86400000);
        const sameLength = iso(day(value) + length * 86400000);
        const nextStart = others.map((w) => w.startDate).filter((d) => d > value).sort()[0];
        const beforeNext = nextStart ? iso(day(nextStart) - 86400000) : undefined;

        if (fits(value, sameLength)) updates.endDate = sameLength;
        else if (beforeNext && beforeNext >= value && fits(value, beforeNext)) updates.endDate = beforeNext;
      }
    }

    const next = { ...wave, ...updates };
    const others = state.waves.filter((w) => w.id !== wave.id);
    if (
      status === 'completed' &&
      wave.dataMode === 'snapshot' &&
      computeWaveStatus(next) !== 'completed' &&
      validateWaveDates(others, next.startDate, next.endDate).valid
    ) {
      setPendingReopen(updates);
      return;
    }

    applyDates(updates);
  };

  const applyDates = (updates: Partial<Wave>) => {
    const result = dispatch({
      type: 'UPDATE_WAVE',
      payload: { id: wave.id, updates },
    }) as { success: boolean; error?: string } | undefined;

    if (result && !result.success && result.error) {
      toast({
        variant: 'destructive',
        title: 'Invalid date range',
        description: result.error,
      });
    }
  };

  const handleDelete = () => {
    dispatch({ type: 'DELETE_WAVE', payload: { id: wave.id } });
    setShowDeleteConfirm(false);
  };

  const isEditable = status === 'in-progress';

  return (
    <div
      data-testid="wave-item"
      className={cn(
        'group/card relative overflow-hidden bg-card/85 border rounded-xl p-1 shadow-sm card-lift',
        status === 'in-progress' ? 'border-brand/30' : 'border-border/70'
      )}
    >
      {/* Live waves get a brand stripe */}
      <span
        aria-hidden="true"
        className={cn(
          'absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full transition-opacity',
          status === 'in-progress' ? 'bg-brand-gradient' : 'bg-border'
        )}
      />
      <TreeNode
        level={0}
        isExpanded={wave.isExpanded}
        hasChildren={true}
        onToggle={() => dispatch({ type: 'TOGGLE_WAVE', payload: { id: wave.id } })}
        header={
          <div className="space-y-1">
          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 flex-wrap">
            <h3 className="text-base sm:text-lg font-serif font-medium">
              <span data-testid="wave-name">
                <EditableText
                  value={wave.name}
                  onChange={(name) =>
                    dispatch({
                      type: 'UPDATE_WAVE',
                      payload: { id: wave.id, updates: { name } },
                    })
                  }
                  placeholder="Wave name..."
                />
              </span>
            </h3>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="outline" className={cn('text-[10px] sm:text-xs', statusColors[status])}>
                {statusLabels[status]}
              </Badge>
              <div className="flex items-center gap-1 text-[10px] sm:text-xs text-muted-foreground">
                {isEditable ? (
                  <Unlock className="w-3 h-3" />
                ) : (
                  <Lock className="w-3 h-3" />
                )}
                <span>{wave.dataMode === 'reference' ? 'Live' : 'Snapshot'}</span>
              </div>
              <span className="text-[10px] sm:text-xs text-muted-foreground bg-secondary px-1.5 sm:px-2 py-0.5 rounded-full">
                {wave.dataMode === 'reference' 
                  ? wave.subCategoryRefs.length 
                  : wave.subCategorySnapshots.length} tasks
              </span>
            </div>
          </div>
          <WaveTimeline wave={wave} />
          </div>
        }
        actions={
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 sm:h-7 sm:w-7 text-muted-foreground hover:text-destructive touch-manipulation"
            onClick={() => setShowDeleteConfirm(true)}
            aria-label="Delete wave"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        }
      >
        <div className="ml-4 sm:ml-8 mt-3 space-y-3 sm:space-y-4 animate-fade-in">
          {/* Date range */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center gap-2 sm:gap-4 p-2.5 sm:p-3 bg-secondary/30 rounded-lg">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Calendar className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              <span className="text-xs sm:text-sm text-muted-foreground w-9 sm:w-auto">Start:</span>
              <Input
                type="date"
                value={wave.startDate}
                onChange={(e) => handleUpdateDates('startDate', e.target.value)}
                className="h-8 flex-1 sm:flex-none sm:w-auto text-sm"
                data-testid="wave-start-date"
              />
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto pl-6 sm:pl-0">
              <span className="text-xs sm:text-sm text-muted-foreground w-9 sm:w-auto">End:</span>
              <Input
                type="date"
                value={wave.endDate}
                onChange={(e) => handleUpdateDates('endDate', e.target.value)}
                className="h-8 flex-1 sm:flex-none sm:w-auto text-sm"
                data-testid="wave-end-date"
              />
            </div>
          </div>

          {/* Wave metadata - stack on mobile */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="bg-secondary/30 rounded-lg p-2.5 sm:p-3">
              <EditableRichText
                label="Major Goals"
                testId="wave-major-goals"
                value={wave.majorGoals}
                onChange={(majorGoals) =>
                  dispatch({
                    type: 'UPDATE_WAVE',
                    payload: { id: wave.id, updates: { majorGoals } },
                  })
                }
                placeholder="What do you want to achieve this wave?"
                minHeight="80px"
              />
            </div>

            <div className="bg-secondary/30 rounded-lg p-2.5 sm:p-3">
              <EditableRichText
                label="Retrospective"
                testId="wave-retrospective"
                value={wave.retrospective}
                onChange={(retrospective) =>
                  dispatch({
                    type: 'UPDATE_WAVE',
                    payload: { id: wave.id, updates: { retrospective } },
                  })
                }
                placeholder="Reflect on what worked and what didn't..."
                minHeight="80px"
              />
            </div>
          </div>

          {/* Sub-categories */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <h4 className="text-xs sm:text-sm font-medium text-muted-foreground">
                Focus Tasks
                {!isEditable && (
                  <span className="ml-2 text-[10px] sm:text-xs opacity-70">
                    (Readonly - {status === 'planned' ? 'wave not started' : 'wave completed'})
                  </span>
                )}
              </h4>
              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="inline-flex shrink-0 rounded-lg border border-border bg-card/80 p-0.5"
                  role="group"
                  aria-label="Task layout"
                >
                  {TASK_VIEWS.map(({ value, label, Icon }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setTaskView(value)}
                      aria-pressed={taskView === value}
                      data-testid={`task-view-${value}`}
                      className={cn(
                        'inline-flex items-center gap-1.5 h-8 sm:h-7 px-2.5 rounded-md text-xs sm:text-sm font-medium transition-colors touch-manipulation',
                        taskView === value ? 'bg-brand text-brand-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      <Icon className="w-4 h-4" />
                      {label}
                    </button>
                  ))}
                </div>
                {isEditable && (
                  <SubCategorySelector
                    waveId={wave.id}
                    existingRefs={wave.subCategoryRefs.map((r) => r.subCategoryId)}
                  />
                )}
              </div>
            </div>

            {wave.dataMode === 'reference' ? (
              // In-progress wave: live references
              wave.subCategoryRefs.length === 0 ? (
                <div className="text-center py-4 sm:py-6 text-xs sm:text-sm text-muted-foreground border border-dashed border-border rounded-lg">
                  No tasks added yet. Select tasks from Task Manager.
                </div>
              ) : (
                <div
                  className={cn('grid gap-2 sm:gap-3', taskView === 'tiles' && 'sm:grid-cols-2 xl:grid-cols-3')}
                  data-testid="wave-tasks"
                  data-view={taskView}
                >
                  {wave.subCategoryRefs.map((ref) => {
                    const sub = getSubCategory(ref.categoryId, ref.subCategoryId);
                    const cat = getCategory(ref.categoryId);
                    const full = (
                      <WaveSubCategoryRef key={ref.subCategoryId} waveId={wave.id} reference={ref} />
                    );
                    if (taskView === 'list' || !sub || !cat) return full;
                    return (
                      <WaveTaskTile
                        key={ref.subCategoryId}
                        title={plainText(sub.title)}
                        categoryName={plainText(cat.name)}
                        color={cat.color}
                        status={sub.status}
                        importance={sub.importance}
                        completion={sub.completion}
                        onOpen={() => setOpenTaskId(ref.subCategoryId)}
                      />
                    );
                  })}
                </div>
              )
            ) : (
              // Planned/Completed wave: snapshots
              wave.subCategorySnapshots.length === 0 ? (
                <div className="text-center py-4 sm:py-6 text-xs sm:text-sm text-muted-foreground border border-dashed border-border rounded-lg">
                  No tasks in this wave.
                </div>
              ) : (
                <div
                  className={cn('grid gap-2 sm:gap-3', taskView === 'tiles' && 'sm:grid-cols-2 xl:grid-cols-3')}
                  data-testid="wave-tasks"
                  data-view={taskView}
                >
                  {wave.subCategorySnapshots.map((snapshot) => {
                    const full = <WaveSubCategorySnapshot key={snapshot.id} snapshot={snapshot} />;
                    if (taskView === 'list') return full;
                    return (
                      <WaveTaskTile
                        key={snapshot.id}
                        title={plainText(snapshot.title)}
                        categoryName={plainText(snapshot.categoryName)}
                        color={snapshot.categoryColor}
                        status={snapshot.status}
                        importance={snapshot.importance}
                        completion={snapshot.completion}
                        readonly
                        onOpen={() => setOpenTaskId(snapshot.id)}
                      />
                    );
                  })}
                </div>
              )
            )}
          </div>
        </div>
      </TreeNode>

      <Sheet open={openTitle !== null} onOpenChange={(open) => !open && setOpenTaskId(null)}>
        <SheetContent
          side="right"
          className="flex w-full flex-col gap-0 p-0 sm:max-w-2xl"
          data-testid="wave-task-panel"
          // Keep focus on the panel itself, so opening it doesn't highlight a control
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus();
          }}
        >
          <SheetHeader className="space-y-0.5 border-b border-border px-4 py-3 pr-12 text-left sm:px-6">
            <SheetTitle className="font-serif text-lg font-medium break-words">{openTitle}</SheetTitle>
            <SheetDescription className="text-xs">{wave.name || 'Unnamed wave'}</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-6 text-base">
            {openRef && <WaveSubCategoryRef waveId={wave.id} reference={openRef} />}
            {openSnapshot && <WaveSubCategorySnapshot snapshot={openSnapshot} />}
          </div>
        </SheetContent>
      </Sheet>

      <DeleteConfirmDialog
        open={pendingReopen !== null}
        onOpenChange={(open) => !open && setPendingReopen(null)}
        onConfirm={() => {
          if (pendingReopen) applyDates(pendingReopen);
          setPendingReopen(null);
        }}
        title="Reopen this wave?"
        description="Its frozen record of the tasks will be replaced by the tasks as they are now."
        confirmLabel="Reopen"
      />

      <DeleteConfirmDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        onConfirm={handleDelete}
        title="Delete Wave"
        description="Are you sure? This action cannot be undone."
      />
    </div>
  );
}
