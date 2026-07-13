import { Page } from '@playwright/test';

const STORAGE_KEY = 'rolling-waves-storage';

export interface SeedCategory {
  id: string;
  name: string;
  color: string;
  subCategories: SeedSubCategory[];
  isExpanded?: boolean;
}

export interface SeedSubCategory {
  id: string;
  title: string;
  comments?: string;
  status?: string;
  completion?: number;
  importance?: string;
  isHighlighted?: boolean;
}

export interface SeedWave {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  majorGoals?: string;
  retrospective?: string;
  isExpanded?: boolean;
  dataMode?: 'reference' | 'snapshot';
  subCategoryRefs?: { subCategoryId: string; categoryId: string }[];
  subCategorySnapshots?: unknown[];
}

export interface SeedState {
  activeTab?: 'goals' | 'tasks' | 'waves' | 'notes' | 'analytics';
  goals?: unknown[];
  categories?: SeedCategory[];
  waves?: SeedWave[];
  notes?: string;
}

let idCounter = 0;
export function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now()}-${idCounter}`;
}

export function htmlWrap(text: string): string {
  return `<p>${text}</p>`;
}

export function makeCategory(overrides: Partial<SeedCategory> & { name: string }): SeedCategory {
  return {
    id: overrides.id || nextId('cat'),
    color: overrides.color || 'neutral',
    subCategories: overrides.subCategories || [],
    isExpanded: overrides.isExpanded ?? true,
    ...overrides,
  };
}

export function makeSubCategory(overrides: Partial<SeedSubCategory> & { title: string }): SeedSubCategory {
  return {
    id: overrides.id || nextId('sub'),
    comments: overrides.comments || '',
    status: overrides.status || 'in-progress',
    completion: overrides.completion ?? 0,
    importance: overrides.importance || 'medium',
    isHighlighted: overrides.isHighlighted ?? false,
    ...overrides,
  };
}

export function makeWave(overrides: Partial<SeedWave> & { name: string; startDate: string; endDate: string }): SeedWave {
  return {
    id: overrides.id || nextId('wave'),
    majorGoals: overrides.majorGoals || '',
    retrospective: overrides.retrospective || '',
    isExpanded: overrides.isExpanded ?? true,
    dataMode: overrides.dataMode || 'reference',
    subCategoryRefs: overrides.subCategoryRefs || [],
    subCategorySnapshots: overrides.subCategorySnapshots || [],
    ...overrides,
  };
}

/**
 * Writes a full state to localStorage in the shape zustand's persist
 * middleware expects, then reloads so the store hydrates from it.
 */
export async function seedState(page: Page, state: SeedState): Promise<void> {
  const fullState = {
    activeTab: state.activeTab || 'tasks',
    goals: state.goals || [],
    categories: state.categories || [],
    waves: state.waves || [],
    notes: state.notes || '',
  };

  await page.evaluate(
    ({ key, value }) => {
      window.localStorage.setItem(key, value);
    },
    {
      key: STORAGE_KEY,
      value: JSON.stringify({ state: fullState, version: 0 }),
    }
  );

  await page.reload();
}

export async function readState(page: Page): Promise<SeedState> {
  const raw = await page.evaluate((key) => window.localStorage.getItem(key), STORAGE_KEY);
  if (!raw) return {};
  const parsed = JSON.parse(raw);
  return parsed.state as SeedState;
}

/** Resolves literal ISO dates ("2026-07-01") or relative phrases
 * ("3 days ago", "10 days from now", "today") to an ISO date string. */
export function resolveDate(input: string): string {
  const trimmed = input.trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }

  if (trimmed === 'today') {
    return isoDate(new Date());
  }

  const agoMatch = trimmed.match(/^(\d+)\s+days?\s+ago$/);
  if (agoMatch) {
    const days = Number(agoMatch[1]);
    const d = new Date();
    d.setDate(d.getDate() - days);
    return isoDate(d);
  }

  const fromNowMatch = trimmed.match(/^(\d+)\s+days?\s+from now$/);
  if (fromNowMatch) {
    const days = Number(fromNowMatch[1]);
    const d = new Date();
    d.setDate(d.getDate() + days);
    return isoDate(d);
  }

  throw new Error(`Unrecognized date expression: "${input}"`);
}

function isoDate(d: Date): string {
  return d.toISOString().split('T')[0];
}
