import { useRef, type CSSProperties } from 'react';
import { Wave } from '@/types/productivity';
import { useProductivityStore } from '@/store/productivityStore';
import { normalizeColor } from '@/components/ui/ColorPicker';
import { cn } from '@/lib/utils';

/**
 * The wave as a run from start to finish.
 *
 * - Checkpoints: the start, one every 7 days, and a finish flag.
 * - "You" stands where today is: waiting at the start line before the wave,
 *   running during it, cheering at the finish after it.
 * - Every task in the wave is a tile in the crate on your back. A tile fills
 *   up as the task's completion goes from 0 to 100%.
 * - When a task is done, its tile falls onto the track at the day it was
 *   done, so the track shows where each one was cleared.
 * - The load (what's left to do) slows you down and bends you forward;
 *   it gets lighter as tiles fill up and drop off.
 */

const DAY = 24 * 60 * 60 * 1000;

// "2026-12-07" as local midnight (new Date("2026-12-07") would be UTC)
function parseDay(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const daysBetween =(a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / DAY);
const shortDate = (d: Date) => d.toLocaleDateString([], { day: 'numeric', month: 'short' });
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const plainText = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export type RunnerPose = 'waiting' | 'running' | 'cheering';

/** One task of the wave */
export interface WaveTile {
  id: string;
  title: string;
  color: string;
  /** 0..1 */
  completion: number;
  done: boolean;
  completedAt?: string;
}

export function getTimeline(wave: Pick<Wave, 'startDate' | 'endDate'>, now = new Date()) {
  const start = parseDay(wave.startDate);
  const end = parseDay(wave.endDate);
  const totalDays = Math.max(1, daysBetween(start, end) + 1); // both ends count
  const dayIndex = daysBetween(start, startOfDay(now)); // 0 on the first day

  let pose: RunnerPose;
  let position: number; // 0..1 along the track
  let label: string;
  if (dayIndex < 0) {
    pose = 'waiting';
    position = 0;
    label = `Starts in ${plural(-dayIndex, 'day')}`;
  } else if (dayIndex >= totalDays) {
    pose = 'cheering';
    position = 1;
    label = 'Finished!';
  } else {
    pose = 'running';
    // The middle of today's slot
    position = (dayIndex + 0.5) / totalDays;
    const left = totalDays - dayIndex - 1;
    label = `Day ${dayIndex + 1} of ${totalDays} · ${left === 0 ? 'last day!' : `${plural(left, 'day')} left`}`;
  }

  // A checkpoint every 7 days between start and finish
  const checkpoints: { at: number; day: number; passed: boolean }[] = [];
  for (let day = 7; day < totalDays; day += 7) {
    checkpoints.push({ at: day / totalDays, day, passed: dayIndex >= day });
  }

  return { start, end, totalDays, dayIndex, pose, position, label, checkpoints };
}

/** Where the tiles are: still carried, or dropped on the track */
export function getLoad(tiles: WaveTile[], start: Date, totalDays: number) {
  const carried = tiles.filter((t) => !t.done);
  // Work left, as a share of the whole wave: 1 = nothing done yet
  const load = tiles.length ? carried.reduce((sum, t) => sum + (1 - t.completion), 0) / tiles.length : 0;

  // A done tile lands on the day it was done (or the nearest end of the wave)
  const stacks = new Map<number, number>();
  const dropped = tiles
    .filter((t) => t.done)
    .map((t) => {
      const day = t.completedAt
        ? clamp(daysBetween(start, startOfDay(new Date(t.completedAt))), 0, totalDays - 1)
        : 0;
      const level = stacks.get(day) ?? 0;
      stacks.set(day, level + 1);
      return { tile: t, day, at: (day + 0.5) / totalDays, level };
    });

  return { carried, dropped, load };
}

/** The wave's tasks as tiles: live tasks for the current wave, snapshots otherwise */
export function useWaveTiles(wave: Wave): WaveTile[] {
  const categories = useProductivityStore((s) => s.categories);
  if (wave.dataMode === 'snapshot') {
    return wave.subCategorySnapshots
      .filter((s) => s.status !== 'cancelled')
      .map((s) => ({
        id: s.id,
        title: plainText(s.title),
        color: normalizeColor(s.categoryColor),
        completion: s.status === 'done' ? 1 : clamp(s.completion || 0, 0, 1),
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
        color: normalizeColor(category.color),
        completion: sub.status === 'done' ? 1 : clamp(sub.completion || 0, 0, 1),
        done: sub.status === 'done',
        completedAt: sub.completedAt,
      },
    ];
  });
}

const TILE = 10; // px
const TILE_GAP = 2;

export function WaveTimeline({ wave, className }: { wave: Wave; className?: string }) {
  const t = getTimeline(wave);
  const tiles = useWaveTiles(wave);
  const { carried, dropped, load } = getLoad(tiles, t.start, t.totalDays);
  const pct = `${t.position * 100}%`;

  // Tiles already down when the timeline first showed lie still; ones that
  // drop while you watch fall in
  const seen = useRef<Map<string, 'still' | 'falling'> | null>(null);
  if (!seen.current) seen.current = new Map(dropped.map((d) => [d.tile.id, 'still']));
  for (const d of dropped) if (!seen.current.has(d.tile.id)) seen.current.set(d.tile.id, 'falling');
  for (const id of [...seen.current.keys()]) {
    if (!dropped.some((d) => d.tile.id === id)) seen.current.delete(id); // reopened: back in the crate
  }

  const loadPct = Math.round(load * 100);
  const loadText = tiles.length
    ? !carried.length
      ? 'all tiles dropped'
      : t.pose === 'cheering'
        ? `${plural(carried.length, 'tile')} not cleared`
        : `carrying ${plural(carried.length, 'tile')} · ${loadPct}% load`
    : '';

  return (
    <div
      className={cn('w-full pt-2', className)}
      data-testid="wave-timeline"
      data-pose={t.pose}
      data-load={loadPct}
      role="img"
      aria-label={`${shortDate(t.start)} to ${shortDate(t.end)}. ${t.label}${loadText ? `, ${loadText}` : ''}`}
    >
      {/* Track; you stand on it. Extra room on the left for the crate. */}
      <div className="relative h-[7.25rem] pt-[5.75rem] ml-12 mr-5 sm:ml-14 sm:mr-6">
        <div className="relative h-3 rounded-full bg-secondary ring-1 ring-inset ring-border/60">
          {/* Distance covered */}
          <div
            className="absolute inset-y-0 left-0 overflow-hidden rounded-full bg-brand-gradient transition-[width] duration-700 ease-out"
            style={{ width: pct }}
          >
            {t.pose === 'running' && <span className="progress-sheen block h-full w-full" />}
          </div>

          <Checkpoint at={0} passed={t.pose !== 'waiting'} title={`Start · ${shortDate(t.start)}`} />
          {t.checkpoints.map((c) => (
            <Checkpoint key={c.day} at={c.at} passed={c.passed} small title={`Day ${c.day + 1}`} />
          ))}
          <FinishFlag done={t.pose === 'cheering'} title={`Finish · ${shortDate(t.end)}`} />
        </div>

        {/* Dropped tiles, stacked where several were done on the same day */}
        {dropped.map((d) => (
          <span
            key={d.tile.id}
            className="absolute z-10 -translate-x-1/2"
            style={{ left: `${d.at * 100}%`, bottom: `${24 + d.level * (TILE + TILE_GAP)}px` }}
          >
            <Tile
              tile={d.tile}
              className={seen.current?.get(d.tile.id) === 'falling' ? 'tile-fall' : undefined}
              title={`${d.tile.title} · done ${shortDate(addDays(t.start, d.day))}`}
              testId="wave-tile-dropped"
            />
          </span>
        ))}

        {/* You */}
        <div
          className="absolute bottom-[14px] -translate-x-1/2 transition-[left] duration-700 ease-out"
          // When finished, stand just in front of the flag
          style={{ left: t.pose === 'cheering' ? 'calc(100% - 22px)' : pct }}
          data-testid="wave-runner"
        >
          <Runner pose={t.pose} load={load} carried={carried} />
        </div>
      </div>

      {/* Dates under the start and finish, and where you are */}
      <div className="flex flex-wrap sm:flex-nowrap items-baseline justify-between gap-x-2 gap-y-1 ml-12 mr-5 sm:ml-14 sm:mr-6 mt-1 text-xs sm:text-sm text-muted-foreground">
        <span className="-translate-x-1/2 shrink-0">{shortDate(t.start)}</span>
        <span
          className={cn(
            'order-last basis-full -ml-12 -mr-5 px-2 sm:order-none sm:basis-auto sm:m-0 sm:px-0 sm:flex-1 min-w-0 text-center font-medium sm:truncate',
            t.pose === 'running' && 'text-brand',
            t.pose === 'cheering' && 'text-status-done'
          )}
          data-testid="wave-timeline-label"
        >
          {t.label}
          {loadText && <span className="font-normal text-muted-foreground"> · {loadText}</span>}
        </span>
        <span className="translate-x-1/2 shrink-0">{shortDate(t.end)}</span>
      </div>
    </div>
  );
}

/** A task tile: its colour fills up from the bottom as the task gets done */
function Tile({ tile, className, title, testId }: { tile: WaveTile; className?: string; title?: string; testId?: string }) {
  return (
    <span
      title={title ?? `${tile.title} · ${Math.round(tile.completion * 100)}%`}
      data-testid={testId}
      className={cn('relative block overflow-hidden rounded-[1.5px]', className)}
      style={{
        width: TILE,
        height: TILE,
        boxShadow: `inset 0 0 0 1px ${tile.color}`,
      }}
    >
      <span className="absolute inset-0 opacity-20" style={{ backgroundColor: tile.color }} />
      <span
        className="absolute inset-x-0 bottom-0 transition-[height] duration-500"
        style={{ height: `${tile.completion * 100}%`, backgroundColor: tile.color }}
      />
    </span>
  );
}

function Checkpoint({ at, passed, small, title }: { at: number; passed: boolean; small?: boolean; title: string }) {
  return (
    <span
      title={title}
      className={cn(
        'absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-colors',
        small ? 'w-4 h-4' : 'w-5 h-5',
        passed ? 'bg-brand border-background' : 'bg-background border-muted-foreground/40'
      )}
      style={{ left: `${at * 100}%` }}
    />
  );
}

function FinishFlag({ done, title }: { done: boolean; title: string }) {
  return (
    <span className="absolute left-full bottom-1/2 -translate-x-[1px]" title={title}>
      <svg width="24" height="39" viewBox="0 0 16 26" aria-hidden="true" className="block overflow-visible">
        <line x1="1" y1="1" x2="1" y2="26" stroke="hsl(var(--muted-foreground))" strokeWidth="1.5" strokeLinecap="round" />
        <g className={cn(done && 'finish-flag-wave')}>
          <rect x="1.5" y="1" width="12" height="8" rx="1" fill="hsl(var(--background))" stroke="hsl(var(--foreground) / 0.6)" strokeWidth="0.75" />
          {/* checkers */}
          <rect x="1.5" y="1" width="3" height="2.67" fill="hsl(var(--foreground) / 0.75)" />
          <rect x="7.5" y="1" width="3" height="2.67" fill="hsl(var(--foreground) / 0.75)" />
          <rect x="4.5" y="3.67" width="3" height="2.67" fill="hsl(var(--foreground) / 0.75)" />
          <rect x="10.5" y="3.67" width="3" height="2.67" fill="hsl(var(--foreground) / 0.75)" />
          <rect x="1.5" y="6.33" width="3" height="2.67" fill="hsl(var(--foreground) / 0.75)" />
          <rect x="7.5" y="6.33" width="3" height="2.67" fill="hsl(var(--foreground) / 0.75)" />
        </g>
      </svg>
    </span>
  );
}

/** The crate on your back with the tiles still to clear */
function Crate({ tiles, load }: { tiles: WaveTile[]; load: number }) {
  const cols = Math.min(8, Math.max(1, Math.ceil(Math.sqrt(tiles.length))));
  return (
    <span
      data-testid="wave-crate"
      title={`Still to clear: ${plural(tiles.length, 'tile')} · ${Math.round(load * 100)}% of the work left`}
      className="absolute bottom-[22px] right-[calc(100%-26px)] grid gap-[2px] p-[3px] rounded-[5px] bg-card/90 ring-1 ring-foreground/30 shadow-sm"
      style={{ gridTemplateColumns: `repeat(${cols}, ${TILE}px)` }}
    >
      {tiles.map((tile) => (
        <Tile key={tile.id} tile={tile} testId="wave-tile-carried" />
      ))}
    </span>
  );
}

/** "You": a little stick runner. Hips at (11,19) in a 24x32 box. */
function Runner({ pose, load, carried }: { pose: RunnerPose; load: number; carried: WaveTile[] }) {
  const stroke = {
    stroke: 'currentColor',
    strokeWidth: 2.4,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  // Heavier load: slower stride and a deeper forward lean
  const running = pose === 'running';
  const style = {
    '--stride': `${(0.42 + 0.58 * load).toFixed(2)}s`,
    transform: running ? `rotate(${(2 + 12 * load).toFixed(1)}deg)` : undefined,
  } as CSSProperties;

  return (
    <div className="relative flex flex-col items-center text-foreground">
      <span
        className={cn(
          'relative z-10 mb-1.5 px-2 py-0.5 rounded-full text-xs font-semibold leading-tight shadow-sm',
          running && 'translate-x-3', // over the head, clear of the crate
          pose === 'cheering' ? 'bg-status-done text-white' : 'bg-brand-gradient text-brand-foreground'
        )}
      >
        You
      </span>
      <div className="relative origin-bottom transition-transform duration-700" style={style}>
        {carried.length > 0 && <Crate tiles={carried} load={load} />}
        <svg
          width="48"
          height="64"
          viewBox="0 0 24 32"
          aria-hidden="true"
          className={cn('relative overflow-visible', `runner runner-${pose}`)}
        >
          {/* Dust behind the feet */}
          {running && (
            <g className="text-muted-foreground">
              <circle className="runner-dust" cx="4" cy="30" r="1.6" fill="currentColor" />
              <circle className="runner-dust runner-dust-2" cx="2" cy="28.5" r="1.1" fill="currentColor" />
            </g>
          )}

          <g className="runner-body">
            {running ? (
              <>
                {/* Both arms and both legs share one shape; CSS swings them in
                    opposite pairs. Back ones first, so the front ones draw on top. */}
                <g className="runner-arm runner-arm-b" opacity="0.55">
                  <polyline points="13,12 15.5,15.5 18.5,13.5" {...stroke} />
                </g>
                <g className="runner-leg runner-leg-b" opacity="0.55">
                  <polyline points="11,19 13,24.5 11,30" {...stroke} />
                </g>
                <line x1="13.5" y1="10.5" x2="11" y2="19" {...stroke} />
                <circle cx="15" cy="5.5" r="3.4" fill="hsl(var(--brand))" />
                <g className="runner-leg runner-leg-a">
                  <polyline points="11,19 13,24.5 11,30" {...stroke} />
                </g>
                <g className="runner-arm runner-arm-a">
                  <polyline points="13,12 15.5,15.5 18.5,13.5" {...stroke} />
                </g>
              </>
            ) : (
              <>
                {/* Standing upright: legs apart */}
                <polyline points="12,19 10.5,24.5 9,30" {...stroke} opacity="0.55" />
                <polyline points="12,19 13.5,24.5 15,30" {...stroke} />
                <line x1="12" y1="10.5" x2="12" y2="19" {...stroke} />
                <circle cx="12" cy="5.5" r="3.4" fill="hsl(var(--brand))" />
                {pose === 'cheering' ? (
                  // Both arms up in a V
                  <>
                    <polyline points="12,12 8.5,8 7.5,3.5" {...stroke} opacity="0.55" />
                    <polyline points="12,12 15.5,8 16.5,3.5" {...stroke} />
                  </>
                ) : (
                  // Hands on hips, ready to go
                  <>
                    <polyline points="12,12 8.5,14.5 11,17.5" {...stroke} opacity="0.55" />
                    <polyline points="12,12 15.5,14.5 13,17.5" {...stroke} />
                  </>
                )}
              </>
            )}
          </g>
        </svg>
      </div>
    </div>
  );
}
