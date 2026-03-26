# Project Specification

## Overview

Space Fighter is a defender-style action game in which the player pilots a triangular ship to protect Earth from invading alien forces. The experience targets the web (browser), tablets, and phones. Gameplay emphasizes momentum-based movement in space, aiming and thrust management, and prioritizing threats across multiple alien types with distinct behaviors. Planned changes to Earth geometry, fuel, and lose conditions are listed under [Feature requests](#feature-requests); until those are implemented, behavior may follow the older descriptions in [Architecture](#architecture).

## Requirements

### Platforms

- **Web**: playable in a modern browser as a web application.
- **Tablet and phone**: dedicated mobile clients with a **small on-screen control panel** for touch input (see **Player ship and controls**).

### Player ship and controls

The protagonist is a triangle-shaped ship, similar in spirit to classic defender-style games. There are **four** controls:

- **Thrust**: accelerates the ship in the direction it is currently facing.
- **Rotate right**: turns the ship clockwise.
- **Rotate left**: turns the ship counter-clockwise.
- **Fire**: emits a bullet.

- **Web (default keyboard):** **Left arrow** / **Right arrow** — rotate left / rotate right; **Up arrow** — thrust; **Space** — fire; **Esc** — pause or resume when paused.
- **Mobile (default touch):** A **small panel** on the screen provides touch targets for the same four actions (rotate left, rotate right, thrust, fire) plus pause as needed; it should stay compact and avoid obscuring the main playspace more than necessary.

### Physics and environment

- The game takes place in **space**: the ship **drifts** with momentum. If the player rotates without matching thrust to the desired vector, the ship continues moving according to prior velocity until thrust changes it.
- The **viewport** shows only a small section of a larger playspace.
- **Earth** is part of the scenario: the player is defending it. The player ship must **avoid Earth’s atmosphere**. **Implemented behavior (shared core):** if the ship is in the atmosphere **ring** (distance from Earth center between solid Earth radius and atmosphere radius), velocity is damped tangentially and an extra **downward** (+y) acceleration is applied (`atmosphereDragPerSecond`, `atmosphereSinkAcceleration` in `game-defaults.json`). Solid Earth is a static collision disk for **bombs** (Earth HP). **Game over** when Earth HP reaches zero (shared core + `SpaceFighterSession`).

### Alien types

- **Transport**: large, carries troops, **no offensive weapons**.
- **Fighter**: small and **maneuverable**; can shoot up to **three missiles at a time**; typically stays near transport ships.
- **Bomber**: carries **no troops**; **drops bombs toward Earth**; **limited offense**—at most **one missile at a time**.

### Game objective (high level)

Aliens attack Earth; the player destroys or repels them while managing movement, atmosphere hazards, and enemy fire. **Implemented (shared core):** win when `session.wavesToWin` waves have been spawned and no transport/fighter/bomber entities remain; lose when the player is destroyed or Earth HP reaches zero. Scoring: **`session.pointsPerKill`** per alien destroyed (default **+1**), **`session.scoreEarthBuildingDestroyed`** per Earth building destroyed (default **-1**); no per-wave score bonus (see `game-defaults.json`).

## Feature requests

The following items are **requested** product behavior. They are not necessarily implemented yet; where they conflict with [Architecture](#architecture), implementation work should converge on this section.

1. **Earth as a flat line** — Earth is modeled as a **flat line** (e.g. a horizontal segment or edge) that acts as a **solid barrier**. Both the **player ship** and **alien ships** can **crash into** it (collision rules: destruction, bounce, or damage—exact outcome is an implementation detail, but the line is shared collision geometry for all craft).

2. **No upper limit on travel** — There is **no upper bound** on how far the player may move **into space** (the direction away from Earth). The player may travel arbitrarily far in that direction; the simulation or world should not impose a hard ceiling that blocks upward exploration.

3. **Fuel** — The player has a **fuel** reserve. **Thrust** consumes a **small amount of fuel** for as long as thrust is applied (or per fixed time step—exact rate is tunable). Rotation and firing do not need to consume fuel unless design later says otherwise.

4. **Fuel stations near Earth** — **Refueling** is only available **near Earth**. **Fuel stations** spawn at **random positions** in that near-Earth zone (e.g. distributed along or above the Earth line). Stations restock fuel on contact or overlap—interaction details are implementation details.

5. **Earth health from alien attacks** — Aliens **initially seek to attack Earth**. Each **enemy missile** (or equivalent ordnance) that **lands on or hits Earth** reduces **Earth health** by some amount. This aligns Earth HP with missile strikes as well as any other Earth-targeting weapons already in the design.

6. **Lose conditions** — The game is **lost** when **any** of these occurs:
   - **Earth** has sustained **damage at or above** a configured threshold (Earth health reaches zero or a fail state); or
   - The **ship runs out of fuel** (fuel depleted with no recovery before a fail rule triggers); or
   - The **player ship is hit by an enemy missile** (player destruction).

   Win conditions remain as in the rest of the spec (e.g. waves cleared); if both win and lose are possible in the same frame, define precedence in implementation (typically lose first).

   **Implemented precedence (`SpaceFighterSession` after each step):** (1) player destroyed — if the fatal hit was from an `alienMissile`, outcome **`playerHitByMissile`**; otherwise **`playerDestroyed`** (e.g. Earth crash, bomb); (2) **`earthDestroyed`**; (3) **`victory`** when win conditions are met; (4) **`outOfFuel`** when fuel is depleted and the run has not already ended. So ship destruction and Earth loss beat a would-be victory on the same step; **victory beats out-of-fuel** when both would apply (e.g. mission complete with an empty tank).

7. **Levels / difficulty** — Introduce difficulty levels (at minimum **Easy** and one or more **higher** levels). On **Easy**, aliens are **slower** and **less aggressive**; at higher levels, aliens become **faster** and **more aggressive** (e.g. higher turn rate, pursuit strength, firing rates, tighter formations, shorter reaction times—exact parameters are implementation tunables).

8. **Buildings on Earth line** — In addition to Earth being a flat line, add **buildings** attached to the Earth line. **Damage to buildings** represents **damage to Earth**: Earth health is effectively derived from the number/health of buildings remaining. Missiles/bombs impacting Earth should primarily damage/destroy buildings.

9. **Scoring (simple)** — Scoring uses a simple rule:
   - **+1** score for each **alien destroyed**
   - **-1** score for each **Earth building destroyed**

   If score would go negative, allow it to go negative unless a later rule clamps it (not required by this request).

10. **Proximity gravity (Earth)** — As ships (player and aliens) get **closer to Earth**, **gravity** increasingly affects them: acceleration **toward Earth** grows stronger near the surface (or along the Earth line), so it becomes **harder to pull away** or maintain altitude unless the player applies enough thrust (and has fuel). **Implemented:** `earth.proximityGravity` in `game-defaults.json` — acceleration toward `earthCenterWorld`, inverse-square falloff with softening, capped by `maxAcceleration`; applied each tick to the player (before atmosphere drag) and to alien velocities. Optional UI feedback remains polish.

11. **Radar / minimap** — A **small map** in a **screen corner** (radar-style) shows the **player ship**, **Earth**, and **alien ships** in **relative position** to each other (world positions projected into the minimap). It is a situational awareness aid, not a second full-resolution view: scale, padding, and which entities to include (e.g. missiles optional) are implementation details; styling may evoke a radar (e.g. dark panel, sweep optional).

12. **Default controls (web + mobile)** — **Web:** **Left**, **Right**, and **Up** arrow keys plus **Space** to fire (and **Esc** for pause), as specified under **Player ship and controls**. **Mobile:** a **small on-screen control panel** for touch, as specified there. Implementation should replace any prior default bindings (e.g. Space for thrust, **Z** for fire) where they still exist in code.

13. **Hull damage visualization** — When a **ship** (player or alien) is **hit but not destroyed**, its graphics show **black dots** on the hull to denote damage. Dot count or density should reflect how hurt the ship is (e.g. scaled by missing HP or hit count); exact placement may be procedural. Destroyed ships use normal destruction visuals instead of dots.

14. **Alien firing discipline** — Alien craft **only fire at the player ship or at Earth** (including the Earth line, atmosphere, or **buildings** on Earth as valid “Earth” targets). They **do not fire preemptively**: no shooting into empty space, suppressive fire without a player/Earth solution, or firing on a cadence unrelated to having a valid target toward one of those two. (Implementation: gate missile/bomb launch on acquired target + firing solution.)

15. **Alien engagement range for player fire** — Alien ships start firing at the **player ship** when the player enters a configured **engagement range**. Outside that range, they do not shoot at the player unless they are targeting Earth. This range can vary by alien type and difficulty.

16. **Limited player ammunition and salvage drops** — The player has a **limited ammo** reserve for fired shots. When alien ships are destroyed, there is a **chance** they drop loot containing **fuel**, **ammunition**, or **both**. Drop chance and amounts are tunable per alien type/difficulty.

17. **Fuel pickups in space are destructible** — Fuel can appear in space (not only near Earth). These fuel objects are **destructible**: if fired on (by player or alien ordnance), they are destroyed and cannot be collected.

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
- **Entities**: `SimulationWorld` stores entities with `Transform2D`, `Velocity2D`, optional `CollisionBody`, and optional **`role`** (player, bullets, aliens, missiles, bombs, fuel stations, **Earth buildings**).
- **Collision layers** (bitmasks): Player, PlayerBullet, Alien, AlienMissile, Bomb, Earth—pair interaction uses bitwise layer/mask tests before narrow-phase overlap.
- **`SpaceFighterGame`**: high-level loop for Phases 3–6—`InputIntent` (no DOM), player thrust/rotation/drift, **proximity gravity** toward Earth, bullets with cooldown, camera following the player, **flat Earth line** + atmosphere band + **buildings** along the line (Earth HP = sum of building HP), transports/fighters/bombers, waves (capped by `session.wavesToWin`), missile caps, ordnance and alien crashes damage buildings at impact x, projectile hit resolution, scoring from session tunables (`pointsPerKill`, `scoreEarthBuildingDestroyed`). Tunables live in `game-defaults.json` (`schemaVersion` 7).
- **`SpaceFighterSession`**: menu / playing / paused / game over; wraps `SpaceFighterGame` and evaluates win/lose after each step; updates best score via `ScorePersistence` (memory or `localStorage` adapter).

### Web client (implemented in `@space-fighter/web`, Phase 7)

- **React + Vite** shell; **Canvas 2D** draws the world from `session.game.world` entities plus `SpaceFighterSnapshot` (camera, Earth HP, etc.).
- **Loop**: `requestAnimationFrame` passes wall-clock frame delta to `SpaceFighterSession.step` (the core `Simulation` still applies its semi-fixed substeps internally).
- **Input**: keyboard → `InputIntent` (**Left/Right** arrow rotate, **Up** arrow thrust, **Space** fire, **Escape** to pause or resume when paused).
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
