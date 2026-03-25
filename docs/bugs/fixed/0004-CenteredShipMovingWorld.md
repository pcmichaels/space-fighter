# Bug 0004: Ship should stay centered; world and background move around it

## Issue description

The ship must **never** reach the edge of the screen: it should remain fixed at the **center of the viewport**. All motion should be expressed by moving the **world** (entities, obstacles, projectiles as appropriate) and the **background** relative to the ship, not by moving the ship to the edges of a static view.

## Current Status

- **Fixed and confirmed by project owner** (2026-03-25).

## Investigation Tasks

1. Document current camera/world model: does the ship translate in world space while the camera follows, or is the ship moving in screen space?
2. Identify rendering order: playfield, parallax or tiled background, UI.
3. Plan migration: camera locked to ship center; world coordinates scroll opposite to “logical” ship velocity; bounds apply to world content, not ship position in view.
4. Check impact on collision, spawning, and off-screen culling.

## Technical Notes

1. **Before:** `updateCameraFollowPlayer` clamped the camera so the viewport stayed inside world bounds, so near edges the ship slid to the screen edge.
2. **After:** Camera center equals player position always; simulation still uses world coordinates (unchanged). Viewport may extend past world edges (void shows as clear / base fill).
3. **Stars:** Were sparse and could appear “stationary.” Stars are now drawn from a dense tiled grid around the visible viewport using world positions so the background clearly moves while the camera stays on the player.
4. **Aliens “vanishing”:** With a player-centered camera, ships moving toward Earth can scroll **off the bottom** of the viewport before reaching the planet. Rendering for transports/fighters/bombers now draws a small **edge marker** clamped to the screen inset when off-screen.
5. **Reset:** After `spawnPlayer`, camera snaps to the player so the first snapshot matches.

## Next Steps

1. None — closed.
