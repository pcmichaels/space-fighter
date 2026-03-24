import type { EntityId } from "./entity-id.js";
import type { GameRole } from "./game-role.js";
import type { Vec2 } from "../math/vec2.js";
import type { CollisionShape } from "../collision/primitives.js";

export type { EntityId } from "./entity-id.js";
export { nextEntityId } from "./entity-id.js";

/** Position + orientation (radians; forward = (cos θ, sin θ) in world space, +y down). */
export interface Transform2D {
  position: Vec2;
  rotation: number;
}

export interface Velocity2D {
  linear: Vec2;
  rotation: number;
}

export interface CollisionBody {
  shape: CollisionShape;
  layer: number;
  mask: number;
}

export interface Entity {
  readonly id: EntityId;
  transform: Transform2D;
  velocity: Velocity2D;
  collision?: CollisionBody;
  /** Gameplay payload (Phases 3–5). */
  role?: GameRole;
}
