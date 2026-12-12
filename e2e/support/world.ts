import { setWorldConstructor, World, IWorldOptions, Before, After, BeforeAll, AfterAll } from '@cucumber/cucumber';
import { Browser, BrowserContext, Page, chromium } from '@playwright/test';

export const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:5173';

let browser: Browser;

export class ClarityWorld extends World {
  context!: BrowserContext;
  page!: Page;
  // Scratch space for passing state between steps within a scenario.
  lastWaveName?: string;

  constructor(options: IWorldOptions) {
    super(options);
  }
}

setWorldConstructor(ClarityWorld);

BeforeAll(async function () {
  browser = await chromium.launch({ headless: true });
});

AfterAll(async function () {
  await browser.close();
});

Before(async function (this: ClarityWorld) {
  this.context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  // Tests run against the dev server, which writes real backup files. Answer the
  // autosave calls here so test data never reaches the backup folder.
  await this.context.route('**/__clarity/autosave', (route) =>
    route.fulfill({ json: { ok: true, savedAt: new Date().toISOString() } })
  );
  await this.context.route('**/__clarity/saved', (route) => route.fulfill({ json: { ok: true } }));
  this.page = await this.context.newPage();
  await this.page.goto(BASE_URL);
  await this.page.evaluate(() => window.localStorage.clear());
});

After(async function (this: ClarityWorld) {
  await this.context.close();
});
