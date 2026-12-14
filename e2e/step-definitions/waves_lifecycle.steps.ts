import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { ClarityWorld } from '../support/world';
import { seedState, readState, makeWave, makeCategory, makeSubCategory, resolveDate } from '../support/seed';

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

// ---- Waves that started or ended while the app was closed ----

const workCategory = () =>
  makeCategory({
    id: 'c1',
    name: 'Work',
    subCategories: [makeSubCategory({ id: 's1', title: 'Old task' }), makeSubCategory({ id: 's2', title: 'New task' })],
  });

const storedWave = async (world: ClarityWorld) => (await readState(world.page)).waves![0];

Given('an ended wave still holds a live task', async function (this: ClarityWorld) {
  const wave = makeWave({
    name: 'Ended',
    startDate: resolveDate('20 days ago'),
    endDate: resolveDate('2 days ago'),
    subCategoryRefs: [{ subCategoryId: 's1', categoryId: 'c1' }],
  });
  await seedState(this.page, { activeTab: 'waves', categories: [workCategory()], waves: [wave] });
});

Then('that wave should hold a snapshot of the task', async function (this: ClarityWorld) {
  await expect.poll(async () => (await storedWave(this)).dataMode).toBe('snapshot');
  const wave = await storedWave(this);
  expect(wave.subCategoryRefs).toEqual([]);
  expect((wave.subCategorySnapshots as { id: string }[]).map((s) => s.id)).toEqual(['s1']);
});

Given('a started wave still holds a snapshot and a task added since', async function (this: ClarityWorld) {
  const wave = makeWave({
    name: 'Started',
    startDate: resolveDate('2 days ago'),
    endDate: resolveDate('10 days from now'),
    dataMode: 'snapshot',
    subCategoryRefs: [{ subCategoryId: 's2', categoryId: 'c1' }],
    subCategorySnapshots: [{ ...makeSubCategory({ id: 's1', title: 'Old task' }), categoryId: 'c1' }],
  });
  await seedState(this.page, { activeTab: 'waves', categories: [workCategory()], waves: [wave] });
});

Then('that wave should hold both tasks live', async function (this: ClarityWorld) {
  await expect.poll(async () => (await storedWave(this)).dataMode).toBe('reference');
  const wave = await storedWave(this);
  expect(wave.subCategoryRefs!.map((r) => r.subCategoryId)).toEqual(['s1', 's2']);
});

Given('a ritual task marked done earlier', async function (this: ClarityWorld) {
  const rituals = makeCategory({
    id: 'c-rituals',
    name: 'Rituals',
    subCategories: [makeSubCategory({ id: 'r1', title: 'Exercise', status: 'done', completion: 1 })],
  });
  await seedState(this.page, { activeTab: 'waves', categories: [rituals], waves: [] });
});

When('I add the first wave', async function (this: ClarityWorld) {
  await this.page.getByTestId('add-wave-button').click();
});

Then('the ritual task should be back in progress at 0 percent', async function (this: ClarityWorld) {
  const task = async () => (await readState(this.page)).categories![0].subCategories[0];
  await expect.poll(async () => (await task()).status).toBe('in-progress');
  expect((await task()).completion).toBe(0);
});

When(
  /^I move the end of "([^"]+)" to (.+) and (cancel|reopen)$/,
  async function (this: ClarityWorld, name: string, end: string, answer: string) {
    await waveRow(this, name).getByTestId('wave-end-date').fill(resolveDate(end));
    await this.page.getByRole('alertdialog').getByRole('button', { name: new RegExp(answer, 'i') }).click();
  }
);
