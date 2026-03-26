import type { Vec2 } from "../math/vec2.js";

export function vecLengthSq(v: Vec2): number {
  return v.x * v.x + v.y * v.y;
}

export function vecLength(v: Vec2): number {
  return Math.sqrt(vecLengthSq(v));
}

export function normalizeOrZero(v: Vec2): Vec2 {
  const len = vecLength(v);
  if (len < 1e-8) return { x: 0, y: 0 };
  return { x: v.x / len, y: v.y / len };
}

/** Blend two directions by weight `t` in [0,1] (toward `b` as t→1); result is normalized. */
export function mixDirection(a: Vec2, b: Vec2, t: number): Vec2 {
  const u = Math.max(0, Math.min(1, t));
  return normalizeOrZero({
    x: a.x * (1 - u) + b.x * u,
    y: a.y * (1 - u) + b.y * u,
  });
}

/** Unit direction from rotation (radians); +y is down. */
export function headingFromRotation(rotation: number): Vec2 {
  return { x: Math.cos(rotation), y: Math.sin(rotation) };
}

export function clampVecMagnitude(v: Vec2, max: number): Vec2 {
  const len = vecLength(v);
  if (len <= max || len < 1e-8) return v;
  const s = max / len;
  return { x: v.x * s, y: v.y * s };
}
