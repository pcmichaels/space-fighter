# Source workspace (`src/`)

This directory is the **only** place for code, `node_modules`, `package.json`, lockfile, and project tooling configs (TypeScript, ESLint, Vitest, Prettier). The repository root holds only `README.md`, `AGENTS.md`, and the top-level folders (`docs/`, `data/`, `utils/`, `src/`). See [AGENTS.md](../AGENTS.md).

## Layout

- `package.json` / `package-lock.json` — npm workspace root; `node_modules/` is installed here.
- `packages/core/` — `@space-fighter/core` shared game logic (`Simulation`, `SpaceFighterGame`, etc.).
- `packages/web/` — `@space-fighter/web` Vite + React browser client (Canvas 2D).
- `tests/` — Vitest tests.
- `vitest.config.ts`, `eslint.config.js`, `tsconfig.json`, `tsconfig.base.json` — tooling.

## Scripts

Run from **`src/`** (after `npm install`):

| Script                 | Description                                             |
| ---------------------- | ------------------------------------------------------- |
| `npm run build`        | Build all workspace packages                            |
| `npm run build:core`   | Build `@space-fighter/core` to `packages/core/dist`     |
| `npm run build:web`    | Typecheck + production build `@space-fighter/web`       |
| `npm run dev:web`      | Build core, then Vite dev server for the web app        |
| `npm run clean`        | Remove `dist/` in packages that define `clean`          |
| `npm run lint`         | ESLint (TypeScript-aware)                               |
| `npm run format`       | Prettier (includes `../docs`, `../data`, root markdown) |
| `npm run format:check` | Prettier check                                          |
| `npm run test`         | Build core, then run Vitest                             |

A React Native shell can be added later (for example `packages/native/`).
