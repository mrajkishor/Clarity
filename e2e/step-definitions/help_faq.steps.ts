import { When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { ClarityWorld } from '../support/world';

let question = '';

When('I press the Help button', async function (this: ClarityWorld) {
  await this.page.getByTestId('help-button').click();
});

Then('I should see the question {string}', async function (this: ClarityWorld, text: string) {
  question = text;
  await expect(this.page.getByTestId('faq').getByRole('button', { name: text })).toBeVisible();
});

When('I open that question', async function (this: ClarityWorld) {
  await this.page.getByRole('button', { name: question }).click();
});

Then('the answer should mention {string}', async function (this: ClarityWorld, text: string) {
  await expect(this.page.getByTestId('faq').getByRole('region', { name: question })).toContainText(text);
});
