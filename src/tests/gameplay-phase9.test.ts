import { describe, expect, it } from "vitest";
import type { Entity, EntityId, GameDefaults } from "@space-fighter/core";
import {
  CollisionLayer,
  SpaceFighterGame,
  applyDifficultyPreset,
  earthCenterWorld,
  earthLineYWorld,
  emptyInputIntent,
  gameDefaults,
  isInAtmosphere,
  vec2,
} from "@space-fighter/core";

function findPlayerEntity(world: { sortedEntityIds(): Iterable<EntityId>; get(id: EntityId): Entity | undefined }): Entity {
  for (const id of world.sortedEntityIds()) {
    const e = world.get(id);
    if (e?.role?.kind === "player") return e;
  }
  throw new Error("expected player entity");
}

function countFighterMissilesForOwner(
  world: { sortedEntityIds(): Iterable<EntityId>; get(id: EntityId): Entity | undefined },
  ownerId: EntityId,
): number {
  let n = 0;
  for (const id of world.sortedEntityIds()) {
    const e = world.get(id);
    if (e?.role?.kind === "alienMissile" && e.role.ownerId === ownerId) n += 1;
  }
  return n;
}

function firstTransportY(
  world: { sortedEntityIds(): Iterable<EntityId>; get(id: EntityId): Entity | undefined },
): number {
  for (const id of world.sortedEntityIds()) {
    const e = world.get(id);
    if (e?.role?.kind === "transport") return e.transform.position.y;
  }
  throw new Error("expected transport");
}

