// Points the README at a released version. Run by the release workflow.
// Usage: node scripts/update-readme-release.cjs 1.3.1
const fs = require("fs");

const version = process.argv[2];
let text = fs.readFileSync("README.md", "utf8");

for (const [pattern, replacement] of [
  [/(\*\*Version:\*\* )\d+\.\d+\.\d+/, `$1${version}`],
  [/releases\/download\/v[\d.]+\/Clarity\.Setup\.\d+\.\d+\.\d+\.exe/, `releases/download/v${version}/Clarity.Setup.${version}.exe`],
]) {
  if (!pattern.test(text)) throw new Error(`README.md has no match for ${pattern}`);
  text = text.replace(pattern, replacement);
}
fs.writeFileSync("README.md", text);
