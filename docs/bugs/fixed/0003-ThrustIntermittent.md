# Bug 0003: Thrust only works sometimes

## Issue description

Thrust application was unreliable: it worked only part of the time instead of consistently while the thrust input was held or pressed as intended.

## Current Status

- **Fixed and confirmed** by project owner (2026-03-25).

## Investigation Tasks

1. Reproduce: note whether failure correlates with frame drops, key repeat, focus loss, or specific key combinations.
2. Trace thrust from input (keyboard/gamepad) to physics/acceleration application each frame or tick.
3. Check for conditions that disable thrust (state flags, cooldowns, UI focus, `preventDefault`, polling vs events).
4. Inspect edge cases: simultaneous keys, first-frame after start, tab visibility API pausing the loop.

## Technical Notes

1. **Likely causes:**
   - `keydown` / `preventDefault` ran in **bubble** phase on `window`, so **Space** could still trigger focused control defaults (e.g. header **Fullscreen** button) or **page scroll** before canceling.
   - **`window` `blur`** cleared the key `Set` whenever focus left the window (e.g. DevTools UI while the tab stayed visible), dropping held **Space** mid-hold.
2. **Changes:** register keyboard listeners in **capture** phase; `preventDefault` for game keys (`Space`, arrows, `KeyZ`) on down and up; remove `window` `blur` key clearing; clear held keys only on `document.visibilitychange` when the tab is actually **hidden**; focus the game wrapper on play start.

## Next Steps

1. None — closed.
