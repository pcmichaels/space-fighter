import { describe, expect, it } from "vitest";
import { applyDifficultyPreset, gameDefaults } from "@space-fighter/core";

describe("applyDifficultyPreset (Phase 5.1.9)", () => {
  it("makes easy slower and less aggressive than hard", () => {
    const easy = applyDifficultyPreset(gameDefaults, "easy");
    const hard = applyDifficultyPreset(gameDefaults, "hard");
    expect(easy.aliens.fighter.speed).toBeLessThan(hard.aliens.fighter.speed);
    expect(easy.aliens.fighter.missileCooldownSeconds).toBeGreaterThan(
      hard.aliens.fighter.missileCooldownSeconds,
    );
    expect(easy.aliens.fighter.missileEngagementRangeWorldUnits).toBeLessThan(
      hard.aliens.fighter.missileEngagementRangeWorldUnits,
    );
  });

  it("leaves normal aligned with base alien speeds (multiplier 1)", () => {
    const normal = applyDifficultyPreset(gameDefaults, "normal");
    expect(normal.aliens.transport.speed).toBe(gameDefaults.aliens.transport.speed);
    expect(normal.aliens.fighter.missileEngagementRangeWorldUnits).toBe(
      gameDefaults.aliens.fighter.missileEngagementRangeWorldUnits,
    );
  });
});
