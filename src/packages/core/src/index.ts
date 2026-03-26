export { gameDefaults, type DifficultyPresetId, type GameDefaults } from "./config.js";
export { applyDifficultyPreset } from "./game/difficulty.js";

export const CORE_PACKAGE_VERSION = "0.3.0" as const;

export type { Vec2 } from "./math/vec2.js";
export { add, scale, vec2 } from "./math/vec2.js";

export type { WorldBounds } from "./world/bounds.js";
export { clampToWorld } from "./world/bounds.js";

export type { Viewport } from "./world/viewport.js";
export {
  createViewportCenteredOn,
  viewportFitsInWorld,
  viewportNormalizedToWorld,
  worldToViewportNormalized,
} from "./world/viewport.js";

export { CollisionLayer, combineLayers, layersOverlap } from "./collision/layers.js";

export type { Aabb, Circle, CollisionShape } from "./collision/primitives.js";
export { aabbsOverlap, circlesOverlap, shapesOverlap } from "./collision/primitives.js";

export type { EntityId } from "./entities/entity-id.js";
export { nextEntityId } from "./entities/entity-id.js";
export type { GameRole } from "./entities/game-role.js";
export type { CollisionBody, Entity, Transform2D, Velocity2D } from "./entities/types.js";

export { FixedStepper } from "./simulation/timestep.js";
export { SimulationWorld } from "./simulation/world-state.js";
export {
  Simulation,
  type SimulationSettings,
  type StepContext,
  type StepHooks,
} from "./simulation/simulation.js";
export { simulationSettingsFromGameDefaults } from "./simulation/from-game-defaults.js";

export type { SpaceFighterSnapshot } from "./game/space-game.js";
export { emptyInputIntent, SpaceFighterGame, type InputIntent } from "./game/space-game.js";

export type { GameOverOutcome, SessionPhase, SpaceFighterSessionSnapshot } from "./game/session.js";
export { SpaceFighterSession } from "./game/session.js";

export type { ScorePersistence } from "./game/persistence.js";
export {
  createMemoryScorePersistence,
  createWebLocalStorageScorePersistence,
} from "./game/persistence.js";

export type { CameraState } from "./game/camera.js";
export { createInitialCamera, updateCameraFollowPlayer } from "./game/camera.js";

export {
  earthCenterWorld,
  earthLineYWorld,
  earthProximityGravityAcceleration,
  isInAtmosphere,
  isInsideEarthSolid,
} from "./game/earth-geometry.js";
