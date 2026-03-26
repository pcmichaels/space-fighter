# Bug 0006: Player ship and alien missile sprites not rendering

## Issue description

Despite the correct assets existing for `player-spaceship` and `alien-missile`, the web client rendered fallback primitives (triangle for player and dot for alien missile) instead of the sprite assets.

## Current Status

- **Fixed and confirmed** by project owner (2026-03-26).

## Investigation Tasks

1. Verify render paths for `player` and `alienMissile` roles in `renderWorld.ts`.
2. Confirm copied asset locations and runtime importability from `src/packages/mobile/assets`.
3. Keep safe fallback drawing to avoid invisible entities before image load.

## Technical Notes

1. `player` draws `player-spaceship.png` (rotation aligned to heading convention).
2. `alienMissile` draws `alien-missile.png` and rotates sprite from missile velocity (`atan2`).
3. Asset imports resolve from `src/packages/mobile/assets` (copy target); web build runs `scripts/verify-required-assets.mjs` to fail early if copied assets are missing.
4. Renderer sprite readiness checks were hardened and draw tuning (size/crop) adjusted so loaded sprites are visibly used.

## Next Steps

1. None — closed.
