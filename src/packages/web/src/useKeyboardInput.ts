import type { InputIntent } from "@space-fighter/core";
import { emptyInputIntent } from "@space-fighter/core";
import { useEffect, useRef, type MutableRefObject } from "react";

/**
 * Pollable keyboard → `InputIntent`. Uses refs so the game loop can read without re-renders.
 */
export function useKeyboardInput(): MutableRefObject<InputIntent> {
  const intentRef = useRef({ ...emptyInputIntent } satisfies InputIntent);

  useEffect(() => {
    const keys = new Set<string>();

    const sync = (): void => {
      const i = intentRef.current;
      i.thrust = keys.has("ArrowUp") || keys.has("KeyW");
      i.rotateLeft = keys.has("ArrowLeft") || keys.has("KeyA");
      i.rotateRight = keys.has("ArrowRight") || keys.has("KeyD");
      i.fire = keys.has("Space") || keys.has("KeyF");
    };

    const onDown = (e: KeyboardEvent): void => {
      if (e.code === "Space") e.preventDefault();
      keys.add(e.code);
      sync();
    };

    const onUp = (e: KeyboardEvent): void => {
      keys.delete(e.code);
      sync();
    };

    const onBlur = (): void => {
      keys.clear();
      Object.assign(intentRef.current, emptyInputIntent);
    };

    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  return intentRef;
}
