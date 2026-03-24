import type { GameDefaults } from "../config.js";
import type { SimulationSettings } from "./simulation.js";

export function simulationSettingsFromGameDefaults(g: GameDefaults): SimulationSettings {
  return {
    bounds: { width: g.world.width, height: g.world.height },
    fixedTimestepSeconds: g.simulation.fixedTimestepSeconds,
    maxSubstepsPerFrame: g.simulation.maxSubstepsPerFrame,
  };
}
