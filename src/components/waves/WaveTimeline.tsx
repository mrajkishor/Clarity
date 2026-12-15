import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Wave } from '@/types/productivity';
import { useProductivityStore } from '@/store/productivityStore';
import { normalizeColor } from '@/components/ui/ColorPicker';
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
  /** Category the task belongs to, and its colour */
  category: string;
  color: string;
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
      .map((s) => ({
        id: s.id,
        title: plainText(s.title),
        category: plainText(s.categoryName) || 'No category',
        color: normalizeColor(s.categoryColor),
        done: s.status === 'done',
        completedAt: s.completedAt,
      }));
  }
  return wave.subCategoryRefs.flatMap((ref) => {
    const category = categories.find((c) => c.id === ref.categoryId);
    const sub = category?.subCategories.find((s) => s.id === ref.subCategoryId);
    if (!category || !sub || sub.status === 'cancelled') return [];
    return [
      {
        id: sub.id,
        title: plainText(sub.title),
        category: plainText(category.name) || 'No category',
        color: normalizeColor(category.color),
        done: sub.status === 'done',
        completedAt: sub.completedAt,
      },
    ];
  });
}

// The chart is drawn in real pixels at the width it is given, so text keeps its size
const PAD = { left: 24, right: 12, top: 14, bottom: 8 };
const WIDE = 520; // from this width on the chart is taller and shows dates along the bottom

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(300);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setWidth(Math.max(200, Math.round(el.getBoundingClientRect().width)));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

export function WaveTimeline({ wave, className }: { wave: Wave; className?: string }) {
  const gradient = useId();
  const [chartRef, W] = useWidth();
  const wide = W >= WIDE;
  const H = wide ? 170 : 96;
  const t = getTimeline(wave);
  const tiles = useWaveTiles(wave);
  const total = tiles.length;
  const done = tiles.filter((x) => x.done).length;
  const left = total - done;

  // Day each finished task was done (before the wave counts as the first day)
  const doneDays = tiles
    .filter((x) => x.done)
    .map((x) => (x.completedAt ? clamp(daysBetween(t.start, startOfDay(new Date(x.completedAt))), 0, t.totalDays - 1) : 0));
  const doneOnDay = Array.from({ length: t.totalDays }, (_, d) => doneDays.filter((x) => x === d).length);
  const mostInADay = Math.max(1, ...doneOnDay);
  const categories = [...tiles.reduce((map, tile) => {
    const c = map.get(tile.category) ?? { name: tile.category, color: tile.color, done: 0, total: 0 };
    c.total += 1;
    if (tile.done) c.done += 1;
    return map.set(tile.category, c);
  }, new Map<string, { name: string; color: string; done: number; total: number }>()).values()];
  const percent = total ? Math.round((done / total) * 100) : 0;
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
      <div className="md:grid md:grid-cols-[minmax(0,1fr)_14.5rem] md:gap-6 md:items-start">
      <div className="min-w-0" ref={chartRef}>
      {total > 0 && (
        <svg width={W} height={H + (wide ? 16 : 0)} className="block max-w-full" aria-hidden="true" data-testid="wave-burndown">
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
              <text x={PAD.left - 5} y={y(n) + 3} textAnchor="end" fontSize="11" fill="hsl(var(--muted-foreground))">
                {n}
              </text>
            </g>
          ))}

          {/* Tasks finished each day */}
          {doneOnDay.map((n, d) =>
            n > 0 ? (
              <rect
                key={d}
                x={x(d) - Math.min(7, (W - PAD.left - PAD.right) / (lastDay + 1) / 2.6)}
                width={Math.min(14, (W - PAD.left - PAD.right) / (lastDay + 1) / 1.3)}
                y={y(0) - (n / mostInADay) * 22}
                height={(n / mostInADay) * 22}
                rx="1.5"
                fill="hsl(var(--status-done))"
                opacity="0.55"
              />
            ) : null
          )}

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

          {/* Dates along the bottom, on wider screens */}
          <g display={wide ? undefined : 'none'}>
            {[0, Math.round(lastDay / 2), lastDay]
              .filter((d, i, all) => all.indexOf(d) === i)
              .map((d) => (
                <text key={d} x={x(d)} y={H + 12} textAnchor={d === 0 ? 'start' : d === lastDay ? 'end' : 'middle'} fontSize="11" fill="hsl(var(--muted-foreground))">
                  {shortDate(new Date(t.start.getFullYear(), t.start.getMonth(), t.start.getDate() + d))}
                </text>
              ))}
          </g>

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
        <span className="shrink-0 md:hidden">{shortDate(t.start)}</span>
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
        <span className="shrink-0 md:hidden">{shortDate(t.end)}</span>
      </div>
      </div>

      {/* Numbers and a breakdown, on wider screens */}
      {total > 0 && (
        <aside className="hidden md:flex flex-col gap-3" data-testid="wave-stats">
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Done" value={`${done}/${total}`} tone="good" />
            <Stat label="Left" value={String(left)} />
            <Stat
              label={t.phase === 'waiting' ? 'Starts in' : 'Days left'}
              value={t.phase === 'waiting' ? `${-t.dayIndex}d` : t.phase === 'finished' ? '0' : String(t.totalDays - t.dayIndex - 1)}
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between text-xs text-muted-foreground mb-1">
              <span>Progress</span>
              <span className="font-semibold text-foreground tabular-nums">{percent}%</span>
            </div>
            <div className="h-2 rounded-full bg-secondary overflow-hidden">
              <div className="h-full rounded-full bg-brand-gradient transition-[width] duration-700" style={{ width: `${percent}%` }} />
            </div>
          </div>

          <div className="space-y-1.5" aria-label="Tasks by category">
            {categories.map((c) => (
              <div key={c.name} className="text-xs">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-medium">{c.name}</span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    {c.done}/{c.total}
                  </span>
                </div>
                <div className="mt-0.5 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: `${c.color}33` }}>
                  <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${(c.done / c.total) * 100}%`, backgroundColor: c.color }} />
                </div>
              </div>
            ))}
          </div>
        </aside>
      )}
      </div>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'good' }) {
  return (
    <div className="rounded-lg border border-border/60 bg-card/60 px-2 py-1.5 text-center">
      <div className={cn('text-lg font-semibold leading-tight tabular-nums', tone === 'good' && 'text-status-done')}>{value}</div>
      <div className="text-[11px] text-muted-foreground">{label}</div>
    </div>
  );
}
