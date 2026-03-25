# Bug 0002: Keyboard controls should use cursor keys, Space (thrust), Z (fire)

## Issue description

Controls should be:

1. **Cursor keys** — for movement/steering (as defined by the game; align with existing turn/thrust semantics).
2. **Space** — thrust.
3. **Z** — fire.

## Current Status

- **Fixed and confirmed** by project owner (2025-03-24).

## Investigation Tasks

1. Find where keyboard bindings are defined (e.g. key codes, action map, input layer).
2. List current bindings and compare to: arrows, Space, Z.
3. Check for conflicts with browser or OS shortcuts (e.g. Space scroll) if applicable.
4. Document any keys that must remain for debug or accessibility.

## Technical Notes

1. **Previous bindings:** `ArrowUp`/`KeyW` thrust; `ArrowLeft`/`KeyA` / `ArrowRight`/`KeyD` rotate; `Space`/`KeyF` fire.
2. **New bindings:** `ArrowLeft` / `ArrowRight` only for rotate; `Space` for thrust (`preventDefault` to reduce page scroll while thrusting); `KeyZ` for fire. WASD and `KeyF` removed from web defaults.
3. **Docs/UI:** `docs/spec.md`, root `README.md`, menu overlay in `App.tsx` updated.

## Next Steps

1. None — closed.
