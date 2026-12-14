import { PanelRightOpen } from 'lucide-react';
import { ColorDot } from '@/components/ui/ColorPicker';
import { StatusBadge, ImportanceBadge } from '@/components/ui/ExecutionBadges';
import { Button } from '@/components/ui/button';
import { formatCompletion } from '@/lib/carryover';
import { cn } from '@/lib/utils';

interface WaveTaskTileProps {
  title: string;
  categoryName: string;
  color: string;
  status: Parameters<typeof StatusBadge>[0]['status'];
  importance: Parameters<typeof ImportanceBadge>[0]['importance'];
  completion: number;
  readonly?: boolean;
  onOpen: () => void;
}

/** A task of the wave as a compact tile. Open shows the full item in a side panel. */
export function WaveTaskTile({ title, categoryName, color, status, importance, completion, readonly, onOpen }: WaveTaskTileProps) {
  const pct = Math.round(Math.min(1, Math.max(0, completion || 0)) * 100);
  return (
    <div
      data-testid="wave-task-tile"
      className={cn(
        'flex h-full flex-col rounded-lg border bg-card p-3 shadow-sm',
        readonly ? 'border-border/50 opacity-80' : 'border-border'
      )}
    >
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
        <ColorDot color={color} />
        <span className="truncate">{categoryName}</span>
      </div>
      <h4 className="mt-1 font-sans text-sm font-medium leading-snug break-words" data-testid="wave-task-tile-title">
        {title}
      </h4>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <StatusBadge status={status} readonly />
        <ImportanceBadge importance={importance} readonly />
      </div>
      <div className="mt-auto pt-3">
        <div className="mb-1 flex items-baseline justify-between text-[11px] text-muted-foreground">
          <span>Progress</span>
          <span className="tabular-nums">{formatCompletion(completion)}</span>
        </div>
        <div
          role="progressbar"
          aria-label="Progress"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-1.5 overflow-hidden rounded-full bg-secondary"
        >
          <div className="h-full rounded-full bg-brand-gradient transition-[width] duration-500" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="mt-2 h-8 justify-between px-2 text-xs touch-manipulation"
        onClick={onOpen}
        aria-haspopup="dialog"
        aria-label={`Open ${title}`}
        data-testid="wave-task-tile-toggle"
      >
        Open
        <PanelRightOpen className="w-4 h-4" />
      </Button>
    </div>
  );
}
