import { layersOverlap } from "../collision/layers.js";
import { shapesOverlap } from "../collision/primitives.js";
import type { EntityId } from "../entities/entity-id.js";
import { add, scale } from "../math/vec2.js";
import type { WorldBounds } from "../world/bounds.js";
import { clampToWorld } from "../world/bounds.js";
import { FixedStepper } from "./timestep.js";
import type { SimulationWorld } from "./world-state.js";

/**
 * Deterministic sub-step order (same every fixed tick):
 * 1. **beforePhysics** hook — apply accelerations / constraints before integration (optional).
 * 2. **Physics** — integrate linear and angular velocity; clamp positions to world bounds.
 * 3. **afterPhysics** hook — custom forces / constraints (optional).
 * 3. **Collision** — pairwise overlap tests (sorted entity id pairs); **onCollision** hook per hit.
 * 4. **afterCollision** hook — optional.
 * 5. **onAI** — behaviors and non-physics logic (optional).
 */

export interface StepContext {
  readonly deltaSeconds: number;
  readonly world: SimulationWorld;
  readonly bounds: WorldBounds;
}

export interface StepHooks {
  beforePhysics?(ctx: StepContext): void;
  afterPhysics?(ctx: StepContext): void;
  onCollision?(ctx: StepContext, a: EntityId, b: EntityId): void;
  afterCollision?(ctx: StepContext): void;
  onAI?(ctx: StepContext): void;
}

export interface SimulationSettings {
  readonly bounds: WorldBounds;
  readonly fixedTimestepSeconds: number;
  readonly maxSubstepsPerFrame: number;
}

export class Simulation {
  private readonly stepper: FixedStepper;

  constructor(private readonly settings: SimulationSettings) {
    this.stepper = new FixedStepper(settings.fixedTimestepSeconds, settings.maxSubstepsPerFrame);
  }

  /**
   * Advance by real frame time; runs zero or more fixed substeps, each executing the full phase pipeline.
   */
  step(world: SimulationWorld, frameDeltaSeconds: number, hooks?: StepHooks): void {
    const n = this.stepper.consumeFrameDelta(frameDeltaSeconds);
    for (let i = 0; i < n; i++) {
      this.runFixedStep(world, this.settings.fixedTimestepSeconds, hooks);
    }
  }

  private runFixedStep(world: SimulationWorld, dt: number, hooks: StepHooks | undefined): void {
    const ctx: StepContext = {
      deltaSeconds: dt,
      world,
      bounds: this.settings.bounds,
    };
    hooks?.beforePhysics?.(ctx);
    integratePhysics(world, dt, this.settings.bounds);
    hooks?.afterPhysics?.(ctx);
    runCollisionPhase(world, hooks, ctx);
    hooks?.afterCollision?.(ctx);
    hooks?.onAI?.(ctx);
  }
}

function integratePhysics(world: SimulationWorld, dt: number, bounds: WorldBounds): void {
  for (const id of world.sortedEntityIds()) {
    const e = world.get(id);
    if (!e) continue;
    const v = e.velocity.linear;
    const p = e.transform.position;
    e.transform.position = add(p, scale(v, dt));
    e.transform.rotation += e.velocity.rotation * dt;
    e.transform.position = clampToWorld(e.transform.position, bounds);
  }
}

function runCollisionPhase(
  world: SimulationWorld,
  hooks: StepHooks | undefined,
  ctx: StepContext,
): void {
  const ids = world.sortedEntityIds();
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const idA = ids[i];
      const idB = ids[j];
      if (idA === undefined || idB === undefined) continue;
      const a = world.get(idA);
      const b = world.get(idB);
      if (!a?.collision || !b?.collision) continue;
      if (
        !layersOverlap(a.collision.layer, a.collision.mask, b.collision.layer, b.collision.mask)
      ) {
        continue;
      }
      if (
        !shapesOverlap(
          a.collision.shape,
          a.transform.position,
          b.collision.shape,
          b.transform.position,
        )
      ) {
        continue;
      }
      hooks?.onCollision?.(ctx, idA, idB);
    }
  }
}
