import type { DifficultyPresetId, GameDefaults } from "../config.js";

/** Apply a difficulty preset to base tunables (returns a deep-cloned `GameDefaults`). */
export function applyDifficultyPreset(
  base: GameDefaults,
  presetId: DifficultyPresetId,
): GameDefaults {
  const preset = base.difficulty.presets[presetId];
  const d: GameDefaults = structuredClone(base);
  const sm = preset.speedMultiplier;
  const ag = Math.max(0.35, preset.aggressionMultiplier);

  d.aliens.transport.speed *= sm;
  d.aliens.fighter.speed *= sm;
  d.aliens.fighter.missileSpeed *= sm;
  d.aliens.bomber.speed *= sm;
  d.aliens.bomber.missileSpeed *= sm;
  d.aliens.bomber.bombSpeed *= sm;

  d.aliens.fighter.missileCooldownSeconds /= ag;
  d.aliens.bomber.missileCooldownSeconds /= ag;
  d.aliens.bomber.bombCooldownSeconds /= ag;

  d.aliens.fighter.missileEngagementRangeWorldUnits =
    preset.fighterMissileEngagementRangeWorldUnits;

  return d;
}
