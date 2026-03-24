import type { Vec2 } from "../math/vec2.js";

/** Axis-aligned playspace in world coordinates. Origin is top-left: +x right, +y down. */
export interface WorldBounds {
  readonly width: number;
  readonly height: number;
}

export function clampToWorld(position: Vec2, bounds: WorldBounds): Vec2 {
  return {
    x: Math.min(Math.max(position.x, 0), bounds.width),
    y: Math.min(Math.max(position.y, 0), bounds.height),
  };
}
