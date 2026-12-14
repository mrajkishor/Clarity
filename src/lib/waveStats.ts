import { format } from 'date-fns';
import { TaskStatus, Wave } from '@/types/productivity';

interface StatTask {
  status: TaskStatus | string;
  completion?: number;
  completedAt?: string;
}

type Range = Pick<Wave, 'startDate' | 'endDate'>;

const doneDay = (task: StatTask) => (task.completedAt ? format(new Date(task.completedAt), 'yyyy-MM-dd') : null);

/** Part of the wave's work: not cancelled, and not finished before it began */
export function inWaveScope(task: StatTask, wave: Range): boolean {
  if (task.status === 'cancelled') return false;
  const day = task.status === 'done' ? doneDay(task) : null;
  return !day || day >= wave.startDate;
}

/** Finished during the wave. Old data has no finish date and counts. */
export function doneInWave(task: StatTask, wave: Range): boolean {
  if (task.status !== 'done') return false;
  const day = doneDay(task);
  return !day || (day >= wave.startDate && day <= wave.endDate);
}

/** In scope and actually touched */
export function workedOn(task: StatTask, wave: Range): boolean {
  return inWaveScope(task, wave) && (task.status === 'done' || (task.completion ?? 0) > 0);
}
