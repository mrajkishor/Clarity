import { useId } from 'react';
import { Wave } from '@/types/productivity';
import { useProductivityStore } from '@/store/productivityStore';
import { cn } from '@/lib/utils';

/**
 * The wave as a small burndown chart.
 *
 * - The dashed line is the ideal pace: every task done by the last day.
 * - The solid line is what is really left, day by day, up to today.
 * - A marker shows today. Above the dashed line means behind, below means ahead.
 * - Before the wave starts only the ideal line is drawn; after it ends the
 *   line stops on the last day.
 */

const DAY = 24 * 60 * 60 * 1000;

// "2026-12-07" as local midnight (new Date("2026-12-07") would be UTC)
function parseDay(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / DAY);
const shortDate = (d: Date) => d.toLocaleDateString([], { day: 'numeric', month: 'short' });
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const plainText = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export type WavePhase = 'waiting' | 'running' | 'finished';

/** One task of the wave */
export interface WaveTile {
  id: string;
  title: string;
  done: boolean;
  completedAt?: string;
}

export function getTimeline(wave: Pick<Wave, 'startDate' | 'endDate'>, now = new Date()) {
  const start = parseDay(wave.startDate);
  const end = parseDay(wave.endDate);
  const totalDays = Math.max(1, daysBetween(start, end) + 1); // both ends count
  const dayIndex = daysBetween(start, startOfDay(now)); // 0 on the first day

  let phase: WavePhase;
  let label: string;
  if (dayIndex < 0) {
    phase = 'waiting';
    label = `Starts in ${plural(-dayIndex, 'day')}`;
  } else if (dayIndex >= totalDays) {
    phase = 'finished';
    label = 'Finished!';
  } else {
    phase = 'running';
    const left = totalDays - dayIndex - 1;
    label = `Day ${dayIndex + 1} of ${totalDays} · ${left === 0 ? 'last day!' : `${plural(left, 'day')} left`}`;
  }
  return { start, end, totalDays, dayIndex, phase, label };
}

/** The wave's tasks: live tasks for the current wave, snapshots otherwise */
export function useWaveTiles(wave: Wave): WaveTile[] {
  const categories = useProductivityStore((s) => s.categories);
  if (wave.dataMode === 'snapshot') {
    return wave.subCategorySnapshots
      .filter((s) => s.status !== 'cancelled')
      .map((s) => ({ id: s.id, title: plainText(s.title), done: s.status === 'done', completedAt: s.completedAt }));
  }
  return wave.subCategoryRefs.flatMap((ref) => {
    const category = categories.find((c) => c.id === ref.categoryId);
    const sub = category?.subCategories.find((s) => s.id === ref.subCategoryId);
    if (!category || !sub || sub.status === 'cancelled') return [];
    return [{ id: sub.id, title: plainText(sub.title), done: sub.status === 'done', completedAt: sub.completedAt }];
  });
}

// Chart box, in SVG units; the SVG scales to the card's width
const W = 300;
const H = 96;
const PAD = { left: 22, right: 10, top: 12, bottom: 8 };

