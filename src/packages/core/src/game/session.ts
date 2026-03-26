import type { DifficultyPresetId, GameDefaults } from "../config.js";
import { applyDifficultyPreset } from "./difficulty.js";
import type { SpaceFighterSnapshot } from "./space-game.js";
import { SpaceFighterGame } from "./space-game.js";
import type { InputIntent } from "./input.js";
import { emptyInputIntent } from "./input.js";
import type { ScorePersistence } from "./persistence.js";

/** Phase 6 session / UI flow (no rendering). */
export type SessionPhase = "menu" | "playing" | "paused" | "gameOver";

export type GameOverOutcome =
  | "victory"
  | "playerDestroyed"
  | "playerHitByMissile"
  | "earthDestroyed"
  | "outOfFuel";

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
  private lastDifficulty: DifficultyPresetId;

  constructor(defaults: GameDefaults, persistence: ScorePersistence) {
    this.defaults = defaults;
    this.persistence = persistence;
    this.lastDifficulty = defaults.difficulty.defaultPreset;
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

  /** New run from menu or after game over. Applies difficulty preset to a fresh simulation. */
  startGame(options?: { difficulty?: DifficultyPresetId }): void {
    const id = options?.difficulty ?? this.lastDifficulty;
    this.lastDifficulty = id;
    const merged = applyDifficultyPreset(this.defaults, id);
    this.game.configureDefaults(merged);
    this.phase = "playing";
    this.outcome = undefined;
    this.highScore = this.persistence.loadBestScore();
  }

  /** Reset run and return to menu (optional UI). */
  returnToMenu(): void {
    this.game.configureDefaults(this.defaults);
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

  /** Same as `startGame` — new match from game-over screen (keeps last difficulty). */
  restart(): void {
    this.startGame({ difficulty: this.lastDifficulty });
  }

  step(frameDeltaSeconds: number, input: InputIntent): void {
    if (this.phase !== "playing") return;

    this.game.step(frameDeltaSeconds, input);

    const snap = this.game.getSnapshot();
    this.highScore = Math.max(this.highScore, snap.score);

    // Game-over precedence when multiple flags could apply in one step (Phase 6.1.7):
    // 1) Player eliminated (crash, bomb, etc. vs missile — see SpaceFighterGame snapshot)
    // 2) Earth destroyed
    // 3) Victory (so a won run is not downgraded to "out of fuel" if fuel hits 0 same frame)
    // 4) Out of fuel (lose while still alive but unable to refuel in time)
    if (snap.isPlayerDestroyed) {
      if (snap.playerDestroyedByEnemyMissile) {
        this.endGame("playerHitByMissile", snap.score);
      } else {
        this.endGame("playerDestroyed", snap.score);
      }
      return;
    }
    if (snap.isEarthDestroyed) {
      this.endGame("earthDestroyed", snap.score);
      return;
    }
    if (this.game.isVictoryConditionMet()) {
      this.endGame("victory", snap.score);
      return;
    }
    if (snap.isOutOfFuel) {
      this.endGame("outOfFuel", snap.score);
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
