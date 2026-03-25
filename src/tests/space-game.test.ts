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

  it("rotate right increases rotation (clockwise on screen with +y down)", () => {
    const game = new SpaceFighterGame(gameDefaults);
    const before = game.getSnapshot().playerRotation;
    for (let i = 0; i < 30; i++) {
      game.step(1 / 60, { thrust: false, rotateLeft: false, rotateRight: true, fire: false });
    }
    expect(game.getSnapshot().playerRotation).toBeGreaterThan(before);
  });

  it("rotate left decreases rotation (counter-clockwise on screen with +y down)", () => {
    const game = new SpaceFighterGame(gameDefaults);
    const before = game.getSnapshot().playerRotation;
    for (let i = 0; i < 30; i++) {
      game.step(1 / 60, { thrust: false, rotateLeft: true, rotateRight: false, fire: false });
    }
    expect(game.getSnapshot().playerRotation).toBeLessThan(before);
  });

  it("camera matches player after reset and while moving (viewport centered on ship)", () => {
    const game = new SpaceFighterGame(gameDefaults);
    let snap = game.getSnapshot();
    expect(snap.camera.centerX).toBeCloseTo(snap.playerPosition.x);
    expect(snap.camera.centerY).toBeCloseTo(snap.playerPosition.y);
    const thrust = { thrust: true, rotateLeft: true, rotateRight: false, fire: false };
    for (let i = 0; i < 400; i++) {
      game.step(1 / 60, thrust);
    }
    snap = game.getSnapshot();
    expect(snap.camera.centerX).toBeCloseTo(snap.playerPosition.x);
    expect(snap.camera.centerY).toBeCloseTo(snap.playerPosition.y);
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
