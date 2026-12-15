import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { ClarityWorld } from '../support/world';
import { seedState, makeCategory, makeSubCategory, makeWave } from '../support/seed';

const SIZES: Record<string, { width: number; height: number }> = {
  phone: { width: 375, height: 812 },
  tablet: { width: 768, height: 1024 },
};

function isoFromToday(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

Given('I am using a {word} screen', async function (this: ClarityWorld, device: string) {
  const size = SIZES[device];
  if (!size) throw new Error(`Unknown device "${device}"`);
  await this.page.setViewportSize(size);
});

Given('a busy wave with 14 tasks and a very long name is open on the Waves tab', async function (this: ClarityWorld) {
  const subs = Array.from({ length: 14 }, (_, i) =>
    makeSubCategory({
      id: `sub-${i}`,
      title: `Task number ${i} with a fairly long title for wrapping`,
      status: i < 3 ? 'done' : 'in-progress',
      completion: i < 3 ? 1 : 0.3,
      ...(i < 3 ? { completedAt: new Date().toISOString() } : {}),
    } as never)
  );
  const cat = makeCategory({ id: 'cat-1', name: 'Work', color: '#3B82F6', subCategories: subs });
  const wave = makeWave({
    id: 'wave-busy',
    name: 'A very long wave name that should wrap nicely on small screens',
    startDate: isoFromToday(-2),
    endDate: isoFromToday(12),
    subCategoryRefs: subs.map((s) => ({ subCategoryId: s.id, categoryId: 'cat-1' })),
  });
  await seedState(this.page, { activeTab: 'waves', categories: [cat], waves: [wave] });
  await expect(this.page.getByTestId('wave-timeline')).toBeVisible();
});

Given('the Waves tab is open with no waves', async function (this: ClarityWorld) {
  await seedState(this.page, { activeTab: 'waves', waves: [] });
  await expect(this.page.getByTestId('add-wave-button')).toBeVisible();
});

When('I tap {string}', async function (this: ClarityWorld, label: string) {
  await this.page.getByRole('button', { name: label }).click();
});

Then('the page should not scroll sideways', async function (this: ClarityWorld) {
  const { scrollWidth, clientWidth } = await this.page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
});

Then('the wave timeline should be fully inside the screen', async function (this: ClarityWorld) {
  const box = await this.page.getByTestId('wave-timeline').boundingBox();
  const width = this.page.viewportSize()!.width;
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(width);

  // Nothing inside the timeline (chart, dates, label) may poke out either
  const outside = await this.page.evaluate((w) => {
    const root = document.querySelector('[data-testid="wave-timeline"]')!;
    return [...root.querySelectorAll('*')].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && (r.left < -1 || r.right > w + 1);
    }).length;
  }, width);
  expect(outside).toBe(0);
});

Then('the timeline label should be fully readable', async function (this: ClarityWorld) {
  const clipped = await this.page.getByTestId('wave-timeline-label').evaluate(
    (el) => el.scrollWidth > el.clientWidth + 1
  );
  expect(clipped).toBe(false);
});

Then('the timeline label should say {string}', async function (this: ClarityWorld, text: string) {
  await expect(this.page.getByTestId('wave-timeline-label')).toContainText(text);
});

Then(
  'the timeline should show {int} tasks to do and {int} done',
  async function (this: ClarityWorld, remaining: number, done: number) {
    const chart = this.page.getByTestId('wave-timeline');
    await expect(chart).toHaveAttribute('data-remaining', String(remaining));
    await expect(chart).toHaveAttribute('data-done', String(done));
    await expect(this.page.getByTestId('wave-burndown')).toBeVisible();
  }
);

Then('the start and end date fields should be visible and inside the screen', async function (this: ClarityWorld) {
  const width = this.page.viewportSize()!.width;
  for (const id of ['wave-start-date', 'wave-end-date']) {
    const field = this.page.getByTestId(id);
    await expect(field).toBeVisible();
    const box = await field.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
  }
  // Both fields share the same left edge so the form reads as a column
  const a = await this.page.getByTestId('wave-start-date').boundingBox();
  const b = await this.page.getByTestId('wave-end-date').boundingBox();
  expect(Math.abs(a!.x - b!.x)).toBeLessThanOrEqual(2);
});

Then('{int} wave should be listed', async function (this: ClarityWorld, count: number) {
  await expect(this.page.getByTestId('wave-item')).toHaveCount(count);
});
