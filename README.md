# Space Fighter

Defender-style action game: web (React), tablets, and phones (React Native), with shared game logic in TypeScript (`@space-fighter/core`).

- **Specification:** [docs/spec.md](docs/spec.md)
- **Task list:** [docs/todo.md](docs/todo.md)
- **Data folder:** [docs/data.md](docs/data.md)
- **Repository layout:** [AGENTS.md](AGENTS.md)

## Development

All application code, Node dependencies (`node_modules`), and tooling (`package.json`, TypeScript, ESLint, Vitest, Prettier) live under **`src/`**. From the repository root:

```bash
cd src
npm install
npm run build:core
npm run test
npm run dev:web
```

The last command builds the core package and starts the Vite dev server for the React web app (`@space-fighter/web`). For the **Expo** mobile app: `cd src` then `npm run dev:mobile`.

See [src/README.md](src/README.md) for scripts and structure.

## Docker (web client)

From the repository root on Windows (PowerShell), build the image (Node `npm ci`, then `build:core` and `build:web` inside the container) and run nginx on a host port (default **8080**):

```powershell
.\utils\run-docker.ps1
```

Options: `-Port 3000` (preferred host port), `-ImageName my-tag:1`, `-NoCache`, `-NoBrowser` (skip opening the default browser). If the preferred port is already taken (for example **8080** in use), the script picks the next free TCP port and warns you. After nginx is up, your **default browser** opens to the game URL. Requires [Docker](https://docs.docker.com/get-docker/) installed and running.

## Implemented (high level)

- **Phase 1:** Tooling and `@space-fighter/core` workspace under `src/`.
- **Phase 2:** Deterministic fixed-timestep simulation—world bounds, viewport in world space, entities, collision layers and overlap hooks (`Simulation`, `SimulationWorld`). Details are in [docs/spec.md](docs/spec.md) under **Shared simulation**.
- **Phases 3–5:** `SpaceFighterGame` — input intents, player thrust/drift/rotation, bullets, camera follow, Earth + atmosphere drag, transports/fighters/bombers, missiles/bombs, waves, Earth HP from **buildings** along the Earth line (ordnance and alien crashes damage buildings at the impact x), combat resolution.
- **Phase 6:** `SpaceFighterSession` — menu / playing / paused / game over; win when waves are cleared; lose on player destroyed (including **enemy missile** vs other deaths), **Earth destroyed**, or **out of fuel** — precedence is documented in [docs/spec.md](docs/spec.md) (victory overrides out-of-fuel when both apply); scoring (`pointsPerKill` +1 per alien by default, `scoreEarthBuildingDestroyed` -1 per building); pluggable high-score persistence (`createMemoryScorePersistence`, `createWebLocalStorageScorePersistence`). Tunables in [data/game-defaults.json](data/game-defaults.json) (`schemaVersion` 7).
- **Phase 7:** `@space-fighter/web` — Vite + React + Canvas 2D; `requestAnimationFrame` loop driving `SpaceFighterSession`; keyboard → `InputIntent` (Left/Right rotate, Up thrust, Space fire, Esc pause); HUD (score, lives, wave, **Earth HP**, **fuel bar + numeric fuel**, **buildings remaining/total**, low-fuel / station-proximity hints); **corner radar** (world map: Earth line, player, alien ships); buildings rendered on the main canvas; **difficulty** (Easy/Normal/Hard) on the menu; menu / pause / game over overlays; fullscreen and responsive canvas (`ResizeObserver`). Production build: `npm run build:web` from `src/`.
- **Phase 8:** `@space-fighter/mobile` — Expo + React Native; `react-native-svg` world + radar; touch **control panel** → `InputIntent`; same session flow as web; AsyncStorage high scores; `npm run dev:mobile` from `src/` ([src/packages/mobile/README.md](src/packages/mobile/README.md)).
- **Phase 9:** Testing and quality — expanded deterministic unit coverage for atmosphere/gravity, missile caps, fuel/refuel, missile->Earth and missile->player outcomes, scoring, and difficulty effects; Playwright E2E for web shell flow (menu/start/pause/resume); CI workflow at `.github/workflows/ci.yml` running lint, unit tests, build, and web E2E.
