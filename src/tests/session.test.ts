import { describe, expect, it } from "vitest";
import type { EntityId, GameDefaults } from "@space-fighter/core";
import {
  CollisionLayer,
  SpaceFighterSession,
  createMemoryScorePersistence,
  emptyInputIntent,
  gameDefaults,
  vec2,
} from "@space-fighter/core";

/** Immediate win: no waves to spawn, no aliens — used to exercise game-over + persistence. */
const instantVictoryDefaults: GameDefaults = {
  ...gameDefaults,
  session: { ...gameDefaults.session, wavesToWin: 0 },
};

describe("SpaceFighterSession (phase 6)", () => {
  it("starts in menu; startGame plays; pause/resume toggles", () => {
    const session = new SpaceFighterSession(gameDefaults, createMemoryScorePersistence());
    expect(session.getSnapshot().phase).toBe("menu");

    session.startGame();
    expect(session.getSnapshot().phase).toBe("playing");

    const posBeforePause = session.getSnapshot().game.playerPosition;
    session.pause();
    expect(session.getSnapshot().phase).toBe("paused");
    for (let i = 0; i < 120; i++) {
      session.step(1 / 60, { thrust: true, rotateLeft: false, rotateRight: false, fire: false });
    }
    const posWhilePaused = session.getSnapshot().game.playerPosition;
    expect(posWhilePaused.x).toBe(posBeforePause.x);
    expect(posWhilePaused.y).toBe(posBeforePause.y);

    session.resume();
    expect(session.getSnapshot().phase).toBe("playing");
    session.step(1 / 60, { thrust: true, rotateLeft: false, rotateRight: false, fire: false });
    const posAfter = session.getSnapshot().game.playerPosition;
    expect(
      Math.hypot(posAfter.x - posWhilePaused.x, posAfter.y - posWhilePaused.y),
    ).toBeGreaterThan(0);
  });

  it("persists best score on victory and keeps higher prior best", () => {
    const persistence = createMemoryScorePersistence();
    persistence.saveBestScoreIfBetter(200);
    const session = new SpaceFighterSession(instantVictoryDefaults, persistence);
    session.startGame();
    session.step(1 / 60, emptyInputIntent);
    expect(session.getSnapshot().phase).toBe("gameOver");
    expect(session.getSnapshot().outcome).toBe("victory");
    expect(persistence.loadBestScore()).toBe(200);
    expect(session.getSnapshot().highScore).toBe(200);
  });

  it("ends the run when fuel is depleted", () => {
    const persistence = createMemoryScorePersistence();
    const lowFuel: GameDefaults = {
      ...gameDefaults,
      player: { ...gameDefaults.player, maxFuel: 1, fuelBurnPerSecondWhileThrusting: 9999 },
      session: { ...gameDefaults.session, wavesToWin: 99 },
    };
    const session = new SpaceFighterSession(lowFuel, persistence);
    session.startGame();
    // Burn fuel quickly.
    for (let i = 0; i < 10; i++) {
      session.step(1 / 60, { thrust: true, rotateLeft: false, rotateRight: false, fire: false });
      if (session.getSnapshot().phase === "gameOver") break;
    }
    expect(session.getSnapshot().phase).toBe("gameOver");
    expect(session.getSnapshot().outcome).toBe("outOfFuel");
  });

  it("ends the run when the player is hit by an alien missile", () => {
    const persistence = createMemoryScorePersistence();
    const deadlyMissile: GameDefaults = {
      ...gameDefaults,
      player: { ...gameDefaults.player, hitPoints: 1 },
      session: { ...gameDefaults.session, wavesToWin: 99 },
    };
    const session = new SpaceFighterSession(deadlyMissile, persistence);
    session.startGame();
    const pos = session.getSnapshot().game.playerPosition;
    session.game.world.spawn({
      transform: { position: vec2(pos.x, pos.y), rotation: 0 },
      velocity: { linear: vec2(0, 0), rotation: 0 },
      collision: {
        shape: { kind: "circle", circle: { radius: gameDefaults.aliens.fighter.missileRadius } },
        layer: CollisionLayer.AlienMissile,
        mask: CollisionLayer.Player,
      },
      role: {
        kind: "alienMissile",
        damage: 5,
        earthDamage: gameDefaults.aliens.fighter.missileDamageToEarth,
        timeLeft: 10,
        ownerId: 999 as EntityId,
      },
    });
    session.step(1 / 60, emptyInputIntent);
    expect(session.getSnapshot().phase).toBe("gameOver");
    expect(session.getSnapshot().outcome).toBe("playerHitByMissile");
  });

  it("prefers victory over out-of-fuel when both apply (Phase 6.1.7)", () => {
    const persistence = createMemoryScorePersistence();
    const instantWinEmptyTank: GameDefaults = {
      ...gameDefaults,
      session: { ...gameDefaults.session, wavesToWin: 0 },
      player: { ...gameDefaults.player, maxFuel: 0 },
    };
    const session = new SpaceFighterSession(instantWinEmptyTank, persistence);
    session.startGame();
    expect(session.getSnapshot().game.isOutOfFuel).toBe(true);
    session.step(1 / 60, emptyInputIntent);
    expect(session.getSnapshot().outcome).toBe("victory");
  });
});
