import type { Vec2 } from "../math/vec2.js";

export interface Circle {
  readonly radius: number;
}

export interface Aabb {
  readonly halfWidth: number;
  readonly halfHeight: number;
}

export type CollisionShape =
  | { readonly kind: "circle"; readonly circle: Circle }
  | { readonly kind: "aabb"; readonly aabb: Aabb };

export function circlesOverlap(a: Vec2, ra: number, b: Vec2, rb: number): boolean {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = ra + rb;
  return dx * dx + dy * dy <= r * r;
}

export function aabbsOverlap(a: Vec2, halfA: Aabb, b: Vec2, halfB: Aabb): boolean {
  return (
    Math.abs(a.x - b.x) <= halfA.halfWidth + halfB.halfWidth &&
    Math.abs(a.y - b.y) <= halfA.halfHeight + halfB.halfHeight
  );
}

export function shapesOverlap(
  shapeA: CollisionShape,
  posA: Vec2,
  shapeB: CollisionShape,
  posB: Vec2,
): boolean {
  if (shapeA.kind === "circle" && shapeB.kind === "circle") {
    return circlesOverlap(posA, shapeA.circle.radius, posB, shapeB.circle.radius);
  }
  if (shapeA.kind === "aabb" && shapeB.kind === "aabb") {
    return aabbsOverlap(posA, shapeA.aabb, posB, shapeB.aabb);
  }
  if (shapeA.kind === "circle" && shapeB.kind === "aabb") {
    return circleAabbOverlap(posA, shapeA.circle.radius, posB, shapeB.aabb);
  }
  if (shapeA.kind === "aabb" && shapeB.kind === "circle") {
    return circleAabbOverlap(posB, shapeB.circle.radius, posA, shapeA.aabb);
  }
  return false;
}

/** Circle vs axis-aligned box (centered on position). */
function circleAabbOverlap(circlePos: Vec2, radius: number, aabbPos: Vec2, box: Aabb): boolean {
  const closestX = Math.min(
    Math.max(circlePos.x, aabbPos.x - box.halfWidth),
    aabbPos.x + box.halfWidth,
  );
  const closestY = Math.min(
    Math.max(circlePos.y, aabbPos.y - box.halfHeight),
    aabbPos.y + box.halfHeight,
  );
  const dx = circlePos.x - closestX;
  const dy = circlePos.y - closestY;
  return dx * dx + dy * dy <= radius * radius;
}
