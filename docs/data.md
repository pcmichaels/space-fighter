# Data directory (`data/`)

Repository-level configuration and persisted data (per project conventions). The `data/` folder holds **files only** (e.g. JSON)—not Markdown documentation.

## Contents

- `game-defaults.json` — tunable simulation and world parameters (`schemaVersion` **7**: **Earth** includes `proximityGravity` — `maxAcceleration`, `strengthAtReference`, `referenceDistanceWorld`, `softeningWorld`; **Earth buildings** under `earth.buildings`; **session** scoring — `pointsPerKill`, `scoreEarthBuildingDestroyed`, `wavesToWin`; **persistence** `highScoreStorageKey` for local best score). Earlier fields: player flight, bullets, Earth/atmosphere, alien tunables, waves. Includes **viewport** default size in world units (smaller than full **world** size). An identical copy lives at
  `src/packages/core/src/game-defaults.json` so `@space-fighter/core` can bundle JSON without importing
  outside its package root (TypeScript `rootDir`). The test `src/tests/data-parity.test.ts` fails if they
  diverge.

Future phases may add high scores or save data here or under platform-specific storage.
