import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useProductivity, computeWaveStatus } from '@/store/productivityStore';
import { cn } from '@/lib/utils';
import { WaveItem } from './WaveItem';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

const pad = (n: number) => String(n).padStart(2, '0');
const toLocalIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseLocalDay = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
const addLocalDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const startOfToday = () => {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
};

type SortKey = 'default' | 'start-asc' | 'start-desc' | 'name' | 'status';
type StatusFilter = 'all' | 'planned' | 'in-progress' | 'completed';

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'default', label: 'Added order' },
  { value: 'start-asc', label: 'Start date: earliest first' },
  { value: 'start-desc', label: 'Start date: latest first' },
  { value: 'name', label: 'Name: A to Z' },
  { value: 'status', label: 'Status: in progress first' },
];

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'planned', label: 'Planned' },
  { value: 'completed', label: 'Completed' },
];

// The Waves tab unmounts when you switch tabs, so keep the choices for the session
const SORT_STORAGE_KEY = 'clarity-waves-sort';
const FILTER_STORAGE_KEY = 'clarity-waves-filter';

function useSessionChoice<T extends string>(key: string, allowed: readonly T[], fallback: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = sessionStorage.getItem(key);
      return allowed.includes(saved as T) ? (saved as T) : fallback;
    } catch {
      return fallback;
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem(key, value);
    } catch {
      /* storage unavailable: keep it in memory only */
    }
  }, [key, value]);
  return [value, setValue] as const;
}

const STATUS_RANK = { 'in-progress': 0, planned: 1, completed: 2 } as const;

export function RollingWaves() {
  const { state, dispatch } = useProductivity();
  const { toast } = useToast();
  const [sort, setSort] = useSessionChoice<SortKey>(SORT_STORAGE_KEY, SORT_OPTIONS.map((o) => o.value), 'default');
  const [statusFilter, setStatusFilter] = useSessionChoice<StatusFilter>(FILTER_STORAGE_KEY, STATUS_FILTERS.map((f) => f.value), 'all');

  const counts = state.waves.reduce<Record<StatusFilter, number>>(
    (acc, wave) => {
      acc[computeWaveStatus(wave)] += 1;
      acc.all += 1;
      return acc;
    },
    { all: 0, 'in-progress': 0, planned: 0, completed: 0 }
  );

  const visibleWaves = state.waves
    .filter((wave) => statusFilter === 'all' || computeWaveStatus(wave) === statusFilter)
    .map((wave, index) => ({ wave, index }))
    .sort((a, b) => {
      switch (sort) {
        case 'start-asc':
          return a.wave.startDate.localeCompare(b.wave.startDate) || a.index - b.index;
        case 'start-desc':
          return b.wave.startDate.localeCompare(a.wave.startDate) || a.index - b.index;
        case 'name':
          // Unnamed waves go last
          if (!a.wave.name !== !b.wave.name) return a.wave.name ? -1 : 1;
          return a.wave.name.localeCompare(b.wave.name, undefined, { sensitivity: 'base' }) || a.index - b.index;
        case 'status':
          return (
            STATUS_RANK[computeWaveStatus(a.wave)] - STATUS_RANK[computeWaveStatus(b.wave)] ||
            a.wave.startDate.localeCompare(b.wave.startDate) ||
            a.index - b.index
          );
        default:
          return a.index - b.index;
      }
    })
    .map(({ wave }) => wave);

  const handleAddWave = () => {
    // Work in local calendar days throughout (never mix UTC parsing with local dates)
    let startDate = startOfToday();

    // Start the day after the latest wave ends, so the new wave never overlaps
    if (state.waves.length > 0) {
      const latestEnd = state.waves.reduce((latest, wave) => {
        const end = parseLocalDay(wave.endDate);
        return end > latest ? end : latest;
      }, parseLocalDay(state.waves[0].endDate));
      startDate = addLocalDays(latestEnd, 1);
    }

    const endDate = addLocalDays(startDate, 14);

    const result = dispatch({
      type: 'ADD_WAVE',
      payload: {
        name: '',
        startDate: toLocalIso(startDate),
        endDate: toLocalIso(endDate),
        majorGoals: '',
        retrospective: '',
      },
    }) as { success: boolean; error?: string } | undefined;

    if (result && !result.success && result.error) {
      toast({
        variant: 'destructive',
        title: 'Cannot create wave',
        description: result.error,
      });
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 sm:mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-serif font-medium text-brand-gradient w-fit">Rolling Waves</h2>
          <p className="text-muted-foreground text-xs sm:text-sm mt-0.5 sm:mt-1">
            Time-boxed execution cycles for focused work
          </p>
        </div>
        <Button onClick={handleAddWave} variant="outline" size="sm" className="self-start sm:self-auto h-9 sm:h-8 touch-manipulation" data-testid="add-wave-button">
          <Plus className="w-4 h-4 mr-2" />
          New Wave
        </Button>
      </div>

      {state.waves.length > 0 && (
        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 mb-3 sm:mb-4"
          data-testid="wave-controls"
        >
          <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap" role="group" aria-label="Filter waves by status">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setStatusFilter(f.value)}
                aria-pressed={statusFilter === f.value}
                data-testid={`wave-filter-${f.value}`}
                className={cn(
                  'shrink-0 inline-flex items-center justify-center gap-1.5 h-10 sm:h-8 px-3 rounded-full border text-xs sm:text-sm font-medium transition-colors touch-manipulation',
                  statusFilter === f.value
                    ? 'bg-brand text-brand-foreground border-transparent shadow-sm'
                    : 'bg-card/80 text-muted-foreground border-border hover:text-foreground hover:bg-secondary'
                )}
              >
                {f.label}
                <span className={cn('text-[10px] sm:text-xs tabular-nums', statusFilter === f.value ? 'opacity-90' : 'opacity-70')}>
                  {counts[f.value]}
                </span>
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
            <span className="shrink-0">Sort by</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              data-testid="wave-sort"
              className="h-9 sm:h-8 flex-1 sm:flex-none rounded-md border border-input bg-card px-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      <div className="space-y-3 sm:space-y-4">
        {state.waves.length === 0 ? (
          <div className="text-center py-8 sm:py-12 text-muted-foreground">
            <p className="mb-4 text-sm sm:text-base">No waves yet</p>
            <Button onClick={handleAddWave} variant="secondary" className="h-10 touch-manipulation">
              <Plus className="w-4 h-4 mr-2" />
              Start your first wave
            </Button>
          </div>
        ) : (
          visibleWaves.length === 0 ? (
          <div className="text-center py-8 text-sm text-muted-foreground" data-testid="wave-filter-empty">
            No {statusFilter === 'all' ? '' : STATUS_FILTERS.find((f) => f.value === statusFilter)!.label.toLowerCase() + ' '}waves.
          </div>
        ) : visibleWaves.map((wave, i) => (
            <div key={wave.id} className="stagger-item" style={{ '--i': i } as React.CSSProperties}>
              <WaveItem wave={wave} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
