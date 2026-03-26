import { describe, expect, it } from "vitest";
import { CORE_PACKAGE_VERSION, gameDefaults } from "@space-fighter/core";

describe("@space-fighter/core", () => {
  it("exposes package metadata and loads data defaults", () => {
    expect(CORE_PACKAGE_VERSION).toBe("0.3.0");
    expect(gameDefaults.schemaVersion).toBe(7);
    expect(gameDefaults.world.width).toBeGreaterThan(0);
    expect(gameDefaults.viewport.widthWorldUnits).toBeLessThan(gameDefaults.world.width);
    expect(gameDefaults.player.thrustAcceleration).toBeGreaterThan(0);
    expect(gameDefaults.session.wavesToWin).toBeGreaterThan(0);
    expect(gameDefaults.persistence.highScoreStorageKey.length).toBeGreaterThan(0);
  });
});
