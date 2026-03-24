import { describe, expect, it } from "vitest";
import type { GameDefaults } from "@space-fighter/core";
import {
  CORE_PACKAGE_VERSION,
  SpaceFighterGame,
  emptyInputIntent,
  gameDefaults,
} from "@space-fighter/core";

describe("SpaceFighterGame (phases 3–5)", () => {
  it("runs steps without throwing", () => {
    const game = new SpaceFighterGame(gameDefaults);
    for (let i = 0; i < 30; i++) {
      game.step(1 / 60, emptyInputIntent);
    }
    const s = game.getSnapshot();
    expect(s.playerHp).toBeGreaterThan(0);
    expect(s.earthHp).toBeGreaterThan(0);
  });

  it("applies thrust (player moves over time)", () => {
    const game = new SpaceFighterGame(gameDefaults);
    const before = game.getSnapshot().playerPosition;
    for (let i = 0; i < 120; i++) {
      game.step(1 / 60, { thrust: true, rotateLeft: false, rotateRight: false, fire: false });
    }
    const after = game.getSnapshot().playerPosition;
    expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeGreaterThan(20);
  });

  it("reports core package version", () => {
    expect(CORE_PACKAGE_VERSION).toBe("0.3.0");
  });

  it("stops spawning waves after wavesToWin (fast timer)", () => {
    const fast: GameDefaults = {
      ...gameDefaults,
      waves: { ...gameDefaults.waves, spawnIntervalSeconds: 0.04 },
      session: { ...gameDefaults.session, wavesToWin: 3 },
    };
    const game = new SpaceFighterGame(fast);
    for (let i = 0; i < 400; i++) {
      game.step(1 / 60, emptyInputIntent);
    }
    expect(game.getSnapshot().waveIndex).toBe(3);
  });
});
