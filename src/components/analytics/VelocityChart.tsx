import { doneInWave, inWaveScope } from '@/lib/waveStats';
import { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useProductivity } from '@/store/productivityStore';

function getPlainText(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return doc.body.textContent || '';
}

export function VelocityChart() {
  const { state, getWaveStatus, getSubCategory } = useProductivity();

  const chartData = useMemo(() => {
    return state.waves
      .filter((wave) => getWaveStatus(wave.id) !== 'planned')
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .map((wave) => {
        const tasks = (
          wave.dataMode === 'reference'
            ? wave.subCategoryRefs
                .map((ref) => getSubCategory(ref.categoryId, ref.subCategoryId))
                .filter((s): s is NonNullable<typeof s> => !!s)
            : wave.subCategorySnapshots
        ).filter((t) => inWaveScope(t, wave));

        const completed = tasks.filter((t) => doneInWave(t, wave)).length;
        const remaining = Math.max(0, tasks.length - completed);

        return {
          name: getPlainText(wave.name) || 'Untitled wave',
          completed,
          remaining,
          total: tasks.length,
        };
      });
  }, [state.waves, getWaveStatus, getSubCategory]);

  const hasAnyTasks = chartData.some((d) => d.total > 0);

  if (chartData.length === 0 || !hasAnyTasks) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>No completed or in-progress waves yet.</p>
        <p className="text-sm mt-1">Velocity builds up as you finish waves with tasks.</p>
      </div>
    );
  }

  return (
    <div className="h-64 sm:h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
            tickLine={false}
            axisLine={{ stroke: 'hsl(var(--border))' }}
            interval={0}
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
          <Bar
            dataKey="completed"
            name="Completed"
            stackId="tasks"
            fill="hsl(var(--status-done))"
            radius={[0, 0, 0, 0]}
            isAnimationActive={false}
          />
          <Bar
            dataKey="remaining"
            name="Not completed"
            stackId="tasks"
            fill="hsl(var(--muted-foreground) / 0.25)"
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
