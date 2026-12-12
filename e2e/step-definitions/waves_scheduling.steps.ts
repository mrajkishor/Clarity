import { When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { ClarityWorld } from '../support/world';
import { resolveDate } from '../support/seed';

const items = (w: ClarityWorld) => w.page.locator('[data-testid="wave-item"]');

// The date inputs hold local calendar days, so compare with local ones
function localIso(expr: string): string {
  const m = expr.match(/^(\d+) days from now$/);
  if (!m && expr !== 'today') return resolveDate(expr);
  const d = new Date();
  d.setDate(d.getDate() + (m ? Number(m[1]) : 0));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

When('I add a new wave with the New Wave button', async function (this: ClarityWorld) {
  const before = await items(this).count();
  await this.page.getByTestId('add-wave-button').click();
  await expect(items(this)).toHaveCount(before + 1);
});

When('I set the start date of the newest wave to {}', async function (this: ClarityWorld, expr: string) {
  await items(this).last().getByTestId('wave-start-date').fill(localIso(expr));
});

Then('no date error should be shown', async function (this: ClarityWorld) {
  await expect(this.page.getByText(/Dates overlap|Start date must be before end date|Invalid date range|Cannot create wave/)).toHaveCount(0);
});

Then('the newest wave should start {} and end {}', async function (this: ClarityWorld, start: string, end: string) {
  const row = items(this).last();
  await expect(row.getByTestId('wave-start-date')).toHaveValue(localIso(start));
  await expect(row.getByTestId('wave-end-date')).toHaveValue(localIso(end));
});

Then('{int} waves should be listed', async function (this: ClarityWorld, count: number) {
  await expect(items(this)).toHaveCount(count);
});
