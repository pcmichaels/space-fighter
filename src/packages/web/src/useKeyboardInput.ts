import type { InputIntent } from "@space-fighter/core";
import { emptyInputIntent } from "@space-fighter/core";
import { useEffect, useRef, type MutableRefObject } from "react";

/** Keys mapped to `InputIntent` in this shell (must match sync()). */
const GAME_KEY_CODES = new Set<string>(["ArrowUp", "ArrowLeft", "ArrowRight", "Space"]);

/**
 * Pollable keyboard → `InputIntent`. Uses refs so the game loop can read without re-renders.
 *
 * Uses **capture** phase so `preventDefault` runs before focused buttons / scroll eat Space and arrows
 * (Up thrust, Space fire per spec).
 * Clears held keys when the tab is hidden (lost keyup after alt-tab). Intentionally no `window`
 * `blur` — blur fires when focus moves to DevTools or other chrome while the tab stays visible,
 * which would drop held thrust/turn keys mid-game.
 */
export function useKeyboardInput(): MutableRefObject<InputIntent> {
  const intentRef = useRef({ ...emptyInputIntent } satisfies InputIntent);

  useEffect(() => {
    const keys = new Set<string>();

    const sync = (): void => {
      const i = intentRef.current;
      i.thrust = keys.has("ArrowUp");
      i.rotateLeft = keys.has("ArrowLeft");
      i.rotateRight = keys.has("ArrowRight");
      i.fire = keys.has("Space");
    };

    const clearHeldKeys = (): void => {
      keys.clear();
      Object.assign(intentRef.current, emptyInputIntent);
    };

    const onDown = (e: KeyboardEvent): void => {
      if (GAME_KEY_CODES.has(e.code)) {
        e.preventDefault();
      }
      keys.add(e.code);
      sync();
    };

    const onUp = (e: KeyboardEvent): void => {
      if (GAME_KEY_CODES.has(e.code)) {
        e.preventDefault();
      }
      keys.delete(e.code);
      sync();
    };

    const onVisibility = (): void => {
      if (document.visibilityState === "hidden") {
        clearHeldKeys();
      }
    };

    window.addEventListener("keydown", onDown, true);
    window.addEventListener("keyup", onUp, true);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("keydown", onDown, true);
      window.removeEventListener("keyup", onUp, true);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return intentRef;
}
