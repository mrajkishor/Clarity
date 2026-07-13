import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { ClarityWorld } from '../support/world';
import { seedState, readState, makeWave, resolveDate } from '../support/seed';

function waveRow(world: ClarityWorld, name: string) {
  return world.page.locator('[data-testid="wave-item"]').filter({ hasText: name });
}

async function appendWave(world: ClarityWorld, name: string, startDate: string, endDate: string) {
  const current = await readState(world.page);
  const waves = current.waves || [];
  waves.push(makeWave({ name, startDate, endDate }));
  await seedState(world.page, { ...current, activeTab: 'waves', waves });
}

async function createWaveViaUI(world: ClarityWorld, name: string, startTarget: string, endTarget: string) {
  const before = await world.page.locator('[data-testid="wave-item"]').count();
  await world.page.getByTestId('add-wave-button').click();
  await expect(world.page.locator('[data-testid="wave-item"]')).toHaveCount(before + 1);

  const row = world.page.locator('[data-testid="wave-item"]').nth(before);

  const nameWrapper = row.getByTestId('wave-name');
  await nameWrapper.click();
  const nameInput = nameWrapper.locator('input');
  await nameInput.fill(name);
  await nameInput.press('Enter');

  // Set end before start: the store validates each field edit independently,
  // and setting end first keeps the range self-consistent while typing.
  await row.getByTestId('wave-end-date').fill(endTarget);
  await row.getByTestId('wave-start-date').fill(startTarget);

  world.lastWaveName = name;
}

// ---- Given ----

// Dates in these feature files are unquoted (e.g. "from 2026-07-01 to
// 2026-07-15", "30 days from now"), so Cucumber Expression {string} (which
// only matches quoted text) can't capture them — these steps use regex
// patterns instead, splitting on the literal " to " / " on " anchors.

Given(/^there are no existing waves in the date range (.+) to (.+)$/, async function (this: ClarityWorld, _start: string, _end: string) {
  await seedState(this.page, { activeTab: 'waves', waves: [] });
});

Given(
  /^a wave "([^"]+)" exists from (.+) to (.+)$/,
  async function (this: ClarityWorld, name: string, startStr: string, endStr: string) {
    await appendWave(this, name, resolveDate(startStr), resolveDate(endStr));
  }
);

// ---- When ----

When(
  /^I create a wave named "([^"]+)" from (.+) to (.+)$/,
  async function (this: ClarityWorld, name: string, startStr: string, endStr: string) {
    await createWaveViaUI(this, name, resolveDate(startStr), resolveDate(endStr));
  }
);

When(
  /^I attempt to create a wave named "([^"]+)" from (.+) to (.+)$/,
  async function (this: ClarityWorld, name: string, startStr: string, endStr: string) {
    await createWaveViaUI(this, name, resolveDate(startStr), resolveDate(endStr));
  }
);

When(/^I edit "([^"]+)" to start on (.+)$/, async function (this: ClarityWorld, name: string, startStr: string) {
  const row = waveRow(this, name);
  await row.getByTestId('wave-start-date').fill(resolveDate(startStr));
});

// ---- Then ----

Then('the wave {string} should be created successfully', async function (this: ClarityWorld, name: string) {
  await expect(waveRow(this, name)).toHaveCount(1);
});

Then('the wave creation should fail with an error containing {string}', async function (this: ClarityWorld, errorSubstring: string) {
  await expect(this.page.getByText(errorSubstring, { exact: false }).first()).toBeVisible();
});

Then('the update should fail with an error containing {string}', async function (this: ClarityWorld, errorSubstring: string) {
  await expect(this.page.getByText(errorSubstring, { exact: false }).first()).toBeVisible();
});

Then('the wave {string} should show status {string}', async function (this: ClarityWorld, name: string, status: string) {
  const labels: Record<string, string> = {
    planned: 'Planned',
    'in-progress': 'In Progress',
    completed: 'Completed',
  };
  await expect(waveRow(this, name)).toContainText(labels[status] || status);
});

Then(/^"([^"]+)" should still start on (.+)$/, async function (this: ClarityWorld, name: string, expectedStart: string) {
  const row = waveRow(this, name);
  await expect(row.getByTestId('wave-start-date')).toHaveValue(resolveDate(expectedStart));
});

Then('the wave {string} should no longer be visible', async function (this: ClarityWorld, name: string) {
  await expect(waveRow(this, name)).toHaveCount(0);
});
