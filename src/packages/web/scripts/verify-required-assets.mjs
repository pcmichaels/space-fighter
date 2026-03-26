import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const required = [
  path.resolve(__dirname, "../../mobile/assets/player-spaceship.png"),
  path.resolve(__dirname, "../../mobile/assets/alien-missile.png"),
];

const missing = required.filter((p) => !fs.existsSync(p));

if (missing.length > 0) {
  console.error("Missing required copied assets for web build:");
  for (const p of missing) console.error(` - ${p}`);
  console.error(
    "Run .\\utils\\copy-assets.ps1 from repo root, then retry the build.",
  );
  process.exit(1);
}

console.log("Required copied assets present.");
