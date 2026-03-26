import { describe, expect, it } from "vitest";
import type { EntityId, GameDefaults } from "@space-fighter/core";
import {
  CollisionLayer,
  CORE_PACKAGE_VERSION,
  SpaceFighterGame,
  combineLayers,
  earthLineYWorld,
  emptyInputIntent,
  gameDefaults,
  vec2,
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

  it("Earth HP is the sum of building HP after reset", () => {
    const g = gameDefaults;
    const expected = g.earth.buildings.count * g.earth.buildings.hitPointsEach;
    const game = new SpaceFighterGame(gameDefaults);
    expect(game.getSnapshot().earthHp).toBe(expected);
  });

  it("bomb crossing the Earth line damages a building (reduces Earth HP)", () => {
    const game = new SpaceFighterGame(gameDefaults);
    const before = game.getSnapshot().earthHp;
    const lineY = earthLineYWorld(gameDefaults);
    const bx = gameDefaults.world.width / 2;
    game.world.spawn({
      transform: { position: vec2(bx, lineY + 8), rotation: 0 },
      velocity: { linear: vec2(0, 0), rotation: 0 },
      collision: {
        shape: { kind: "circle", circle: { radius: gameDefaults.aliens.bomber.bombRadius } },
        layer: CollisionLayer.Bomb,
        mask: combineLayers(CollisionLayer.Earth, CollisionLayer.Player),
      },
      role: {
        kind: "bomb",
        damage: gameDefaults.aliens.bomber.bombDamageToEarth,
        timeLeft: 99,
        ownerId: 999 as EntityId,
      },
    });
    game.step(1 / 60, emptyInputIntent);
    expect(game.getSnapshot().earthHp).toBe(before - gameDefaults.aliens.bomber.bombDamageToEarth);
  });

  it("applies score penalty when a building is destroyed", () => {
    const cfg: GameDefaults = {
      ...gameDefaults,
      earth: {
        ...gameDefaults.earth,
        buildings: {
          count: 1,
          halfWidth: 5000,
          halfHeight: 40,
          hitPointsEach: 1,
          edgePadding: 0,
        },
      },
      session: {
        ...gameDefaults.session,
        scoreEarthBuildingDestroyed: -4,
        wavesToWin: 0,
      },
    };
    const game = new SpaceFighterGame(cfg);
    expect(game.getSnapshot().earthHp).toBe(1);
    const lineY = earthLineYWorld(cfg);
    game.world.spawn({
      transform: { position: vec2(cfg.world.width / 2, lineY + 8), rotation: 0 },
      velocity: { linear: vec2(0, 0), rotation: 0 },
      collision: {
        shape: { kind: "circle", circle: { radius: cfg.aliens.bomber.bombRadius } },
        layer: CollisionLayer.Bomb,
        mask: combineLayers(CollisionLayer.Earth, CollisionLayer.Player),
      },
      role: {
        kind: "bomb",
        damage: cfg.aliens.bomber.bombDamageToEarth,
        timeLeft: 99,
        ownerId: 999 as EntityId,
      },
    });
    game.step(1 / 60, emptyInputIntent);
    expect(game.getSnapshot().earthHp).toBe(0);
    expect(game.getSnapshot().score).toBe(-4);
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
