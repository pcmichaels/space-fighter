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

/**
 * Acceleration (world units / s²) toward `earthCenterWorld` — stronger near Earth.
 * Magnitude ≈ `strengthAtReference * ((ref + soft) / (d + soft))²`, capped by `maxAcceleration`.
 */
export function earthProximityGravityAcceleration(p: Vec2, g: GameDefaults): Vec2 {
  const ec = earthCenterWorld(g);
  const dx = ec.x - p.x;
  const dy = ec.y - p.y;
  const d = Math.hypot(dx, dy);
  const cfg = g.earth.proximityGravity;
  const soft = Math.max(1, cfg.softeningWorld);
  if (d < 1e-6) {
    return vec2(0, cfg.maxAcceleration);
  }
  const nx = dx / d;
  const ny = dy / d;
  const ref = cfg.referenceDistanceWorld;
  const k = cfg.strengthAtReference * (ref + soft) * (ref + soft);
  const mag0 = k / ((d + soft) * (d + soft));
  const mag = Math.min(cfg.maxAcceleration, mag0);
  return vec2(nx * mag, ny * mag);
}
