# Bug 0001: Ship rotation turns opposite to expected direction

## Issue description

When turning the ship, rotation was inverted relative to player expectation: turning right should rotate the ship **clockwise** (as viewed from above / screen), but the behavior was the opposite.

## Current Status

- **Fixed and confirmed** by project owner (2025-03-24).

## Investigation Tasks

1. Locate input handling and how turn direction (left/right) maps to angular velocity or rotation delta.
2. Confirm coordinate system (Y-up vs Y-down, radians sign convention) and whether negation is applied incorrectly.
3. Reproduce consistently and document expected vs actual for both turn keys.
4. Add or adjust a test that locks in “right = clockwise” behavior if the project has a suitable test harness.

## Technical Notes

1. **Root cause:** In `beforePhysics`, `rotateLeft` added positive `rotationSpeedRadians` and `rotateRight` subtracted it. `headingFromRotation` uses `(cos θ, sin θ)` with **+y down** (see `math2d.ts`). In that convention, **increasing θ rotates the heading clockwise on screen**, so “turn right” (clockwise) must apply **positive** angular velocity and “turn left” **negative**. The previous mapping was inverted.
2. **Change:** Swapped signs: `rotateLeft` → `-= speed`, `rotateRight` → `+= speed`.
3. **Tests:** `space-game.test.ts` — `rotate right increases rotation`, `rotate left decreases rotation`.

## Next Steps

1. None — closed.
