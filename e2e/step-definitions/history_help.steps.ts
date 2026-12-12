import { When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { ClarityWorld } from '../support/world';

When('I open the History panel', async function (this: ClarityWorld) {
  await this.page.getByTestId('history-button').click();
  await expect(this.page.getByTestId('history-panel')).toBeVisible();
});

Then('the History help should be folded away', async function (this: ClarityWorld) {
  await expect(this.page.getByTestId('history-help').getByRole('heading')).toHaveCount(0);
});

When('I press {string} in the History panel', async function (this: ClarityWorld, label: string) {
  await this.page.getByTestId('history-panel').getByText(label).click();
});

Then(
  'the History help should explain {string} and {string}',
  async function (this: ClarityWorld, first: string, second: string) {
    const help = this.page.getByTestId('history-help');
    await expect(help.getByRole('heading', { name: first })).toBeVisible();
    await expect(help.getByRole('heading', { name: second })).toBeVisible();
  }
);
