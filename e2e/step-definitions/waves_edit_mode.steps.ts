import { When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { ClarityWorld } from '../support/world';

const blockId: Record<string, string> = {
  'Major Goals': 'wave-major-goals',
  Retrospective: 'wave-retrospective',
};

const block = (w: ClarityWorld, name: string) => w.page.getByTestId(blockId[name]);
const notes = (w: ClarityWorld, title: string) =>
  w.page
    .locator('[data-testid="wave-tasks"] > div')
    .filter({ has: w.page.getByRole('heading', { name: title }) })
    .getByTestId('wave-task-notes');

const toolbarOf = (el: ReturnType<typeof block>) => el.getByRole('button', { name: 'Bold' });

When('I press Edit on the {string} block', async function (this: ClarityWorld, name: string) {
  await block(this, name).getByTestId('edit-toggle').click();
});

When('I press Done on the {string} block', async function (this: ClarityWorld, name: string) {
  await block(this, name).getByTestId('edit-toggle').click();
});

When('I type {string} into the {string} block', async function (this: ClarityWorld, text: string, name: string) {
  const editor = block(this, name).locator('.ProseMirror');
  await editor.click();
  await this.page.keyboard.type(text);
});

When('I press Edit on the notes of {string}', async function (this: ClarityWorld, title: string) {
  await notes(this, title).getByTestId('edit-toggle').click();
});

Then('the {string} block should not be in edit mode', async function (this: ClarityWorld, name: string) {
  await expect(block(this, name)).toHaveAttribute('data-editing', 'false');
});

Then('the {string} block should be in edit mode', async function (this: ClarityWorld, name: string) {
  await expect(block(this, name)).toHaveAttribute('data-editing', 'true');
});

Then('the {string} block should not show a formatting toolbar', async function (this: ClarityWorld, name: string) {
  await expect(toolbarOf(block(this, name))).toHaveCount(0);
});

Then('the {string} block should show a formatting toolbar', async function (this: ClarityWorld, name: string) {
  await expect(toolbarOf(block(this, name))).toBeVisible();
});

Then('the {string} text should not be editable', async function (this: ClarityWorld, name: string) {
  // An empty block shows a hint instead of an editor; otherwise the editor must be read-only
  const editor = block(this, name).locator('.ProseMirror');
  if ((await editor.count()) === 0) {
    await expect(block(this, name).getByTestId('empty-hint')).toBeVisible();
  } else {
    await expect(editor).toHaveAttribute('contenteditable', 'false');
  }
});

Then('the {string} text should be editable', async function (this: ClarityWorld, name: string) {
  await expect(block(this, name).locator('.ProseMirror')).toHaveAttribute('contenteditable', 'true');
});

Then('the {string} block should contain {string}', async function (this: ClarityWorld, name: string, text: string) {
  await expect(block(this, name)).toContainText(text);
});

Then('the notes of {string} should not show a formatting toolbar', async function (this: ClarityWorld, title: string) {
  await expect(toolbarOf(notes(this, title))).toHaveCount(0);
});

Then('the notes of {string} should show a formatting toolbar', async function (this: ClarityWorld, title: string) {
  await expect(toolbarOf(notes(this, title))).toBeVisible();
});
