import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { ClarityWorld } from '../support/world';
import { seedState, makeCategory, makeSubCategory, makeWave } from '../support/seed';

const names = ['Ritual', 'IT', 'Govt', 'DropList', 'Reminders'];

function isoFromToday(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Seed shape kept so a later step can change one task
let seeded: { cats: ReturnType<typeof makeCategory>[]; wave: ReturnType<typeof makeWave> } | null = null;

async function seedAll(world: ClarityWorld) {
  await seedState(world.page, { activeTab: 'waves', categories: seeded!.cats, waves: [seeded!.wave] });
}

Given(
  'there are {int} categories with {int} tasks each and a current wave with all tasks added',
  async function (this: ClarityWorld, cats: number, perCat: number) {
    const categories = names.slice(0, cats).map((name, c) =>
      makeCategory({
        id: `cat-${c}`,
        name,
        color: '#3B82F6',
        subCategories: Array.from({ length: perCat }, (_, i) =>
          makeSubCategory({ id: `sub-${c}-${i}`, title: `${name} task ${i}` })
        ),
      })
    );
    const refs = categories.flatMap((cat) => cat.subCategories.map((s) => ({ subCategoryId: s.id, categoryId: cat.id })));
    const wave = makeWave({
      id: 'wave-now',
      name: 'Current Wave',
      startDate: isoFromToday(-2),
      endDate: isoFromToday(12),
      subCategoryRefs: refs,
    });
    seeded = { cats: categories, wave };
    await seedAll(this);
    await expect(this.page.getByTestId('wave-item')).toHaveCount(1);
  }
);

Given('the task {string} is {int} percent complete', async function (this: ClarityWorld, title: string, pct: number) {
  for (const cat of seeded!.cats) {
    for (const sub of cat.subCategories) if (sub.title === title) sub.completion = pct / 100;
  }
  await seedAll(this);
});

const fullItems = (w: ClarityWorld) => w.page.locator('[data-testid="wave-tasks"] > div').filter({ hasText: 'Notes & Comments' });
const tiles = (w: ClarityWorld) => w.page.getByTestId('wave-task-tile');

When('I switch the wave items to tiles', async function (this: ClarityWorld) {
  await this.page.getByTestId('task-view-tiles').click();
});

When('I switch the wave items to the list', async function (this: ClarityWorld) {
  await this.page.getByTestId('task-view-list').click();
});

let tileWidth = 0;
const panel = (w: ClarityWorld) => w.page.getByTestId('wave-task-panel');

When('I open the wave task tile {string}', async function (this: ClarityWorld, title: string) {
  const tile = tiles(this).filter({ hasText: title });
  tileWidth = (await tile.boundingBox())!.width;
  await tile.getByTestId('wave-task-tile-toggle').click();
});

When('I close the task panel', async function (this: ClarityWorld) {
  await panel(this).getByRole('button', { name: 'Close' }).click();
});

When('I remove the task from the wave in the panel', async function (this: ClarityWorld) {
  await panel(this).getByTitle('Remove from wave').click();
});

Then('the task panel should show {string}', async function (this: ClarityWorld, title: string) {
  await expect(panel(this).getByRole('heading', { name: title }).first()).toBeVisible();
  await expect(panel(this)).toContainText('Notes & Comments');
});

Then('the task panel should be closed', async function (this: ClarityWorld) {
  await expect(panel(this)).toHaveCount(0);
});

Then('the wave task tiles should keep their size', async function (this: ClarityWorld) {
  const widths = await tiles(this).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width));
  for (const width of widths) expect(Math.abs(width - tileWidth)).toBeLessThanOrEqual(1);
});

Then('the task panel should be inside the screen', async function (this: ClarityWorld) {
  const width = this.page.viewportSize()!.width;
  // Wait for the slide-in to finish
  await expect.poll(async () => Math.round((await panel(this).boundingBox())!.x)).toBe(0);
  const box = (await panel(this).boundingBox())!;
  expect(box.width).toBeLessThanOrEqual(width);
});

Then('the wave items should be shown as a list', async function (this: ClarityWorld) {
  await expect(this.page.getByTestId('wave-tasks')).toHaveAttribute('data-view', 'list');
});

Then('the wave items should be shown as tiles', async function (this: ClarityWorld) {
  await expect(this.page.getByTestId('wave-tasks')).toHaveAttribute('data-view', 'tiles');
});

Then('I should see {int} full wave items', async function (this: ClarityWorld, count: number) {
  await expect(this.page.getByText('Notes & Comments')).toHaveCount(count);
});

Then('I should see {int} wave task tiles', async function (this: ClarityWorld, count: number) {
  await expect(tiles(this)).toHaveCount(count);
});

Then('the wave task tile {string} should show {string}', async function (this: ClarityWorld, title: string, text: string) {
  await expect(tiles(this).filter({ hasText: title })).toContainText(text);
});

Then('the wave task tiles should be in {int} column(s)', async function (this: ClarityWorld, columns: number) {
  await expect(tiles(this).first()).toBeVisible();
  const tops = await tiles(this).evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  const inFirstRow = tops.filter((t) => Math.abs(t - tops[0]) <= 2).length;
  expect(inFirstRow).toBe(Math.min(columns, tops.length));
});
