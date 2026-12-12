import { When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { ClarityWorld } from '../support/world';

When('I sort waves by {string}', async function (this: ClarityWorld, label: string) {
  await this.page.getByTestId('wave-sort').selectOption({ label });
});

When('I filter waves by {string}', async function (this: ClarityWorld, status: string) {
  await this.page.getByTestId(`wave-filter-${status}`).click();
});

When('I delete every wave that is shown', async function (this: ClarityWorld) {
  const rows = this.page.getByTestId('wave-item');
  while ((await rows.count()) > 0) {
    await rows.first().getByRole('button', { name: 'Delete wave' }).click();
    await this.page.getByRole('button', { name: 'Delete', exact: true }).click();
  }
});

Then('the waves should be listed in this order: {}', async function (this: ClarityWorld, names: string) {
  const expected = names.split(',').map((n) => n.trim());
  await expect(this.page.getByTestId('wave-item')).toHaveCount(expected.length);
  const actual = await this.page.getByTestId('wave-name').allInnerTexts();
  expect(actual.map((t) => t.trim())).toEqual(expected);
});

Then('the {string} filter should show {int} waves', async function (this: ClarityWorld, status: string, count: number) {
  await expect(this.page.getByTestId(`wave-filter-${status}`)).toContainText(String(count));
});

Then('I should see the empty filter message', async function (this: ClarityWorld) {
  await expect(this.page.getByTestId('wave-filter-empty')).toBeVisible();
});

When('I switch to the {string} tab and back to the {string} tab', async function (this: ClarityWorld, other: string, back: string) {
  const nav = this.page.getByTestId('desktop-tab-nav');
  await nav.getByRole('button', { name: other, exact: true }).click();
  await expect(this.page.getByTestId('wave-sort')).toHaveCount(0);
  await nav.getByRole('button', { name: back, exact: true }).click();
});

When('I reload the page', async function (this: ClarityWorld) {
  await this.page.reload();
  await expect(this.page.getByTestId('wave-sort')).toBeVisible();
});

Then('the sort should still be {string}', async function (this: ClarityWorld, label: string) {
  await expect(this.page.getByTestId('wave-sort').locator('option:checked')).toHaveText(label);
});

Then('the {string} filter should be selected', async function (this: ClarityWorld, status: string) {
  await expect(this.page.getByTestId(`wave-filter-${status}`)).toHaveAttribute('aria-pressed', 'true');
});
