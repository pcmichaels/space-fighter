import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/** Repository root (this file lives under `src/tests/`). */
const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

describe("data parity", () => {
  it("keeps root data/game-defaults.json aligned with src/packages/core/src/game-defaults.json", () => {
    const rootJson = readFileSync(join(repoRoot, "data", "game-defaults.json"), "utf8");
    const coreJson = readFileSync(
      join(repoRoot, "src", "packages", "core", "src", "game-defaults.json"),
      "utf8",
    );
    expect(JSON.parse(rootJson)).toEqual(JSON.parse(coreJson));
  });
});
