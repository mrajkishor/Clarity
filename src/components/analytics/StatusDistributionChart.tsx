import { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useProductivity } from '@/store/productivityStore';
import { TaskStatus } from '@/types/productivity';

const STATUS_ORDER: TaskStatus[] = ['in-progress', 'blocked', 'on-hold', 'done', 'cancelled'];

const STATUS_META: Record<TaskStatus, { label: string; color: string }> = {
  'in-progress': { label: 'In Progress', color: 'hsl(var(--status-in-progress))' },
  blocked: { label: 'Blocked', color: 'hsl(var(--status-blocked))' },
  'on-hold': { label: 'On Hold', color: 'hsl(var(--status-on-hold))' },
  done: { label: 'Done', color: 'hsl(var(--status-done))' },
  cancelled: { label: 'Cancelled', color: 'hsl(var(--status-cancelled))' },
};

export function StatusDistributionChart() {
  const { state } = useProductivity();

  const chartData = useMemo(() => {
    const counts: Record<TaskStatus, number> = {
      'in-progress': 0,
      blocked: 0,
      'on-hold': 0,
      done: 0,
      cancelled: 0,
    };

    state.categories.forEach((category) => {
      category.subCategories.forEach((sub) => {
        counts[sub.status] += 1;
      });
    });

    return STATUS_ORDER.map((status) => ({
      status,
      name: STATUS_META[status].label,
      count: counts[status],
      color: STATUS_META[status].color,
    }));
  }, [state.categories]);

  const total = chartData.reduce((sum, d) => sum + d.count, 0);

  if (total === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>No tasks yet.</p>
        <p className="text-sm mt-1">Add sub-categories in Task Manager to see status distribution.</p>
      </div>
    );
  }

  return (
    <div className="h-56 sm:h-64">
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
          <Bar dataKey="count" name="Tasks" radius={[4, 4, 0, 0]} isAnimationActive={false}>
            {chartData.map((entry) => (
              <Cell key={entry.status} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
