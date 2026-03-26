# @space-fighter/mobile

Expo (React Native) **Space Fighter** shell: same `@space-fighter/core` simulation as web, with **`react-native-svg`** rendering (world, buildings, entities), **`react-native-svg`** radar overlay, HUD (score, lives, wave, Earth HP, buildings, fuel bar + hints), difficulty (Easy / Normal / Hard), AsyncStorage high scores, and a **compact bottom control bar** (rotate left/right, thrust, fire, pause).

## Requirements

- Node 20+
- From repo `src/`: `npm install` (workspace links `@space-fighter/core`)

## Scripts

Run from **`src/`**:

```bash
npm run dev:mobile
```

Or from this package directory:

```bash
npm start
```

Then open in **Expo Go** (same major SDK) or run on a simulator (`npm run ios` / `npm run android` with local tooling).

## Monorepo / Metro

`metro.config.js` watches the workspace root and resolves `@space-fighter/core` to `packages/core` (built `dist/`). Run **`npm run build:core`** from `src/` before starting if core changed.

## Performance & assets (Phase 8.1.3)

- World draw uses **react-native-svg** primitives; star density matches the web `renderWorld` grid. For very low-end devices, reduce star iterations in `GameWorldSvg.tsx` if profiling shows frame drops.
- Game assets use Expo defaults under `assets/` (icons only; gameplay is vector-drawn).

## Persistence

High scores use **`@react-native-async-storage/async-storage`** with key `gameDefaults.persistence.highScoreStorageKey + "-rn"` so they do not overwrite web `localStorage` keys in hybrid dev setups.