describe("Phase 9 gameplay rules (unit)", () => {
  it("applies atmosphere sink and drag while the player is in the atmosphere band", () => {
    const game = new SpaceFighterGame(gameDefaults);
    const g = gameDefaults;
    const pl = findPlayerEntity(game.world);
    const lineY = earthLineYWorld(g);
    const midAtm = lineY - g.earth.atmosphereHeight / 2;
    pl.transform.position = vec2(earthCenterWorld(g).x, midAtm);
    pl.velocity.linear = vec2(100, -30);
    expect(isInAtmosphere(pl.transform.position, g)).toBe(true);
    const vy0 = pl.velocity.linear.y;
    game.step(1 / 60, emptyInputIntent);
    expect(pl.velocity.linear.y).toBeGreaterThan(vy0);
  });

  it("does not spawn more fighter missiles than maxSimultaneousMissiles when already at the cap", () => {
    const base: GameDefaults = {
      ...gameDefaults,
      session: { ...gameDefaults.session, wavesToWin: 99 },
      waves: { ...gameDefaults.waves, spawnIntervalSeconds: 99999 },
      aliens: {
        ...gameDefaults.aliens,
        fighter: {
          ...gameDefaults.aliens.fighter,
          maxSimultaneousMissiles: 2,
          missileCooldownSeconds: 0,
          missileEngagementRangeWorldUnits: 50000,
        },
      },
    };
    const game = new SpaceFighterGame(base);
    const pp = game.getSnapshot().playerPosition;
    const tid = game.world.spawn({
      transform: { position: vec2(pp.x + 200, pp.y), rotation: 0 },
      velocity: { linear: vec2(0, 0), rotation: 0 },
      collision: {
        shape: { kind: "aabb", aabb: { halfWidth: 48, halfHeight: 32 } },
        layer: CollisionLayer.Alien,
        mask: CollisionLayer.PlayerBullet,
      },
      role: { kind: "transport", hp: 18 },
    });
    const fid = game.world.spawn({
      transform: { position: vec2(pp.x + 200, pp.y), rotation: 0 },
      velocity: { linear: vec2(0, 0), rotation: 0 },
      collision: {
        shape: { kind: "circle", circle: { radius: 16 } },
        layer: CollisionLayer.Alien,
        mask: CollisionLayer.PlayerBullet,
      },
      role: { kind: "fighter", hp: 5, homeTransportId: tid, missileCooldown: 0 },
    });
    const f = base.aliens.fighter;
    for (let i = 0; i < 2; i++) {
      game.world.spawn({
        transform: { position: vec2(pp.x + 200, pp.y + i), rotation: 0 },
        velocity: { linear: vec2(0, 0), rotation: 0 },
        collision: {
          shape: { kind: "circle", circle: { radius: f.missileRadius } },
          layer: CollisionLayer.AlienMissile,
          mask: CollisionLayer.Player,
        },
        role: {
          kind: "alienMissile",
          damage: f.missileDamage,
          earthDamage: f.missileDamageToEarth,
          timeLeft: 99,
          ownerId: fid,
        },
      });
    }
    expect(countFighterMissilesForOwner(game.world, fid)).toBe(2);
    game.step(1 / 60, emptyInputIntent);
    expect(countFighterMissilesForOwner(game.world, fid)).toBe(2);
  });

  it("fighter missile launch waits until target is in engagement range", () => {
    const base: GameDefaults = {
      ...gameDefaults,
      session: { ...gameDefaults.session, wavesToWin: 99 },
      waves: { ...gameDefaults.waves, spawnIntervalSeconds: 99999 },
      aliens: {
        ...gameDefaults.aliens,
        fighter: {
          ...gameDefaults.aliens.fighter,
          missileCooldownSeconds: 0,
          missileEngagementRangeWorldUnits: 200,
        },
      },
    };
    const game = new SpaceFighterGame(base);
    const pp = game.getSnapshot().playerPosition;
    const tid = game.world.spawn({
      transform: { position: vec2(pp.x + 1500, pp.y), rotation: 0 },
      velocity: { linear: vec2(0, 0), rotation: 0 },
      collision: {
        shape: { kind: "aabb", aabb: { halfWidth: 48, halfHeight: 32 } },
        layer: CollisionLayer.Alien,
        mask: CollisionLayer.PlayerBullet,
      },
      role: { kind: "transport", hp: 18 },
    });
    const fid = game.world.spawn({
      transform: { position: vec2(pp.x + 1500, pp.y), rotation: 0 },
      velocity: { linear: vec2(0, 0), rotation: 0 },
      collision: {
        shape: { kind: "circle", circle: { radius: 16 } },
        layer: CollisionLayer.Alien,
        mask: CollisionLayer.PlayerBullet,
      },
      role: { kind: "fighter", hp: 5, homeTransportId: tid, missileCooldown: 0 },
    });
    game.step(1 / 60, emptyInputIntent);
    expect(countFighterMissilesForOwner(game.world, fid)).toBe(0);
    const fighter = game.world.get(fid);
    if (fighter) {
      fighter.transform.position = vec2(pp.x + 40, pp.y + 10);
    }
    game.step(1 / 60, emptyInputIntent);
    expect(countFighterMissilesForOwner(game.world, fid)).toBe(1);
  });

  it("adds pointsPerKill to score when a bullet destroys an alien transport", () => {
    const cfg: GameDefaults = {
      ...gameDefaults,
      session: { ...gameDefaults.session, wavesToWin: 99, pointsPerKill: 7 },
      waves: { ...gameDefaults.waves, spawnIntervalSeconds: 99999 },
    };
    const game = new SpaceFighterGame(cfg);
    expect(game.getSnapshot().score).toBe(0);
    const tx = cfg.world.width / 2;
    const ty = 500;
    game.world.spawn({
      transform: { position: vec2(tx, ty), rotation: 0 },
      velocity: { linear: vec2(0, 0), rotation: 0 },
      collision: {
        shape: { kind: "aabb", aabb: { halfWidth: 48, halfHeight: 32 } },
        layer: CollisionLayer.Alien,
        mask: CollisionLayer.PlayerBullet,
      },
      role: { kind: "transport", hp: 1 },
    });
    game.world.spawn({
      transform: { position: vec2(tx, ty), rotation: 0 },
      velocity: { linear: vec2(0, 0), rotation: 0 },
      collision: {
        shape: { kind: "circle", circle: { radius: cfg.bullet.radius } },
        layer: CollisionLayer.PlayerBullet,
        mask: CollisionLayer.Alien,
      },
      role: { kind: "bullet", damage: 1, timeLeft: 1 },
    });
    game.step(1 / 60, emptyInputIntent);
    expect(game.getSnapshot().score).toBe(7);
  });

  it("reduces Earth HP when an alien missile crosses the Earth line", () => {
    const game = new SpaceFighterGame(gameDefaults);
    const before = game.getSnapshot().earthHp;
    const lineY = earthLineYWorld(gameDefaults);
    const mx = gameDefaults.world.width / 2;
    const dmg = 4;
    game.world.spawn({
      transform: { position: vec2(mx, lineY - 8), rotation: 0 },
      velocity: { linear: vec2(0, 400), rotation: 0 },
      collision: {
        shape: { kind: "circle", circle: { radius: gameDefaults.aliens.fighter.missileRadius } },
        layer: CollisionLayer.AlienMissile,
        mask: CollisionLayer.Player,
      },
      role: {
        kind: "alienMissile",
        damage: 1,
        earthDamage: dmg,
        timeLeft: 5,
        ownerId: 42 as EntityId,
      },
    });
    game.step(0.05, emptyInputIntent);
    expect(game.getSnapshot().earthHp).toBe(before - dmg);
  });

  it("refills fuel when the player overlaps a fuel station", () => {
    const game = new SpaceFighterGame(gameDefaults);
    const pl = findPlayerEntity(game.world);
    if (pl.role?.kind !== "player") throw new Error("player");
    pl.role.fuel = 3;
    const r = gameDefaults.fuelStations.radius;
    game.world.spawn({
      transform: { position: vec2(pl.transform.position.x, pl.transform.position.y), rotation: 0 },
      velocity: { linear: vec2(0, 0), rotation: 0 },
      collision: {
        shape: { kind: "circle", circle: { radius: r } },
        layer: 0,
        mask: 0,
      },
      role: { kind: "fuelStation" },
    });
    game.step(1 / 60, emptyInputIntent);
    expect(game.getSnapshot().playerFuel).toBe(gameDefaults.player.maxFuel);
  });

  it("consumes fuel while thrusting", () => {
    const game = new SpaceFighterGame(gameDefaults);
    const before = game.getSnapshot().playerFuel;
    game.step(1 / 60, { thrust: true, rotateLeft: false, rotateRight: false, fire: false });
    expect(game.getSnapshot().playerFuel).toBeLessThan(before);
  });

  it("moves transports faster toward Earth on hard difficulty than on easy (same timestep)", () => {
    const ty0 = 400;
    const mk = (preset: "easy" | "hard") => {
      const base = applyDifficultyPreset(gameDefaults, preset);
      const g: GameDefaults = {
        ...base,
        session: { ...base.session, wavesToWin: 99 },
        waves: { ...base.waves, spawnIntervalSeconds: 99999 },
      };
      const game = new SpaceFighterGame(g);
      game.world.spawn({
        transform: { position: vec2(g.world.width / 2, ty0), rotation: 0 },
        velocity: { linear: vec2(0, 0), rotation: 0 },
        collision: {
          shape: { kind: "aabb", aabb: { halfWidth: 48, halfHeight: 32 } },
          layer: CollisionLayer.Alien,
          mask: CollisionLayer.PlayerBullet,
        },
        role: { kind: "transport", hp: 18 },
      });
      game.step(1, emptyInputIntent);
      return firstTransportY(game.world);
    };
    const easyY = mk("easy");
    const hardY = mk("hard");
    expect(hardY).toBeGreaterThan(easyY);
  });
});
