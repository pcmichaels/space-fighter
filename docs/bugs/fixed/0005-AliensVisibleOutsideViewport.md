# Bug 0005: Aliens visible when outside the viewport

## Issue description

Alien ships (transports, fighters, bombers) could still be seen when their world position was **outside** the camera viewport—previously via **edge markers** drawn when off-screen. They should **only** be drawn when they intersect the visible world rectangle (viewport).

## Current Status

- **Fixed and confirmed** by project owner (2026-03-26).

## Investigation Tasks

1. Confirm prior behavior: off-screen aliens used clamped screen-edge markers.
2. Define “in viewport” as overlap between alien bounds (AABB or circle AABB in world) and camera viewport in world units.
3. Verify no regression for on-screen drawing (full sprite/shape).

## Technical Notes

1. **Change:** `worldRectIntersectsViewport(viewport, left, top, right, bottom)`; transports use AABB bounds; fighters/bombers use circle bounding square `(x±r, y±r)`.
2. **Removed:** `clampToScreenEdge` and edge-marker branches in `drawTransport` / `drawAlienCircle`.

## Next Steps

1. None — closed.
