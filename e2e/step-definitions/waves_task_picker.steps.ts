import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { ClarityWorld } from '../support/world';
import { seedState, makeCategory, makeSubCategory, makeWave } from '../support/seed';

function isoFromToday(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const names = ['Ritual', 'IT', 'Govt', 'DropList', 'Reminders'];

Given(
  'there are {int} categories with {int} tasks each and a current wave',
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
    const wave = makeWave({ id: 'wave-now', name: 'Current Wave', startDate: isoFromToday(-2), endDate: isoFromToday(12) });
    await seedState(this.page, { activeTab: 'waves', categories, waves: [wave] });
  }
);

When('I open the Add Tasks picker', async function (this: ClarityWorld) {
  await this.page.getByRole('button', { name: 'Add Tasks' }).click();
  await expect(this.page.getByTestId('task-picker-list')).toBeVisible();
});

When('I search the picker for {string}', async function (this: ClarityWorld, text: string) {
  await this.page.getByTestId('task-picker-search').fill(text);
});

When('I scroll the picker to the bottom', async function (this: ClarityWorld) {
  await this.page.getByTestId('task-picker-list').evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
});

When('I pick the task {string}', async function (this: ClarityWorld, title: string) {
  await this.page.getByTestId('task-picker-item').filter({ hasText: title }).click();
});

Then('the picker should list {int} tasks', async function (this: ClarityWorld, count: number) {
  await expect(this.page.getByTestId('task-picker-item')).toHaveCount(count);
});

Then('the picker should say {string}', async function (this: ClarityWorld, text: string) {
  await expect(this.page.getByTestId('task-picker-count')).toHaveText(text);
});

Then('the task {string} should be visible in the picker', async function (this: ClarityWorld, title: string) {
  const item = this.page.getByTestId('task-picker-item').filter({ hasText: title });
  await expect(item).toBeInViewport();
});

Then('the picker should show the no-match message', async function (this: ClarityWorld) {
  await expect(this.page.getByTestId('task-picker-empty')).toBeVisible();
});

Then('the wave should show {int} tasks', async function (this: ClarityWorld, count: number) {
  await expect(this.page.getByTestId('wave-item').first()).toContainText(`${count} tasks`);
});

Then('the picker should be fully inside the screen', async function (this: ClarityWorld) {
  const box = await this.page.getByRole('dialog').boundingBox();
  const vp = this.page.viewportSize()!;
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(vp.width);
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height).toBeLessThanOrEqual(vp.height);
});

const category = (w: ClarityWorld, name: string) =>
  w.page.getByTestId('task-picker-category').filter({ has: w.page.getByRole('button', { name: new RegExp(`^(Collapse|Expand) ${name}$`) }) });

When('I collapse the category {string}', async function (this: ClarityWorld, name: string) {
  await this.page.getByRole('button', { name: `Collapse ${name}` }).click();
});

When('I expand the category {string}', async function (this: ClarityWorld, name: string) {
  await this.page.getByRole('button', { name: `Expand ${name}` }).click();
});

When('I pick every task in the category {string}', async function (this: ClarityWorld, name: string) {
  await category(this, name).getByTestId('task-picker-category-select').click();
});

Then('the picker should show {int} categories', async function (this: ClarityWorld, count: number) {
  await expect(this.page.getByTestId('task-picker-category')).toHaveCount(count);
});

Then('the category {string} should show {string}', async function (this: ClarityWorld, name: string, text: string) {
  await expect(category(this, name).getByTestId('task-picker-category-toggle')).toContainText(text);
});

Then('the category {string} checkbox should be {string}', async function (this: ClarityWorld, name: string, state: string) {
  await expect(category(this, name).getByTestId('task-picker-category-select')).toHaveAttribute('aria-checked', state);
});
