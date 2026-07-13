import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { ClarityWorld } from '../support/world';
import { seedState, readState, makeCategory, makeSubCategory, makeWave, htmlWrap } from '../support/seed';

const LEGACY_COLOR_MAP: Record<string, string> = {
  sage: 'rgb(132, 204, 22)', // #84CC16
  sky: 'rgb(59, 130, 246)', // #3B82F6
  amber: 'rgb(245, 158, 11)', // #F59E0B
  rose: 'rgb(244, 63, 94)', // #F43F5E
  violet: 'rgb(139, 92, 246)', // #8B5CF6
  neutral: 'rgb(107, 114, 128)', // #6B7280
};

function categoryRow(world: ClarityWorld, text: string) {
  return world.page.locator('[data-testid="category-item"]').filter({ hasText: text });
}

// ---- Given: seed a category ----

Given('a category named {string} exists', async function (this: ClarityWorld, name: string) {
  await seedState(this.page, {
    activeTab: 'tasks',
    categories: [makeCategory({ name: htmlWrap(name) })],
  });
});

Given('a category exists with the legacy color {string}', async function (this: ClarityWorld, legacyColor: string) {
  await seedState(this.page, {
    activeTab: 'tasks',
    categories: [makeCategory({ name: htmlWrap('Legacy Category'), color: legacyColor })],
  });
});

Given(
  'a category {string} with sub-category {string} is attached to the active wave',
  async function (this: ClarityWorld, categoryName: string, subCategoryTitle: string) {
    const category = makeCategory({
      name: htmlWrap(categoryName),
      subCategories: [makeSubCategory({ title: htmlWrap(subCategoryTitle) })],
    });
    const subId = category.subCategories[0].id;

    const today = new Date().toISOString().split('T')[0];
    const end = new Date();
    end.setDate(end.getDate() + 10);

    const wave = makeWave({
      name: 'Active Wave',
      startDate: today,
      endDate: end.toISOString().split('T')[0],
      dataMode: 'reference',
      subCategoryRefs: [{ subCategoryId: subId, categoryId: category.id }],
    });

    await seedState(this.page, {
      activeTab: 'tasks',
      categories: [category],
      waves: [wave],
    });
  }
);

// ---- When: create / rename / recolor / delete ----

When('I click {string}', async function (this: ClarityWorld, buttonText: string) {
  await this.page.getByRole('button', { name: buttonText, exact: true }).click();
});

When('I name it {string}', async function (this: ClarityWorld, name: string) {
  const editor = this.page.locator('[data-testid="category-item"]').last().locator('.ProseMirror');
  await editor.click();
  await this.page.keyboard.type(name);
});

When('I rename the category to {string}', async function (this: ClarityWorld, newName: string) {
  const editor = this.page.locator('[data-testid="category-item"]').first().locator('.ProseMirror');
  await editor.click();
  await this.page.keyboard.press('Control+a');
  await this.page.keyboard.type(newName);
});

When('I open the color picker for {string}', async function (this: ClarityWorld, categoryName: string) {
  const row = categoryRow(this, categoryName);
  await row.getByRole('button', { name: 'Pick a color' }).click();
});

When('I enter the HEX value {string}', async function (this: ClarityWorld, hex: string) {
  const input = this.page.getByPlaceholder('#000000');
  await input.fill(hex);
  await this.page.keyboard.press('Escape');
});

When('I delete the category {string}', async function (this: ClarityWorld, categoryName: string) {
  const row = categoryRow(this, categoryName);
  await row.getByRole('button', { name: 'Delete category' }).click();
});

// ---- Then: assertions ----

Then('I should see a category card titled {string}', async function (this: ClarityWorld, name: string) {
  await expect(categoryRow(this, name)).toHaveCount(1);
});

Then('the category card should show {string}', async function (this: ClarityWorld, name: string) {
  await expect(categoryRow(this, name)).toHaveCount(1);
});

Then(`the category's accent color should match {string}`, async function (this: ClarityWorld, hex: string) {
  const state = await readState(this.page);
  const category = state.categories?.[0];
  expect(category?.color.toUpperCase()).toBe(hex.toUpperCase());
});

Then('the category should render with its associated sage color swatch', async function (this: ClarityWorld) {
  const swatch = this.page.locator('[data-testid="category-item"]').first().getByRole('button', { name: 'Pick a color' });
  const bg = await swatch.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(bg).toBe(LEGACY_COLOR_MAP.sage);
});

Then('the category {string} should no longer be visible', async function (this: ClarityWorld, name: string) {
  await expect(categoryRow(this, name)).toHaveCount(0);
});

Then('the category {string} should still be visible', async function (this: ClarityWorld, name: string) {
  await expect(categoryRow(this, name)).toHaveCount(1);
});

Then('the active wave should no longer list {string}', async function (this: ClarityWorld, subCategoryTitle: string) {
  const state = await readState(this.page);
  const wave = state.waves?.[0];
  const stillReferenced = wave?.subCategoryRefs?.some((ref) => {
    return state.categories?.some((cat) =>
      cat.subCategories.some((sub) => sub.id === ref.subCategoryId && sub.title.includes(subCategoryTitle))
    );
  });
  expect(stillReferenced).toBeFalsy();
});
