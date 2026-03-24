# Source workspace (`src/`)

This directory is the **only** place for code, `node_modules`, `package.json`, lockfile, and project tooling configs (TypeScript, ESLint, Vitest, Prettier). The repository root holds only `README.md`, `AGENTS.md`, and the top-level folders (`docs/`, `data/`, `utils/`, `src/`). See [AGENTS.md](../AGENTS.md).

## Layout

- `package.json` / `package-lock.json` — npm workspace root; `node_modules/` is installed here.
- `packages/core/` — `@space-fighter/core` shared game logic (`Simulation`, `SpaceFighterGame`, etc.).
- `tests/` — Vitest tests.
- `vitest.config.ts`, `eslint.config.js`, `tsconfig.json`, `tsconfig.base.json` — tooling.

## Scripts

Run from **`src/`** (after `npm install`):

| Script                 | Description                                             |
| ---------------------- | ------------------------------------------------------- |
| `npm run build`        | Build all workspace packages                            |
| `npm run build:core`   | Build `@space-fighter/core` to `packages/core/dist`     |
| `npm run clean`        | Remove `dist/` in packages that define `clean`          |
| `npm run lint`         | ESLint (TypeScript-aware)                               |
| `npm run format`       | Prettier (includes `../docs`, `../data`, root markdown) |
| `npm run format:check` | Prettier check                                          |
| `npm run test`         | Build core, then run Vitest                             |

Future app shells (e.g. React web) should be added as subfolders here (for example `web/`, `native/`).
