import { readFile } from 'node:fs/promises';
import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { ClarityWorld } from '../support/world';
import { seedState, readState } from '../support/seed';

const goal = (w: ClarityWorld, n: number) => w.page.getByTestId('goal-card').nth(n - 1);
const board = (w: ClarityWorld, n: number) => goal(w, n).getByTestId('goal-drawing');
const savedGoals = async (w: ClarityWorld) =>
  ((await readState(w.page)).goals || []) as { id: string; drawing?: string }[];

Given('I have opened Clarity on the Goals tab with {int} text goals', async function (this: ClarityWorld, count: number) {
  const goals = Array.from({ length: count }, (_, i) => ({ id: `goal-${i + 1}`, content: `<p>Goal ${i + 1}</p>` }));
  await seedState(this.page, { activeTab: 'goals', goals });
  await expect(this.page.getByTestId('goal-card')).toHaveCount(count);
});

When('I switch goal {int} to {string}', async function (this: ClarityWorld, n: number, view: string) {
  await goal(this, n).getByTestId(`goal-view-${view}`).click();
});

When('I draw a rectangle on goal {int}', { timeout: 30000 }, async function (this: ClarityWorld, n: number) {
  const canvas = board(this, n).locator('canvas.interactive');
  await expect(canvas).toBeVisible({ timeout: 20000 });
  await canvas.scrollIntoViewIfNeeded();
  const box = (await canvas.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await this.page.mouse.click(x - 60, y + 90); // focus the board
  await this.page.keyboard.press('r');
  await this.page.mouse.move(x - 50, y - 30);
  await this.page.mouse.down();
  await this.page.mouse.move(x + 50, y + 40, { steps: 8 });
  await this.page.mouse.up();
});

When('I delete goal {int}', async function (this: ClarityWorld, n: number) {
  await goal(this, n).getByRole('button', { name: 'Delete goal' }).click();
});

When('I reload the goals page', async function (this: ClarityWorld) {
  await this.page.reload();
  await expect(this.page.getByTestId('goal-card').first()).toBeVisible();
});

Then('goal {int} should show the text editor', async function (this: ClarityWorld, n: number) {
  await expect(goal(this, n).getByTestId('goal-text')).toBeVisible();
});

Then('goal {int} should not show the text editor', async function (this: ClarityWorld, n: number) {
  await expect(goal(this, n).getByTestId('goal-text')).toHaveCount(0);
});

Then('goal {int} should show a drawing board', { timeout: 30000 }, async function (this: ClarityWorld, n: number) {
  await expect(board(this, n).locator('canvas.interactive')).toBeVisible({ timeout: 20000 });
});

Then('goal {int} should not show a drawing board', async function (this: ClarityWorld, n: number) {
  await expect(board(this, n)).toHaveCount(0);
});

Then('goal {int} should have a saved drawing with {int} shape(s)', async function (this: ClarityWorld, n: number, shapes: number) {
  await expect
    .poll(async () => {
      const drawing = (await savedGoals(this))[n - 1]?.drawing;
      return drawing ? JSON.parse(drawing).elements.length : 0;
    }, { timeout: 4000 })
    .toBe(shapes);
});

Then('goal {int} should have no saved drawing', async function (this: ClarityWorld, n: number) {
  expect((await savedGoals(this))[n - 1]?.drawing || '').toBe('');
});

Then('no saved goal should have a drawing', async function (this: ClarityWorld) {
  await expect.poll(async () => (await savedGoals(this)).filter((g) => g.drawing).length).toBe(0);
});

Then('the drawing fonts should be available from the app', async function (this: ClarityWorld) {
  await expect
    .poll(() => this.page.evaluate(() => (window as unknown as { EXCALIDRAW_ASSET_PATH?: string }).EXCALIDRAW_ASSET_PATH ?? ''))
    .toBe(new URL('excalidraw/', this.page.url()).href);
  const res = await this.page.request.get(new URL('excalidraw/fonts/Virgil/Virgil-Regular.woff2', this.page.url()).href);
  expect(res.ok()).toBe(true);
  expect(res.headers()['content-type']).not.toContain('text/html');
});

Given('everything outside this app is blocked', async function (this: ClarityWorld) {
  const appHost = new URL(this.page.url()).host;
  await this.context.route(
    (url) => /^https?:$/.test(url.protocol) && url.host !== appHost,
    (route) => route.abort('internetdisconnected')
  );
});

let exported = '';

When('I export a backup', async function (this: ClarityWorld) {
  const [download] = await Promise.all([
    this.page.waitForEvent('download'),
    this.page.getByRole('button', { name: 'Export' }).click(),
  ]);
  exported = await readFile(await download.path(), 'utf8');
  expect(JSON.parse(exported).data.goals[0].drawing).toContain('rectangle');
});

When('I import the exported backup', async function (this: ClarityWorld) {
  await this.page.locator('input[type="file"][accept=".json"]').setInputFiles({
    name: 'clarity_backup_round_trip.json',
    mimeType: 'application/json',
    buffer: Buffer.from(exported),
  });
  await this.page.getByRole('button', { name: 'Restore backup' }).click();
});

Then('goal {int} should offer only the {string} and {string} views', async function (this: ClarityWorld, n: number, a: string, b: string) {
  const buttons = goal(this, n).getByRole('group', { name: 'Goal editor' }).getByRole('button');
  await expect(buttons).toHaveText([a, b]);
});

When('I turn on full screen for goal {int}', { timeout: 30000 }, async function (this: ClarityWorld, n: number) {
  await expect(board(this, n).locator('canvas.interactive')).toBeVisible({ timeout: 20000 });
  await board(this, n).getByTestId('drawing-fullscreen').click();
});

When('I turn off full screen for goal {int}', async function (this: ClarityWorld, n: number) {
  await board(this, n).getByTestId('drawing-fullscreen').click();
});

When('I press Escape', async function (this: ClarityWorld) {
  await this.page.keyboard.press('Escape');
});

Then('the drawing of goal {int} should cover the whole screen', async function (this: ClarityWorld, n: number) {
  await expect(board(this, n)).toHaveAttribute('data-fullscreen', 'true');
  const viewport = this.page.viewportSize()!;
  await expect.poll(() => board(this, n).boundingBox()).toEqual({ x: 0, y: 0, ...viewport });
  // Nothing from the page sits on top of it: check the corners and the middle
  const covered = await board(this, n).evaluate((el) =>
    [[5, 5], [innerWidth - 5, 5], [5, innerHeight - 5], [innerWidth - 5, innerHeight - 5], [innerWidth / 2, innerHeight / 2]]
      .every(([x, y]) => el.contains(document.elementFromPoint(x, y)))
  );
  expect(covered).toBe(true);
});

Then('the drawing of goal {int} should be back inside its card', async function (this: ClarityWorld, n: number) {
  await expect(board(this, n)).toHaveAttribute('data-fullscreen', 'false');
  const card = (await goal(this, n).boundingBox())!;
  const box = (await board(this, n).boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(card.x);
  expect(box.width).toBeLessThanOrEqual(card.width);
  // A card that can scroll may be left scrolled after full screen, hiding part
  // of the board. overflow: hidden still allows that; clip does not
  await expect(goal(this, n)).toHaveCSS("overflow", "clip");
});
