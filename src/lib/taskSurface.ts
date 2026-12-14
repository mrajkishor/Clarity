import type { CSSProperties } from 'react';
import { normalizeColor } from '@/components/ui/ColorPicker';

/**
 * Background of a task in a wave: the colour says which category it is, the
 * pattern (see .task-surface in index.css) says its status.
 */
export function taskSurface(color: string, status: string) {
  return {
    className: 'task-surface',
    'data-status': status,
    style: { '--task-color': normalizeColor(color) } as CSSProperties,
  };
}
