# Bug 0003: Thrust only works sometimes

## Issue description

Thrust application is unreliable: it works only part of the time instead of consistently while the thrust input is held or pressed as intended.

## Current Status

- **Fix implemented** (2025-03-24) — input/capture/focus changes in web shell; awaiting owner confirmation before `docs/bugs/fixed/`.

## Investigation Tasks

1. Reproduce: note whether failure correlates with frame drops, key repeat, focus loss, or specific key combinations.
2. Trace thrust from input (keyboard/gamepad) to physics/acceleration application each frame or tick.
3. Check for conditions that disable thrust (state flags, cooldowns, UI focus, `preventDefault`, polling vs events).
4. Inspect edge cases: simultaneous keys, first-frame after start, tab visibility API pausing the loop.

## Technical Notes

1. **Likely causes:** (a) `keydown` / `preventDefault` ran in **bubble** phase on `window`, so **Space** could still trigger **focused control** defaults (e.g. header **Fullscreen** button) or **page scroll** before canceling. (b) **`window` `blur`** cleared the key `Set` whenever focus left the window — including **DevTools** or other UI while the tab stayed visible — dropping held **Space** mid-hold.
2. **Changes:** Register `keydown` / `keyup` in **capture** phase; call `preventDefault` for game keys (`Space`, arrows, `KeyZ`) on both down and up. **Remove** `window` `blur` key clear; **add** `document.visibilitychange` to clear keys only when `document.visibilityState === "hidden"`. When play starts, **`focus({ preventScroll: true })`** on the game wrapper (`tabIndex={-1}`, `role="application"`).
3. **Regression test:** None in-repo (browser/DOM); core `session.step` path unchanged. Manual: hold Space for continuous thrust; play with DevTools open; alt-tab and back.

## Next Steps

1. Owner: confirm thrust is steady while holding Space; note any remaining edge cases.
2. If stuck keys appear after unusual focus moves (no tab hide), consider a one-shot “clear inputs” on pause/menu only.
