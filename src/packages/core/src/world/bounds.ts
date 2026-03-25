import type { Vec2 } from "../math/vec2.js";

/** Axis-aligned playspace in world coordinates. Origin is top-left: +x right, +y down. */
export interface WorldBounds {
  readonly width: number;
  readonly height: number;
}

export function clampToWorld(position: Vec2, bounds: WorldBounds): Vec2 {
  return {
    x: Math.min(Math.max(position.x, 0), bounds.width),
    // Phase 2.1.5: allow travelling arbitrarily far "up" into space (negative Y).
    // Keep the lower bound to avoid drifting infinitely "down" past the configured playspace.
    y: Math.min(position.y, bounds.height),
  };
}
