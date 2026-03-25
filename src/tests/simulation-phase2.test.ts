import { describe, expect, it } from "vitest";
import {
  CollisionLayer,
  FixedStepper,
  Simulation,
  SimulationWorld,
  circlesOverlap,
  combineLayers,
  createViewportCenteredOn,
  gameDefaults,
  layersOverlap,
  simulationSettingsFromGameDefaults,
  vec2,
  viewportFitsInWorld,
} from "@space-fighter/core";

describe("Phase 2 simulation", () => {
  it("runs fixed timestep with deterministic substep count", () => {
    const stepper = new FixedStepper(0.25, 10);
    expect(stepper.consumeFrameDelta(0.5)).toBe(2);
    expect(stepper.consumeFrameDelta(0)).toBe(0);
    expect(stepper.consumeFrameDelta(1.0)).toBe(4);
  });

  it("caps substeps per frame", () => {
    const stepper = new FixedStepper(0.1, 3);
    expect(stepper.consumeFrameDelta(10)).toBe(3);
  });

  it("integrates physics and collisions deterministically", () => {
    const settings = simulationSettingsFromGameDefaults(gameDefaults);
    const sim = new Simulation(settings);
    const world = new SimulationWorld();

    const idA = world.spawn({
      transform: { position: vec2(100, 100), rotation: 0 },
      velocity: { linear: vec2(10, 0), rotation: 0 },
      collision: {
        shape: { kind: "circle", circle: { radius: 5 } },
        layer: CollisionLayer.Player,
        mask: CollisionLayer.Alien,
      },
    });

    const idB = world.spawn({
      transform: { position: vec2(105, 100), rotation: 0 },
      velocity: { linear: vec2(-10, 0), rotation: 0 },
      collision: {
        shape: { kind: "circle", circle: { radius: 5 } },
        layer: CollisionLayer.Alien,
        mask: CollisionLayer.Player,
      },
    });

    const hits: string[] = [];
    sim.step(world, settings.fixedTimestepSeconds, {
      onCollision(_ctx, a, b) {
        hits.push(`${String(a)}<->${String(b)}`);
      },
    });

    expect(hits.length).toBeGreaterThan(0);
    const pA = world.get(idA)!.transform.position;
    const pB = world.get(idB)!.transform.position;
    expect(circlesOverlap(pA, 5, pB, 5)).toBe(true);
  });

  it("respects collision layer masks", () => {
    expect(
      layersOverlap(
        CollisionLayer.Player,
        CollisionLayer.Alien,
        CollisionLayer.Alien,
        CollisionLayer.Player,
      ),
    ).toBe(true);
    expect(
      layersOverlap(
        CollisionLayer.Player,
        CollisionLayer.PlayerBullet,
        CollisionLayer.Alien,
        combineLayers(CollisionLayer.Player, CollisionLayer.PlayerBullet),
      ),
    ).toBe(false);
  });

  it("models viewport smaller than world", () => {
    const vp = createViewportCenteredOn(
      gameDefaults.world.width / 2,
      gameDefaults.world.height / 2,
      gameDefaults.viewport.widthWorldUnits,
      gameDefaults.viewport.heightWorldUnits,
    );
    expect(viewportFitsInWorld(vp, gameDefaults.world)).toBe(true);
    expect(gameDefaults.viewport.widthWorldUnits).toBeLessThan(gameDefaults.world.width);
  });

  it("does not clamp upward travel (Phase 2.1.5)", () => {
    const settings = simulationSettingsFromGameDefaults(gameDefaults);
    const sim = new Simulation(settings);
    const world = new SimulationWorld();
    const id = world.spawn({
      transform: { position: vec2(100, 1), rotation: 0 },
      velocity: { linear: vec2(0, -250), rotation: 0 },
    });

    // Step enough real-time to run multiple fixed substeps.
    for (let i = 0; i < 30; i++) {
      sim.step(world, settings.fixedTimestepSeconds, {});
    }

    const y = world.get(id)!.transform.position.y;
    expect(y).toBeLessThan(0);
  });
});
