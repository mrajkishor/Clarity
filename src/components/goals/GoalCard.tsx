import { lazy, Suspense, useEffect, useState } from 'react';
import { Pencil, Trash2, Type, PenTool } from 'lucide-react';
import { Goal } from '@/types/productivity';
import { useProductivity } from '@/store/productivityStore';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { Button } from '@/components/ui/button';
import { DeleteConfirmDialog } from '@/components/ui/DeleteConfirmDialog';
import { EditableText } from '@/components/ui/EditableText';
import { cn } from '@/lib/utils';

// Loaded only when a drawing is first shown
const GoalDrawing = lazy(() => import('./GoalDrawing'));

type GoalView = 'text' | 'draw';
const VIEW_KEY = 'clarity-goal-view';
const VIEWS: { value: GoalView; label: string; Icon: typeof Type }[] = [
  { value: 'text', label: 'Text', Icon: Type },
  { value: 'draw', label: 'Draw', Icon: PenTool },
];

interface GoalCardProps {
  goal: Goal;
  /** Position in the list, shown as "Goal 1" */
  number: number;
}

// First line of the goal as its name; empty goals get a default
function goalName(html: string) {
  const text = html
    .replace(/<\/(p|div|li|h[1-6])>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .split('\n')
    .map((l) => l.trim())
    .find(Boolean);
  return text ? (text.length > 60 ? `${text.slice(0, 59)}…` : text) : 'Untitled goal';
}

export function GoalCard({ goal, number }: GoalCardProps) {
  const { dispatch } = useProductivity();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Text or drawing; remembered per goal for the session
  const [view, setView] = useState<GoalView>(() => {
    const saved = sessionStorage.getItem(`${VIEW_KEY}:${goal.id}`);
    return saved === 'draw' ? 'draw' : 'text';
  });
  useEffect(() => {
    sessionStorage.setItem(`${VIEW_KEY}:${goal.id}`, view);
  }, [view, goal.id]);

  const handleDelete = () => {
    dispatch({ type: 'DELETE_GOAL', payload: { id: goal.id } });
    setShowDeleteConfirm(false);
  };

  return (
    <>
      <div className="group relative overflow-clip bg-card/90 border border-border/80 rounded-xl p-4 sm:p-4 shadow-sm card-lift" data-testid="goal-card">
        <span aria-hidden="true" className="absolute left-0 top-4 bottom-4 w-[3px] rounded-r-full bg-brand-gradient opacity-60 group-hover:opacity-100 transition-opacity" />

        <div className="mb-2 flex items-baseline gap-2 min-w-0" data-testid="goal-title">
          <span className="shrink-0 rounded-md bg-brand/10 px-2 py-0.5 text-xs font-semibold text-brand tabular-nums">
            Goal {number}
          </span>
          <EditableText
            value={goal.name ?? ''}
            onChange={(name) => dispatch({ type: 'UPDATE_GOAL_NAME', payload: { id: goal.id, name } })}
            placeholder={goalName(goal.content)}
            className="min-w-0 truncate font-medium not-italic text-foreground/80"
          />
          <Pencil aria-hidden="true" className="w-3.5 h-3.5 shrink-0 self-center text-muted-foreground/60" />
        </div>

        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border border-border bg-card/80 p-0.5" role="group" aria-label="Goal editor">
            {VIEWS.map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setView(value)}
                aria-pressed={view === value}
                data-testid={`goal-view-${value}`}
                className={cn(
                  'inline-flex items-center gap-1.5 h-8 sm:h-7 px-2.5 rounded-md text-xs sm:text-sm font-medium transition-colors touch-manipulation',
                  view === value ? 'bg-brand text-brand-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Icon className="w-4 h-4" />
                {label}
                {value === 'draw' && goal.drawing && (
                  <span className="w-1.5 h-1.5 rounded-full bg-current" data-testid="goal-has-drawing" aria-label="has a drawing" />
                )}
              </button>
            ))}
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 sm:h-8 sm:w-8 flex-shrink-0 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive hover:bg-destructive/10 touch-manipulation rounded-lg"
            onClick={() => setShowDeleteConfirm(true)}
            aria-label="Delete goal"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>

        <div>
          {view === 'text' && (
            <div className="min-w-0" data-testid="goal-text">
              <RichTextEditor
                value={goal.content}
                onChange={(content) =>
                  dispatch({
                    type: 'UPDATE_GOAL',
                    payload: { id: goal.id, content },
                  })
                }
                placeholder="Write your goal here... Use headings, lists, and formatting to express your vision."
                minHeight="120px"
              />
            </div>
          )}
          {view === 'draw' && (
            <div className="min-w-0">
              <Suspense fallback={<div className="h-[420px] rounded-md border border-input animate-pulse" />}>
                <GoalDrawing
                  value={goal.drawing}
                  onChange={(drawing) =>
                    dispatch({ type: 'UPDATE_GOAL_DRAWING', payload: { id: goal.id, drawing } })
                  }
                />
              </Suspense>
            </div>
          )}
        </div>
      </div>

      <DeleteConfirmDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        onConfirm={handleDelete}
        title="Delete Goal"
        description="Are you sure? This action cannot be undone."
      />
    </>
  );
}
