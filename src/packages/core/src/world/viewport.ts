import type { Vec2 } from "../math/vec2.js";
import type { WorldBounds } from "./bounds.js";

/**
 * World vs screen (Phase 2 model)
 *
 * - **World space** covers the full playspace (`WorldBounds`), typically much larger than what the
 *   player sees at once (spec: viewport shows a small section of a larger playspace).
 * - **Viewport** is a rectangle in **world units** centered on the camera; it selects which region
 *   of the world is visible (the camera may sit on the player so the view can extend past world
 *   edges). Rendering maps that rectangle to pixel dimensions on each platform.
 * - **Screen space** is platform-specific pixels; conversion uses the viewport’s world size and the
 *   target surface size (not implemented here—pure math helpers only).
 */

/** Visible region in world coordinates: center + half-extents. */
export interface Viewport {
  readonly centerX: number;
  readonly centerY: number;
  readonly halfWidth: number;
  readonly halfHeight: number;
}

export function createViewportCenteredOn(
  centerX: number,
  centerY: number,
  widthWorldUnits: number,
  heightWorldUnits: number,
): Viewport {
  return {
    centerX,
    centerY,
    halfWidth: widthWorldUnits / 2,
    halfHeight: heightWorldUnits / 2,
  };
}

/** True if the viewport’s world rectangle fits strictly inside `bounds` (same coordinate system). */
export function viewportFitsInWorld(viewport: Viewport, bounds: WorldBounds): boolean {
  return (
    viewport.centerX - viewport.halfWidth >= 0 &&
    viewport.centerX + viewport.halfWidth <= bounds.width &&
    viewport.centerY - viewport.halfHeight >= 0 &&
    viewport.centerY + viewport.halfHeight <= bounds.height
  );
}

/** Map a world point to normalized [0,1] coordinates inside the viewport (for drawing). */
export function worldToViewportNormalized(world: Vec2, viewport: Viewport): Vec2 {
  const left = viewport.centerX - viewport.halfWidth;
  const top = viewport.centerY - viewport.halfHeight;
  return {
    x: (world.x - left) / (viewport.halfWidth * 2),
    y: (world.y - top) / (viewport.halfHeight * 2),
  };
}

/** Map normalized viewport coords back to world space. */
export function viewportNormalizedToWorld(n: Vec2, viewport: Viewport): Vec2 {
  const left = viewport.centerX - viewport.halfWidth;
  const top = viewport.centerY - viewport.halfHeight;
  return {
    x: left + n.x * (viewport.halfWidth * 2),
    y: top + n.y * (viewport.halfHeight * 2),
  };
}