export function WaveTimeline({ wave, className }: { wave: Wave; className?: string }) {
  const gradient = useId();
  const t = getTimeline(wave);
  const tiles = useWaveTiles(wave);
  const total = tiles.length;
  const done = tiles.filter((x) => x.done).length;
  const left = total - done;

  // Day each finished task was done (before the wave counts as the first day)
  const doneDays = tiles
    .filter((x) => x.done)
    .map((x) => (x.completedAt ? clamp(daysBetween(t.start, startOfDay(new Date(x.completedAt))), 0, t.totalDays - 1) : 0));
  const remainingOn = (day: number) => total - doneDays.filter((d) => d <= day).length;

  const lastDay = t.totalDays - 1;
  const todayDay = t.phase === 'waiting' ? -1 : Math.min(t.dayIndex, lastDay);
  const idealOn = (day: number) => (lastDay === 0 ? 0 : total * (1 - day / lastDay));

  const x = (day: number) => PAD.left + (lastDay === 0 ? 0.5 : day / lastDay) * (W - PAD.left - PAD.right);
  const y = (n: number) => PAD.top + (1 - (total === 0 ? 0 : n / total)) * (H - PAD.top - PAD.bottom);

  const actual = Array.from({ length: todayDay + 1 }, (_, d) => ({ d, n: remainingOn(d) }));
  const line = actual.map((p, i) => `${i ? 'L' : 'M'}${x(p.d).toFixed(1)} ${y(p.n).toFixed(1)}`).join(' ');
  const area = actual.length
    ? `${line} L${x(todayDay).toFixed(1)} ${y(0).toFixed(1)} L${x(0).toFixed(1)} ${y(0).toFixed(1)} Z`
    : '';

  // Ahead or behind the ideal pace, in whole tasks
  let pace = '';
  let paceTone: 'good' | 'bad' | 'neutral' = 'neutral';
  if (total > 0 && t.phase === 'running') {
    const gap = Math.round(idealOn(todayDay) - remainingOn(todayDay)); // + means ahead
    if (left === 0) {
      pace = 'all done';
      paceTone = 'good';
    } else if (gap > 0) {
      pace = `${plural(gap, 'task')} ahead of pace`;
      paceTone = 'good';
    } else if (gap < 0) {
      pace = `${plural(-gap, 'task')} behind pace`;
      paceTone = 'bad';
    } else {
      pace = 'on pace';
    }
  } else if (total > 0 && t.phase === 'finished') {
    pace = left === 0 ? 'all tasks done' : `${plural(left, 'task')} not done`;
    paceTone = left === 0 ? 'good' : 'bad';
  }
  const status = total > 0 && t.phase !== 'finished' ? `${plural(left, 'task')} to do` : '';

  return (
    <div
      className={cn('w-full pt-2', className)}
      data-testid="wave-timeline"
      data-phase={t.phase}
      data-total={total}
      data-done={done}
      data-remaining={left}
      role="img"
      aria-label={`${shortDate(t.start)} to ${shortDate(t.end)}. ${t.label}${status ? `, ${status}` : ''}${pace ? `, ${pace}` : ''}`}
    >
      {total > 0 && (
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full h-auto" aria-hidden="true" data-testid="wave-burndown">
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--brand))" stopOpacity="0.28" />
              <stop offset="100%" stopColor="hsl(var(--brand))" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Grid: the top (all tasks) and the bottom (none left) */}
          {[total, 0].map((n) => (
            <g key={n}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(n)} y2={y(n)} stroke="hsl(var(--border))" strokeWidth="1" strokeDasharray={n ? '2 3' : undefined} />
              <text x={PAD.left - 5} y={y(n) + 3} textAnchor="end" fontSize="9" fill="hsl(var(--muted-foreground))">
                {n}
              </text>
            </g>
          ))}

          {/* Ideal pace */}
          <line
            x1={x(0)} y1={y(total)} x2={x(lastDay)} y2={y(0)}
            stroke="hsl(var(--muted-foreground))" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.7"
          />

          {/* What is really left */}
          {area && <path d={area} fill={`url(#${gradient})`} />}
          {line && (
            <path d={line} fill="none" stroke="hsl(var(--brand))" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          )}

          {/* Today */}
          {t.phase === 'running' && (
            <g data-testid="wave-today">
              <line x1={x(todayDay)} x2={x(todayDay)} y1={PAD.top - 4} y2={y(0)} stroke="hsl(var(--brand))" strokeWidth="1" strokeDasharray="2 3" opacity="0.6" />
              <circle cx={x(todayDay)} cy={y(remainingOn(todayDay))} r="4.5" fill="hsl(var(--brand))" stroke="hsl(var(--background))" strokeWidth="2" />
            </g>
          )}
        </svg>
      )}

      {/* Dates under the chart, and where you are */}
      <div className="flex flex-wrap sm:flex-nowrap items-baseline justify-between gap-x-2 gap-y-1 mt-1 text-xs sm:text-sm text-muted-foreground">
        <span className="shrink-0">{shortDate(t.start)}</span>
        <span
          className={cn(
            'order-last basis-full px-2 sm:order-none sm:basis-auto sm:px-0 sm:flex-1 min-w-0 text-center font-medium sm:truncate',
            t.phase === 'running' && 'text-brand',
            t.phase === 'finished' && 'text-status-done'
          )}
          data-testid="wave-timeline-label"
        >
          {t.label}
          {status && <span className="font-normal text-muted-foreground"> · {status}</span>}
          {pace && (
            <span
              className={cn(
                'font-medium',
                paceTone === 'good' && 'text-status-done',
                paceTone === 'bad' && 'text-destructive',
                paceTone === 'neutral' && 'text-muted-foreground'
              )}
              data-testid="wave-pace"
            >
              {' · '}
              {pace}
            </span>
          )}
        </span>
        <span className="shrink-0">{shortDate(t.end)}</span>
      </div>
    </div>
  );
}
