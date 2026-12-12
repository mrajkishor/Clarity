// Sets the app version everywhere. Merging a new version into main releases it.
// Usage: node scripts/set-version.cjs 1.3.1
const fs = require("fs");

const version = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(version || "")) {
  console.error("Usage: node scripts/set-version.cjs <major.minor.patch>");
  process.exit(1);
}

for (const file of ["package.json", "package-lock.json", "desktop/package.json", "desktop/package-lock.json"]) {
  const raw = fs.readFileSync(file, "utf8");
  const eol = raw.includes("\r\n") ? "\r\n" : "\n";
  const json = JSON.parse(raw);
  for (const entry of [json, json.packages?.[""]]) {
    if (!entry) continue;
    entry.version = version;
    if (/^clarity v/.test(entry.name)) entry.name = `clarity v${version}`;
  }
  fs.writeFileSync(file, JSON.stringify(json, null, 2).replace(/\n/g, eol) + eol);
}
console.log(`Version set to ${version}`);
