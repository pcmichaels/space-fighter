import { describe, expect, it } from "vitest";
import {
  earthCenterWorld,
  earthProximityGravityAcceleration,
  gameDefaults,
  vec2,
} from "@space-fighter/core";

describe("earthProximityGravityAcceleration (Phase 4.2.9)", () => {
  it("pulls toward Earth center (same horizontal as center, above line)", () => {
    const g = gameDefaults;
    const ec = earthCenterWorld(g);
    const p = vec2(ec.x, ec.y - 2000);
    const a = earthProximityGravityAcceleration(p, g);
    expect(a.y).toBeGreaterThan(0);
    expect(a.x).toBeCloseTo(0, 5);
  });

  it("is stronger when closer to Earth than when farther away", () => {
    const g = gameDefaults;
    const ec = earthCenterWorld(g);
    const near = vec2(ec.x, ec.y - 800);
    const far = vec2(ec.x, ec.y - 4500);
    const aNear = earthProximityGravityAcceleration(near, g);
    const aFar = earthProximityGravityAcceleration(far, g);
    expect(Math.hypot(aNear.x, aNear.y)).toBeGreaterThan(Math.hypot(aFar.x, aFar.y));
  });

  it("matches strengthAtReference at referenceDistanceWorld (before max cap)", () => {
    const g = gameDefaults;
    const ec = earthCenterWorld(g);
    const ref = g.earth.proximityGravity.referenceDistanceWorld;
    const p = vec2(ec.x, ec.y - ref);
    const a = earthProximityGravityAcceleration(p, g);
    const mag = Math.hypot(a.x, a.y);
    expect(mag).toBeCloseTo(g.earth.proximityGravity.strengthAtReference, 1);
  });

  it("respects maxAcceleration cap", () => {
    const g = gameDefaults;
    const ec = earthCenterWorld(g);
    const near = vec2(ec.x, ec.y - 120);
    const a = earthProximityGravityAcceleration(near, g);
    expect(Math.hypot(a.x, a.y)).toBeLessThanOrEqual(
      g.earth.proximityGravity.maxAcceleration + 1e-6,
    );
  });
});
