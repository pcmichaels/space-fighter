/**
 * Tunable defaults bundled with `@space-fighter/core`.
 * The repository root file `data/game-defaults.json` must stay identical (see `tests/data-parity.test.ts` from workspace `src/`).
 */
import rawDefaults from "./game-defaults.json" with { type: "json" };

export interface GameDefaults {
  schemaVersion: number;
  simulation: {
    fixedTimestepSeconds: number;
    maxSubstepsPerFrame: number;
  };
  world: {
    width: number;
    height: number;
  };
  viewport: {
    widthWorldUnits: number;
    heightWorldUnits: number;
  };
  player: {
    thrustAcceleration: number;
    rotationSpeedRadians: number;
    maxSpeed: number;
    radius: number;
    hitPoints: number;
    fireCooldownSeconds: number;
    /** Phase 4.2: fuel resource for thrust. */
    maxFuel: number;
    fuelBurnPerSecondWhileThrusting: number;
  };
  bullet: {
    speed: number;
    lifetimeSeconds: number;
    radius: number;
    damage: number;
  };
  earth: {
    centerXFraction: number;
    /** Horizontal Earth "ground" line is at `world.height - lineYOffsetFromBottom`. */
    lineYOffsetFromBottom: number;
    /** Atmosphere is a band above the line: `lineY - atmosphereHeight .. lineY`. */
    atmosphereHeight: number;
    /** 0–1 tangential velocity damping per second in atmosphere. */
    atmosphereDragPerSecond: number;
    /** Extra downward acceleration while in atmosphere (world +y). */
    atmosphereSinkAcceleration: number;
    maxHitPoints: number;
    impactDamage: {
      transport: number;
      fighter: number;
      bomber: number;
      /** How much damage/crash penalty the player takes on Earth impact. */
      player: number;
    };
  };
  fuelStations: {
    maxStations: number;
    spawnIntervalSeconds: number;
    radius: number;
    /** Spawn stations in a band above Earth: `lineY - nearEarthSpawnHeight .. lineY - radius*2`. */
    nearEarthSpawnHeight: number;
    /** Keep stations away from extreme edges. */
    xPadding: number;
  };
  aliens: {
    transport: {
      halfWidth: number;
      halfHeight: number;
      hitPoints: number;
      speed: number;
    };
    fighter: {
      radius: number;
      hitPoints: number;
      speed: number;
      orbitRadius: number;
      missileSpeed: number;
      missileDamage: number;
      missileLifetimeSeconds: number;
      missileRadius: number;
      missileCooldownSeconds: number;
      maxSimultaneousMissiles: number;
    };
    bomber: {
      radius: number;
      hitPoints: number;
      speed: number;
      bombSpeed: number;
      bombDamageToEarth: number;
      bombRadius: number;
      bombLifetimeSeconds: number;
      bombCooldownSeconds: number;
      missileSpeed: number;
      missileDamage: number;
      missileLifetimeSeconds: number;
      missileRadius: number;
      missileCooldownSeconds: number;
      maxSimultaneousMissiles: number;
    };
  };
  waves: {
    spawnIntervalSeconds: number;
    transportsPerWave: number;
    fightersPerTransport: number;
    bombersPerWave: number;
    spawnYFraction: number;
  };
  /** Phase 6: win/lose and scoring tunables. */
  session: {
    /** Spawn this many waves; then stop spawning. Win when all alien ships are destroyed. */
    wavesToWin: number;
    pointsPerKill: number;
    /** Added to score each time a wave is spawned. */
    waveBonusPerWave: number;
  };
  /** Default key for web `localStorage` (React Native supplies its own adapter). */
  persistence: {
    highScoreStorageKey: string;
  };
}

export const gameDefaults: GameDefaults = rawDefaults as GameDefaults;
