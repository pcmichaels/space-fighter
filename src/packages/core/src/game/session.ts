import type { GameDefaults } from "../config.js";
import type { SpaceFighterSnapshot } from "./space-game.js";
import { SpaceFighterGame } from "./space-game.js";
import type { InputIntent } from "./input.js";
import { emptyInputIntent } from "./input.js";
import type { ScorePersistence } from "./persistence.js";

/** Phase 6 session / UI flow (no rendering). */
export type SessionPhase = "menu" | "playing" | "paused" | "gameOver";

export type GameOverOutcome = "victory" | "playerDestroyed" | "earthDestroyed" | "outOfFuel";

export interface SpaceFighterSessionSnapshot {
  readonly phase: SessionPhase;
  readonly game: SpaceFighterSnapshot;
  readonly highScore: number;
  /** Set only when `phase === "gameOver"`. */
  readonly outcome?: GameOverOutcome;
}

/**
 * Wraps `SpaceFighterGame` with menu / play / pause / game-over, win-lose checks, and high-score persistence.
 */
export class SpaceFighterSession {
  readonly game: SpaceFighterGame;
  private readonly defaults: GameDefaults;
  private readonly persistence: ScorePersistence;

  private phase: SessionPhase = "menu";
  private highScore: number;
  private outcome: GameOverOutcome | undefined;

  constructor(defaults: GameDefaults, persistence: ScorePersistence) {
    this.defaults = defaults;
    this.persistence = persistence;
    this.game = new SpaceFighterGame(defaults);
    this.highScore = persistence.loadBestScore();
  }

  getSnapshot(): SpaceFighterSessionSnapshot {
    const game = this.game.getSnapshot();
    const highScore = this.highScore;
    if (this.phase === "gameOver" && this.outcome !== undefined) {
      return { phase: this.phase, game, highScore, outcome: this.outcome };
    }
    return { phase: this.phase, game, highScore };
  }

  /** New run from menu or after game over. */
  startGame(): void {
    this.game.reset();
    this.phase = "playing";
    this.outcome = undefined;
    this.highScore = this.persistence.loadBestScore();
  }

  /** Reset run and return to menu (optional UI). */
  returnToMenu(): void {
    this.game.reset();
    this.phase = "menu";
    this.outcome = undefined;
    this.highScore = this.persistence.loadBestScore();
  }

  pause(): void {
    if (this.phase === "playing") this.phase = "paused";
  }

  resume(): void {
    if (this.phase === "paused") this.phase = "playing";
  }

  /** Same as `startGame` — new match from game-over screen. */
  restart(): void {
    this.startGame();
  }

  step(frameDeltaSeconds: number, input: InputIntent): void {
    if (this.phase !== "playing") return;

    this.game.step(frameDeltaSeconds, input);

    const snap = this.game.getSnapshot();
    this.highScore = Math.max(this.highScore, snap.score);

    if (snap.isPlayerDestroyed) {
      this.endGame("playerDestroyed", snap.score);
      return;
    }
    if (snap.isEarthDestroyed) {
      this.endGame("earthDestroyed", snap.score);
      return;
    }
    if (snap.isOutOfFuel) {
      this.endGame("outOfFuel", snap.score);
      return;
    }
    if (this.game.isVictoryConditionMet()) {
      this.endGame("victory", snap.score);
    }
  }

  private endGame(outcome: GameOverOutcome, finalScore: number): void {
    this.phase = "gameOver";
    this.outcome = outcome;
    this.persistence.saveBestScoreIfBetter(finalScore);
    this.highScore = Math.max(this.highScore, this.persistence.loadBestScore());
  }
}

export { emptyInputIntent };
export type { InputIntent } from "./input.js";
