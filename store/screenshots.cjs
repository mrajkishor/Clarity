// Takes the Store listing screenshots from the built app, using made-up data.
// Usage: npm run build && node store/screenshots.cjs
const { chromium } = require("@playwright/test");
const { pathToFileURL } = require("url");
const path = require("path");

const iso = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const task = (id, title, status, completion, importance) => ({
  id, title: `<p>${title}</p>`, comments: "", isExpanded: false, status, completion, importance, isHighlighted: false,
});
const categories = [
  { id: "c1", name: "<p>Health</p>", color: "#10b981", isExpanded: true, subCategories: [
    task("t1", "Morning walk, five days a week", "in-progress", 0.6, "high"),
    task("t2", "Book a dental check-up", "done", 1, "medium") ] },
  { id: "c2", name: "<p>Learning</p>", color: "#6366f1", isExpanded: true, subCategories: [
    task("t3", "Finish the photography course", "in-progress", 0.4, "medium"),
    task("t4", "Read two books on design", "on-hold", 0.2, "low") ] },
  { id: "c3", name: "<p>Home</p>", color: "#f59e0b", isExpanded: true, subCategories: [
    task("t5", "Repaint the study", "blocked", 0.1, "medium") ] },
];
const refs = [["t1", "c1"], ["t3", "c2"], ["t5", "c3"]].map(([subCategoryId, categoryId]) => ({ subCategoryId, categoryId }));
const wave = (id, name, from, to, extra) => ({
  id, name, startDate: iso(from), endDate: iso(to), majorGoals: "", retrospective: "", isExpanded: false,
  dataMode: "reference", subCategoryRefs: [], subCategorySnapshots: [], ...extra,
});
const state = {
  activeTab: "goals",
  goals: [{ id: "g1", content: "<h2>Feel strong and curious</h2><ul><li><p>Move every day</p></li><li><p>Learn one new craft this year</p></li><li><p>Keep a calm, tidy home</p></li></ul>" }],
  categories,
  waves: [
    wave("w1", "Wave 1 — Foundation", -6, 14, { isExpanded: true, majorGoals: "<p>Build a steady morning routine and finish the first course module.</p>", subCategoryRefs: refs }),
    wave("w2", "Wave 2 — Momentum", 15, 40, {}),
  ],
  notes: "",
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5, colorScheme: "light" });
  // Stands in for the desktop app's autosave so the header reads as it does there; nothing is written
  await page.addInitScript(() => {
    window.clarityDesktop = {
      autosave: async () => ({ ok: true, path: "Documents/Clarity/backupJson", savedAt: new Date().toISOString() }),
      listHistory: async () => ({ ok: true, entries: [] }),
    };
  });
  await page.goto(pathToFileURL(path.resolve(__dirname, "../dist/index.html")).href);
  const show = async (tab) => {
    await page.evaluate((s) => localStorage.setItem("rolling-waves-storage", JSON.stringify({ state: s, version: 0 })), { ...state, activeTab: tab });
    await page.reload();
    await page.waitForTimeout(1500);
  };
  const shot = (name) => page.screenshot({ path: path.join(__dirname, "screenshots", name + ".png") });

  await show("goals");
  await shot("1-goals");
  await show("tasks");
  await shot("2-tasks");
  await show("waves");
  await shot("3-waves");
  await page.getByTestId("task-view-tiles").first().click();
  await page.getByTestId("task-view-tiles").first().evaluate((e) => e.scrollIntoView({ block: "start" }));
  await page.mouse.wheel(0, -120);
  await page.waitForTimeout(800);
  await shot("4-wave-tasks");
  await show("goals");
  await page.getByTestId("goal-view-draw").click();
  const canvas = page.locator("canvas.interactive");
  await canvas.waitFor();
  await page.getByTestId("drawing-fullscreen").click();
  await page.waitForTimeout(800);
  const box = await canvas.boundingBox();
  const draw = async (key, x1, y1, x2, y2) => {
    await page.keyboard.press(key);
    await page.mouse.move(box.x + x1, box.y + y1);
    await page.mouse.down();
    await page.mouse.move(box.x + x2, box.y + y2, { steps: 6 });
    await page.mouse.up();
  };
  const label = async (x, y, text) => {
    await page.mouse.dblclick(box.x + x, box.y + y);
    await page.keyboard.type(text);
    await page.keyboard.press("Escape");
  };
  await page.mouse.click(box.x + 120, box.y + 520); // focus the board
  await draw("r", 240, 260, 440, 360);
  await label(340, 310, "Routine");
  await draw("r", 560, 260, 760, 360);
  await label(660, 310, "Skills");
  await draw("o", 880, 250, 1070, 370);
  await label(975, 310, "Goal");
  await draw("a", 450, 310, 550, 310);
  await draw("a", 770, 310, 870, 310);
  // Clear the selection; Escape here would leave full screen
  await page.mouse.click(box.x + 120, box.y + 520);
  await page.waitForTimeout(800);
  await shot("5-draw");
  await browser.close();
})();
