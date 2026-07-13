import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { ClarityWorld } from '../support/world';
import { seedState } from '../support/seed';

// The app falls back to built-in sample data whenever localStorage is
// empty, so every scenario starts from an explicit, fully empty state
// rather than relying on that sample data (which includes a pre-existing
// wave and categories that would make date/overlap scenarios non-deterministic).
Given('I have opened Clarity', async function (this: ClarityWorld) {
  await seedState(this.page, {});
  await this.page.waitForSelector('[data-testid="desktop-tab-nav"]');
});

Given('I am on the {string} tab', async function (this: ClarityWorld, tabName: string) {
  await this.page
    .getByTestId('desktop-tab-nav')
    .getByRole('button', { name: tabName, exact: true })
    .click();
});

// Shared delete-trigger step: works for both category rows and wave rows,
// since both render a data-testid row wrapper containing an
// aria-label="Delete category" / aria-label="Delete wave" button.
When('I click delete on {string}', async function (this: ClarityWorld, label: string) {
  const row = this.page
    .locator('[data-testid="category-item"], [data-testid="wave-item"]')
    .filter({ hasText: label })
    .first();
  await row.getByRole('button', { name: /^Delete (category|wave)$/ }).click();
});

When('I confirm the deletion in the dialog', async function (this: ClarityWorld) {
  await this.page.getByRole('button', { name: 'Delete', exact: true }).click();
});

When('I dismiss the confirmation dialog', async function (this: ClarityWorld) {
  await this.page.getByRole('button', { name: 'Cancel', exact: true }).click();
});
