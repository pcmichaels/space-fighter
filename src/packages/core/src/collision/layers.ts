/**
 * Bitmask collision layers (Phase 2).
 *
 * Pair tests when `(a.mask & b.layer) !== 0 && (b.mask & a.layer) !== 0`.
 * - `layer`: which layer this body occupies.
 * - `mask`: which layers this body interacts with.
 */

export const CollisionLayer = {
  None: 0,
  Player: 1 << 0,
  PlayerBullet: 1 << 1,
  Alien: 1 << 2,
  AlienMissile: 1 << 3,
  Bomb: 1 << 4,
  Earth: 1 << 5,
  Atmosphere: 1 << 6,
} as const;

export type CollisionLayer = (typeof CollisionLayer)[keyof typeof CollisionLayer];

export function layersOverlap(
  layerA: number,
  maskA: number,
  layerB: number,
  maskB: number,
): boolean {
  return (maskA & layerB) !== 0 && (maskB & layerA) !== 0;
}

export function combineLayers(...parts: number[]): number {
  return parts.reduce((a, b) => a | b, 0);
}
