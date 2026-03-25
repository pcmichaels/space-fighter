import type { GameDefaults } from "../config.js";
import type { Vec2 } from "../math/vec2.js";
import { vec2 } from "../math/vec2.js";

export function earthLineYWorld(g: GameDefaults): number {
  return g.world.height - g.earth.lineYOffsetFromBottom;
}

export function earthCenterWorld(g: GameDefaults): Vec2 {
  return vec2(g.world.width * g.earth.centerXFraction, earthLineYWorld(g));
}

/** In the atmosphere band just above the Earth line. */
export function isInAtmosphere(p: Vec2, g: GameDefaults): boolean {
  const y0 = earthLineYWorld(g);
  return p.y >= y0 - g.earth.atmosphereHeight && p.y <= y0;
}

export function isInsideEarthSolid(p: Vec2, g: GameDefaults): boolean {
  return p.y > earthLineYWorld(g);
}
