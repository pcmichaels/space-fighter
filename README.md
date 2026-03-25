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

The last command builds the core package and starts the Vite dev server for the React web app (`@space-fighter/web`).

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
- **Phases 3–5:** `SpaceFighterGame` — input intents, player thrust/drift/rotation, bullets, camera follow, Earth + atmosphere drag, transports/fighters/bombers, missiles/bombs, waves, Earth HP from bombs, combat resolution.
- **Phase 6:** `SpaceFighterSession` — menu / playing / paused / game over; win (all `session.wavesToWin` waves spawned and no alien ships left) or lose (player or Earth destroyed); scoring (`pointsPerKill`, `waveBonusPerWave`); pluggable high-score persistence (`createMemoryScorePersistence`, `createWebLocalStorageScorePersistence`). Tunables in [data/game-defaults.json](data/game-defaults.json) (`schemaVersion` 3).
- **Phase 7:** `@space-fighter/web` — Vite + React + Canvas 2D; `requestAnimationFrame` loop driving `SpaceFighterSession`; keyboard → `InputIntent` (arrows rotate, Space thrust, Z fire, Esc pause); HUD (score, lives, wave, Earth HP); menu / pause / game over overlays; fullscreen and responsive canvas (`ResizeObserver`). Production build: `npm run build:web` from `src/`.
