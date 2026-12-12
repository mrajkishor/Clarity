// Checks an installed copy of the desktop app: goals load, a drawing is saved,
// and autosave writes into the backup folder.
// Usage: node e2e/smoke-installed.cjs <path to Clarity.exe>
const { _electron } = require("@playwright/test");
const fs = require("fs");
const path = require("path");

(async () => {
  const app = await _electron.launch({ executablePath: process.argv[2] });
  const page = await app.firstWindow();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // Attached, not visible: a small screen shows the compact menu instead
  await page.getByTestId("desktop-tab-nav").waitFor({ state: "attached", timeout: 60000 });

  await page.evaluate(() =>
    localStorage.setItem(
      "rolling-waves-storage",
      JSON.stringify({
        state: { activeTab: "goals", goals: [{ id: "g1", content: "<p>Goal</p>" }], categories: [], waves: [], notes: "" },
        version: 0,
      }),
    ),
  );
  await page.reload();
  await page.getByTestId("goal-view-draw").click();
  const canvas = page.locator("canvas.interactive");
  await canvas.waitFor({ timeout: 60000 });
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  await page.mouse.click(box.x + 60, box.y + 120);
  await page.keyboard.press("r");
  await page.mouse.move(box.x + 200, box.y + 160);
  await page.mouse.down();
  await page.mouse.move(box.x + 320, box.y + 240, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(5000);

  const saved = await page.evaluate(
    () => JSON.parse(localStorage.getItem("rolling-waves-storage")).state.goals[0].drawing || "",
  );
  const documents = await app.evaluate(({ app }) => app.getPath("documents"));
  const exportsDir = path.join(documents, "Clarity", "backupJson", "exports");
  const backups = fs.existsSync(exportsDir) ? fs.readdirSync(exportsDir).filter((f) => f.endsWith(".json")) : [];
  const version = await app.evaluate(({ app }) => app.getVersion());
  await app.close();

  console.log({ version, drawingSaved: saved.includes("rectangle"), backups, errors });
  if (!saved.includes("rectangle") || !backups.length || errors.length) process.exit(1);
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
