import { doneInWave, inWaveScope } from '@/lib/waveStats';
import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useProductivity } from '@/store/productivityStore';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// Date-only strings ("2026-07-12") parse as UTC midnight per spec, which
// shifts a day in timezones behind UTC once formatted with local methods.
// These helpers stay in local-calendar-date arithmetic throughout to avoid that.
function parseLocalDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatLocalISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function eachDateInRange(start: string, end: string): Date[] {
  const dates: Date[] = [];
  const cur = parseLocalDate(start);
  const last = parseLocalDate(end);
  while (cur <= last) {
    dates.push(new Date(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return dates;
}

function getPlainText(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return doc.body.textContent || '';
}

interface WaveTaskInfo {
  status: string;
  completedAt?: string;
}

export function BurndownChart() {
  const { state, getWaveStatus, getSubCategory } = useProductivity();
  const [selectedWaveId, setSelectedWaveId] = useState<string | null>(null);

  const waves = state.waves;

  const activeWaveId = useMemo(() => {
    if (selectedWaveId && waves.some((w) => w.id === selectedWaveId)) return selectedWaveId;
    const inProgress = waves.find((w) => getWaveStatus(w.id) === 'in-progress');
    if (inProgress) return inProgress.id;
    const sorted = [...waves].sort((a, b) => b.startDate.localeCompare(a.startDate));
    return sorted[0]?.id ?? null;
  }, [selectedWaveId, waves, getWaveStatus]);

  const wave = waves.find((w) => w.id === activeWaveId);

  const chartData = useMemo(() => {
    if (!wave) return [];

    const linked: WaveTaskInfo[] =
      wave.dataMode === 'reference'
        ? wave.subCategoryRefs
            .map((ref) => getSubCategory(ref.categoryId, ref.subCategoryId))
            .filter((s): s is NonNullable<typeof s> => !!s)
            .map((s) => ({ status: s.status, completedAt: s.completedAt }))
        : wave.subCategorySnapshots.map((s) => ({ status: s.status, completedAt: s.completedAt }));

    const tasks = linked.filter((t) => inWaveScope(t, wave));
    const total = tasks.length;
    if (total === 0) return [];

    const dates = eachDateInRange(wave.startDate, wave.endDate);
    const todayISO = formatLocalISO(new Date());

    // Falls back to the wave's start date for 'done' tasks that predate
    // completedAt tracking, so legacy data still burns down correctly.
    const completionDates = tasks.map((t) => {
      if (!doneInWave(t, wave)) return null;
      return t.completedAt ? formatLocalISO(new Date(t.completedAt)) : wave.startDate;
    });

    return dates.map((d, index) => {
      const dateKey = formatLocalISO(d);
      const idealRemaining = total - (total / (dates.length - 1 || 1)) * index;
      const isFuture = dateKey > todayISO;

      let actualRemaining: number | null = null;
      if (!isFuture) {
        const doneByDate = completionDates.filter((cd) => cd !== null && cd <= dateKey).length;
        actualRemaining = total - doneByDate;
      }

      return {
        date: dateKey,
        label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        ideal: Math.max(0, Math.round(idealRemaining * 10) / 10),
        actual: actualRemaining,
      };
    });
  }, [wave, getSubCategory]);

  if (waves.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>No waves yet.</p>
        <p className="text-sm mt-1">Create a wave with tasks to see its burndown.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Select value={activeWaveId ?? undefined} onValueChange={setSelectedWaveId}>
        <SelectTrigger className="w-full sm:w-64 h-9">
          <SelectValue placeholder="Select a wave" />
        </SelectTrigger>
        <SelectContent>
          {waves.map((w) => (
            <SelectItem key={w.id} value={w.id}>
              {getPlainText(w.name) || 'Untitled wave'} · {getWaveStatus(w.id)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {chartData.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <p>This wave has no tasks yet.</p>
        </div>
      ) : (
        <div className="h-64 sm:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                tickLine={false}
                axisLine={{ stroke: 'hsl(var(--border))' }}
                minTickGap={24}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                tickLine={false}
                axisLine={false}
                width={28}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: 8,
                  fontSize: 12,
                }}
                labelStyle={{ color: 'hsl(var(--foreground))' }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line
                type="monotone"
                dataKey="ideal"
                name="Ideal"
                stroke="hsl(var(--muted-foreground))"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="actual"
                name="Actual remaining"
                stroke="hsl(var(--status-in-progress))"
                strokeWidth={2}
                dot={{ r: 2 }}
                connectNulls={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
