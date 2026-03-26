/**
 * Tunable defaults bundled with `@space-fighter/core`.
 * The repository root file `data/game-defaults.json` must stay identical (see `tests/data-parity.test.ts` from workspace `src/`).
 */
import rawDefaults from "./game-defaults.json";

/** Named difficulty tier; maps to `difficulty.presets`. */
export type DifficultyPresetId = "easy" | "normal" | "hard";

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
    buildings: {
      count: number;
      halfWidth: number;
      halfHeight: number;
      hitPointsEach: number;
      edgePadding: number;
    };
    impactDamage: {
      transport: number;
      fighter: number;
      bomber: number;
      /** How much damage/crash penalty the player takes on Earth impact. */
      player: number;
    };
    /** Acceleration toward Earth center (line at `earthLineY`); stronger when closer — inverse-square with softening. */
    proximityGravity: {
      /** Upper cap on gravity acceleration magnitude (world units / s²). */
      maxAcceleration: number;
      /** Magnitude at `referenceDistanceWorld` before cap (before softening term). */
      strengthAtReference: number;
      /** Distance at which `strengthAtReference` is the nominal strength (see `earthProximityGravityAcceleration`). */
      referenceDistanceWorld: number;
      /** Added to distance in denominator to avoid singularity at Earth center. */
      softeningWorld: number;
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
  /** Phase 5.1: default alien intent — steer and aim ordnance toward Earth. */
  alienCombat: {
    /** 0 = aim at player only, 1 = aim at Earth line. */
    missileTargetEarthWeight: number;
    /** 0 = orbit home only, 1 = steer toward Earth. */
    fighterSteerTowardEarthWeight: number;
    /** 0 = drift only, 1 = steer toward Earth. */
    transportSteerTowardEarthWeight: number;
  };
  /** Phase 5.1.9: speed / aggression tuning (applied via `applyDifficultyPreset`). */
  difficulty: {
    defaultPreset: DifficultyPresetId;
    presets: Record<
      DifficultyPresetId,
      {
        speedMultiplier: number;
        aggressionMultiplier: number;
        fighterMissileEngagementRangeWorldUnits: number;
      }
    >;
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
      /** Damage to Earth HP when this missile crosses the Earth line. */
      missileDamageToEarth: number;
      missileLifetimeSeconds: number;
      missileRadius: number;
      missileCooldownSeconds: number;
      maxSimultaneousMissiles: number;
      /** How close a fighter must be to the player to fire missiles (world units). */
      missileEngagementRangeWorldUnits: number;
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
      missileDamageToEarth: number;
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
    /** Points added per alien ship destroyed (spec: +1). */
    pointsPerKill: number;
    /** Added to score when an Earth building is destroyed (spec: -1). */
    scoreEarthBuildingDestroyed: number;
  };
  /** Default key for web `localStorage` (React Native supplies its own adapter). */
  persistence: {
    highScoreStorageKey: string;
  };
}

export const gameDefaults: GameDefaults = rawDefaults as GameDefaults;
