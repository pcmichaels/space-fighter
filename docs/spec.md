# Project Specification

## Overview

Space Fighter is a defender-style action game in which the player pilots a triangular ship to protect Earth from invading alien forces. The experience targets the web (browser), tablets, and phones. Gameplay emphasizes momentum-based movement in space, aiming and thrust management, and prioritizing threats across multiple alien types with distinct behaviors.

## Requirements

### Platforms

- **Web**: playable in a modern browser as a web application.
- **Tablet and phone**: dedicated mobile clients with touch-appropriate controls (see below).

### Player ship and controls

The protagonist is a triangle-shaped ship, similar in spirit to classic defender-style games. There are **four** controls:

- **Thrust**: accelerates the ship in the direction it is currently facing.
- **Rotate right**: turns the ship clockwise.
- **Rotate left**: turns the ship counter-clockwise.
- **Fire**: emits a bullet.

**Web (default keyboard):** Left / Right arrow — rotate; **Space** — thrust; **Z** — fire; **Esc** — pause or resume when paused.

### Physics and environment

- The game takes place in **space**: the ship **drifts** with momentum. If the player rotates without matching thrust to the desired vector, the ship continues moving according to prior velocity until thrust changes it.
- The **viewport** shows only a small section of a larger playspace.
- **Earth** is part of the scenario: the player is defending it. The player ship must **avoid Earth’s atmosphere**. **Implemented behavior (shared core):** if the ship is in the atmosphere **ring** (distance from Earth center between solid Earth radius and atmosphere radius), velocity is damped tangentially and an extra **downward** (+y) acceleration is applied (`atmosphereDragPerSecond`, `atmosphereSinkAcceleration` in `game-defaults.json`). Solid Earth is a static collision disk for **bombs** (Earth HP). **Game over** when Earth HP reaches zero (shared core + `SpaceFighterSession`).

### Alien types

- **Transport**: large, carries troops, **no offensive weapons**.
- **Fighter**: small and **maneuverable**; can shoot up to **three missiles at a time**; typically stays near transport ships.
- **Bomber**: carries **no troops**; **drops bombs toward Earth**; **limited offense**—at most **one missile at a time**.

### Game objective (high level)

Aliens attack Earth; the player destroys or repels them while managing movement, atmosphere hazards, and enemy fire. **Implemented (shared core):** win when `session.wavesToWin` waves have been spawned and no transport/fighter/bomber entities remain; lose when the player is destroyed or Earth HP reaches zero. Scoring uses `session.pointsPerKill` and `session.waveBonusPerWave` (see `game-defaults.json`).

## Architecture

### Client applications

- **Web**: built with **React** for UI structure, state integration, and routing as needed; game rendering and loop may use Canvas, WebGL, or a suitable library—choice is an implementation detail.
- **Mobile (tablet/phone)**: **React Native** for shell, navigation, and native integration; game view may use React Native-compatible rendering or a shared engine layer depending on performance needs.

### Shared vs platform-specific

- **Shared**: core game rules (movement model, collision semantics, entity behaviors, difficulty parameters) should live in **plain TypeScript/JavaScript modules** usable from both web and React Native to avoid duplicating logic.
- **Platform-specific**: input (keyboard/gamepad vs touch), fullscreen/windowing, asset loading paths, and performance tuning per platform.

### Shared simulation (implemented in `@space-fighter/core`)

- **World space** uses a top-left origin with +x right, +y down; full playspace size comes from `data/game-defaults.json` (`world.width` / `world.height`). A **viewport** (default size in `viewport.widthWorldUnits` / `heightWorldUnits`) describes the visible region in world units for camera and rendering math; conversion to pixel space is platform-specific.
- **Time**: semi-fixed timestep via `FixedStepper` (target step and max substeps from config). Each fixed substep runs phases in order: optional **`beforePhysics`** → integrate linear/angular velocity and clamp to world bounds → optional `afterPhysics` → pairwise collision detection (sorted entity ids) with `onCollision` hooks → optional `afterCollision` → optional `onAI`.
- **Entities**: `SimulationWorld` stores entities with `Transform2D`, `Velocity2D`, optional `CollisionBody`, and optional **`role`** (player, bullets, aliens, missiles, bombs, Earth static).
- **Collision layers** (bitmasks): Player, PlayerBullet, Alien, AlienMissile, Bomb, Earth—pair interaction uses bitwise layer/mask tests before narrow-phase overlap.
- **`SpaceFighterGame`**: high-level loop for Phases 3–6—`InputIntent` (no DOM), player thrust/rotation/drift, bullets with cooldown, camera following the player, Earth disk + atmosphere band, transports/fighters/bombers, waves (capped by `session.wavesToWin`), missile caps, bomb damage to Earth HP, projectile hit resolution, scoring from session tunables. Tunables live in `game-defaults.json` (`schemaVersion` 3).
- **`SpaceFighterSession`**: menu / playing / paused / game over; wraps `SpaceFighterGame` and evaluates win/lose after each step; updates best score via `ScorePersistence` (memory or `localStorage` adapter).

### Web client (implemented in `@space-fighter/web`, Phase 7)

- **React + Vite** shell; **Canvas 2D** draws the world from `session.game.world` entities plus `SpaceFighterSnapshot` (camera, Earth HP, etc.).
- **Loop**: `requestAnimationFrame` passes wall-clock frame delta to `SpaceFighterSession.step` (the core `Simulation` still applies its semi-fixed substeps internally).
- **Input**: keyboard → `InputIntent` (Left/Right arrow rotate, Space thrust, Z fire, Escape to pause or resume when paused).
- **UI**: HUD (score, player HP, wave index, Earth HP); overlays for menu (best score), pause, and game over (outcome + play again / menu); optional **fullscreen**; canvas size tracks its container via **ResizeObserver** (and device pixel ratio for sharp drawing).

### Atmosphere boundary — visual feedback (Phase 4.1.4)

- **Shared core** exposes geometry via `earthCenterWorld`, `isInAtmosphere`, and `getSnapshot()` (player position, etc.). **Web (Phase 7):** Canvas draws Earth as a filled circle and a translucent outer band for the atmosphere ring. **Further polish (Phase 10):** optional HUD warning when `isInAtmosphere` is true; optional screen-edge tint when the player is deep in the band.

### Camera (Phase 4)

- **Shared core** updates `CameraState` so the viewport stays centered on the player (`updateCameraFollowPlayer`); the view is **not** clamped to world bounds so the ship remains on-screen at the viewport center while the world scrolls. Clients map camera + viewport to pixels; the web client draws stars in world space so the background moves with the playspace.

### Testing and quality

- Unit tests for deterministic game logic (physics steps, hit detection, alien AI rules where pure).
- Integration or E2E tests for critical flows on web first; mobile as the project matures.

### Deployment (future)

- Web: static hosting or a minimal server as required.
- Mobile: store distribution and build pipelines to be defined when native apps are in scope.

## Not Yet Implemented

The following are **planned or undecided**; they are not part of the current codebase until explicitly built.

1. **Cloud persistence**: online leaderboards or accounts (out of scope unless explicitly added).
2. **Advanced alien choreography**: richer formations, scripted waves, and balance beyond the current simple spawner.
3. **Audio**: music and sound effects.
4. **Visual polish**: sprites or procedural art, particles, screen shake, responsive layout for all target form factors (beyond the Phase 7 Canvas prototype; assets in Phase 10).
5. **Accessibility**: remappable controls, reduced motion, readable UI scaling.
6. **Multiplayer or online leaderboards**: out of initial scope unless added later by explicit decision.
