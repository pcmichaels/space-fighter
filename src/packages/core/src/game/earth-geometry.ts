import type { GameDefaults } from "../config.js";
import type { Vec2 } from "../math/vec2.js";
import { vec2 } from "../math/vec2.js";

export function earthCenterWorld(g: GameDefaults): Vec2 {
  return vec2(
    g.world.width * g.earth.centerXFraction,
    g.world.height - g.earth.centerYOffsetFromBottom,
  );
}

export function distanceToEarthCenter(p: Vec2, g: GameDefaults): number {
  const c = earthCenterWorld(g);
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/** Between solid Earth surface and outer atmosphere radius. */
export function isInAtmosphere(p: Vec2, g: GameDefaults): boolean {
  const d = distanceToEarthCenter(p, g);
  return d >= g.earth.earthRadius && d <= g.earth.atmosphereRadius;
}

export function isInsideEarthSolid(p: Vec2, g: GameDefaults): boolean {
  return distanceToEarthCenter(p, g) < g.earth.earthRadius;
}
