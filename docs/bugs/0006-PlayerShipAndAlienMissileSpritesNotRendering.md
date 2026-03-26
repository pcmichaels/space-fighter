# Bug 0006: Player ship and alien missile sprites not rendering

## Issue description

Despite the correct assets existing for `player-spaceship` and `alien-missile`, the web client still rendered fallback primitives (triangle for player and dot for alien missile) instead of the sprite assets.

## Current Status

- **Fix implemented** — web renderer loads `player-spaceship.png` and `alien-missile.png` from `src/packages/mobile/assets` (copied there by `utils/copy-assets.ps1`) with primitive fallback while image decode is pending. Web build now verifies those required files exist before bundling. Awaiting project owner confirmation before `docs/bugs/fixed/`.

## Investigation Tasks

1. Verify render paths for `player` and `alienMissile` roles in `renderWorld.ts`.
2. Confirm copied asset locations and runtime importability from `src/packages/mobile/assets`.
3. Keep safe fallback drawing to avoid invisible entities before image load.

## Technical Notes

1. `player` now attempts to draw `player-spaceship.png` (rotated to match existing heading convention).
2. `alienMissile` now attempts to draw `alien-missile.png` and rotates sprite from missile velocity (`atan2`).
3. Asset imports resolve from `src/packages/mobile/assets` (copy target), and web build now runs `scripts/verify-required-assets.mjs` to fail early with a clear message if copied assets are missing.
4. Both paths keep existing primitive fallback if image is not loaded yet.

## Next Steps

1. Owner: verify sprite rendering in game for both entities.
2. If confirmed, move this file to `docs/bugs/fixed/`.
