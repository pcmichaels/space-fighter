import { describe, expect, it } from "vitest";
import type { GameDefaults } from "@space-fighter/core";
import {
  SpaceFighterSession,
  createMemoryScorePersistence,
  emptyInputIntent,
  gameDefaults,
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
});
