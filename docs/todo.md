# TODO

Numbered tasks follow the spec in [spec.md](spec.md). Effort: **S** small, **M** medium, **L** large (relative).

---

## Phase 1: Repository, tooling, and shared module layout

**Objective:** Establish `src/` as the npm workspace (including `node_modules`, tests, and shared packages), with `data/` and `docs/` at repo root per conventions; add TypeScript tooling and a **shared** game-logic package usable from web and React Native.

**Dependencies:** None.

**Effort estimate:** M.

- [x] 1.1.1 - Initialize package/workspace structure (shared game core vs app shells; document layout in README).
- [x] 1.1.2 - Configure TypeScript (strict settings), linting, and formatting for all packages.
- [x] 1.1.3 - Add build scripts so shared modules compile for consumption by React and React Native bundlers.
- [x] 1.1.4 - Create `data/` placeholders for game configuration (constants, tunable parameters) referenced by shared logic.

---

## Phase 2: Core simulation model (shared TypeScript)

**Objective:** Implement deterministic, testable **time-stepped** simulation: entity IDs, fixed or semi-fixed timestep, world bounds, and extension points for player, projectiles, and aliens.

**Dependencies:** Phase 1.

**Effort estimate:** L.

- [x] 2.1.1 - Define world coordinate system and playspace larger than a single screen (world vs screen space).
- [x] 2.1.2 - Implement simulation tick API (step/update) with deterministic ordering for physics and AI.
- [x] 2.1.3 - Add base entity types (position, velocity, rotation, collision primitives) and collision detection hooks.
- [x] 2.1.4 - Document and implement collision layers (player, bullets, aliens, missiles, bombs, Earth/atmosphere as needed).
- [x] 2.1.5 - Remove/relax any hard "upper limit" so the player can travel arbitrarily far into space (away from Earth).

---

## Phase 3: Player ship, momentum, and projectiles

**Objective:** Triangle ship with **thrust**, **rotate left/right**, and **fire** (bullet emission), including **momentum/drift** per spec.

**Dependencies:** Phase 2.

**Effort estimate:** L.

- [x] 3.1.1 - Implement thrust along facing direction and rotation rate; integrate velocity over time (drift).
- [x] 3.1.2 - Implement firing cooldown and bullet entities with motion and lifetime.
- [x] 3.1.3 - Define input **abstraction** (intent: thrust on/off, rotate left/right, fire) with no DOM/React in shared code.
- [x] 3.1.4 - Balance tunables (thrust strength, rotation speed, bullet speed) via `data/` or config.

---

## Phase 4: Viewport, camera, Earth, and atmosphere

**Objective:** **Viewport** shows a subset of the world; model **Earth** (as a flat crashable line) and **atmosphere**; add **fuel** + **fuel stations** near Earth; add **proximity gravity** toward Earth; ensure collisions and boundaries match the spec.

**Dependencies:** Phases 2–3.

**Effort estimate:** L.

- [x] 4.1.1 - Camera/viewport that follows or frames the player within the larger world.
- [x] 4.1.2 - Represent Earth (geometry or region) and atmosphere boundary in world space.
- [x] 4.1.3 - Implement atmosphere entry detection and drag-down effect on player state (document chosen rules in spec or README).
- [x] 4.1.4 - Visual feedback plan for atmosphere boundary (implementation in Phase 10 can refine assets).
- [x] 4.2.1 - Change Earth representation from disk/region to a **flat line/segment** used for collision with both player and aliens.
- [x] 4.2.2 - Implement crash/impact collision rules for ship-vs-Earth-line and alien-vs-Earth-line (damage/bounce/destroy semantics; align with lose/win rules as defined).
- [x] 4.2.3 - Implement **fuel** stat on the player; apply fuel consumption during **thrust** (rate tunable via `data/` or `game-defaults.json`).
- [x] 4.2.4 - Define behavior for **fuel depleted** (mark "out of fuel" state and trigger lose in Phase 6 rules).
- [x] 4.2.5 - Implement **fuel station spawning** in a near-Earth zone with **random positions**.
- [x] 4.2.6 - Implement fuel station interaction (refuel on contact/overlap) and render/refill behavior for both world updates and HUD.
- [x] 4.2.7 - Add **Earth buildings** anchored to the Earth line (spawn/layout rules and collision representation).
- [x] 4.2.8 - Implement building damage/destruction from alien ordnance impacts; derive Earth health from remaining buildings (or building HP).
- [x] 4.2.9 - Implement **proximity gravity** toward Earth: strength increases as ships get closer (player + aliens); harder to escape near Earth unless thrust/fuel overcome it; tunable falloff and max acceleration in config.
- [ ] 4.2.10 - Add **space fuel pickups** (spawn away from Earth as configured) and mark them destructible on projectile impact.

---

## Phase 5: Alien types and behaviors

**Objective:** **Transport** (large, troops, no weapons), **Fighter** (maneuverable, up to **three** missiles at once, stays near transports), **Bomber** (no troops, bombs toward Earth, **one** missile at a time).

**Dependencies:** Phases 2–4.

**Effort estimate:** L.

- [x] 5.1.1 - Spawn and update Transport entities; no offensive weapons; size/collision vs fighters.
- [x] 5.1.2 - Fighter AI: movement near transports, targeting, missile entities with cap of three active.
- [x] 5.1.3 - Bomber: bomb drops toward Earth, separate missile limit of one at a time.
- [x] 5.1.4 - Waves/spawning rules and alien–player projectile hit resolution (damage/kill).
- [x] 5.1.5 - Earth damage from bombs (integrate with win/lose design in Phase 6).
- [x] 5.1.6 - Adjust alien initial intent so aliens **try to attack Earth** from the start (spawning and AI targeting defaults).
- [x] 5.1.7 - Implement missile ordnance collision with the **flat Earth line** so each missile that lands on Earth reduces **Earth HP/health**.
- [x] 5.1.8 - Ensure alien missile collision with the player triggers the "ship hit by missile" loss path (loss rules in Phase 6).
- [x] 5.1.9 - Introduce **difficulty levels** (Easy → higher): tune alien speed and aggressiveness via configurable parameters.
- [ ] 5.1.10 - **Alien firing discipline:** only launch ordnance when targeting **player** or **Earth** (line/buildings); no preemptive fire without a valid target and firing solution.
- [ ] 5.1.11 - Add **player engagement range** gating: aliens fire at player only when the player is inside configured range (per type/difficulty).

---

## Phase 6: Game rules, session flow, scoring, and persistence

**Objective:** **Core gameplay loop**: start, pause, game over, restart; **win/lose** conditions; **scoring**; **persistence** (local first; cloud optional later).

**Dependencies:** Phase 5.

**Effort estimate:** L.

- [x] 6.1.1 - Decide and implement win/lose (e.g. waves cleared, Earth damage threshold, player lives).
- [x] 6.1.2 - Session state machine: menu / playing / paused / game over; restart without reload.
- [x] 6.1.3 - Scoring rules (points per kill, bonuses) and display hooks for UI.
- [x] 6.1.4 - Persist high scores locally (e.g. `localStorage` on web, AsyncStorage on native); cloud sync out of scope unless added later.
- [x] 6.1.5 - Add lose condition: **ship runs out of fuel**.
- [x] 6.1.6 - Add lose condition: **ship is hit by an enemy missile**.
- [x] 6.1.7 - Define lose/win precedence if both could occur in the same simulation step (document the rule).
- [x] 6.2.1 - Update scoring to: **+1 per alien destroyed**, **-1 per Earth building destroyed** (remove/replace wave bonus rules if they conflict with the spec).
- [ ] 6.3.1 - Add **limited player ammo** economy (consume ammo on fire; disallow firing at zero ammo except optional dry-fire feedback).
- [ ] 6.3.2 - Add **loot drop system** on alien destruction with chance for fuel, ammo, or both; tune probability/amount in config.

---

## Phase 7: Web client (React)

**Objective:** Browser app: React for shell and state; render game (Canvas/WebGL or chosen library); keyboard (and optional gamepad) mapped to input abstraction.

**Dependencies:** Phases 1–6 for playable vertical slice.

**Effort estimate:** L.

- [x] 7.1.1 - Bootstrap React app under `src/` (or `src/web/`); wire shared simulation to a game loop (`requestAnimationFrame` or fixed step).
- [x] 7.1.2 - Render playspace, ship, Earth/atmosphere, aliens, and projectiles per simulation state.
- [x] 7.1.3 - Keyboard input mapping to intents; optional fullscreen and resize handling.
- [x] 7.1.4 - UI screens: start, HUD (score/lives/wave), pause, game over; match Phase 6 flows.
- [x] 7.1.5 - Add HUD elements for **fuel** (current fuel amount/indicator) and fuel station feedback.
- [x] 7.1.6 - Render **Earth buildings** and add HUD feedback for building damage / remaining buildings (Earth health).
- [x] 7.1.7 - Add difficulty selection UI (at least Easy + one higher level) on menu/start screen.
- [x] 7.1.8 - Add **corner radar/minimap**: small overlay showing player, Earth, and alien ships in relative world position (radar-style presentation).
- [x] 7.1.9 - **Web default keys:** Left/Right/Up arrows + **Space** to fire (Esc pause); update keyboard handlers and any on-screen help text to match the spec.
- [ ] 7.1.10 - **Hull damage dots:** when player or alien ships are damaged but not destroyed, draw **black dots** on the hull (scaled to damage); wire to HP or hit state from the simulation snapshot.
- [ ] 7.1.11 - Add HUD indicators for **ammo** and in-world visuals for salvage drops/fuel pickups (including destroyed pickup feedback).

---

## Phase 8: React Native client (tablet/phone)

**Objective:** Mobile shell with **touch-appropriate controls** via a **small on-screen control panel** (and optional gestures later) driving the same shared input abstraction.

**Dependencies:** Phase 7 or parallel after Phase 6 (shared API stable).

**Effort estimate:** L.

- [x] 8.1.1 - Bootstrap React Native app; integrate shared game package.
- [x] 8.1.2 - Touch control layout that maps to thrust/rotate/fire; test on tablet and phone form factors.
- [x] 8.1.3 - Performance tuning for target devices; asset loading paths per platform.
- [x] 8.1.4 - Parity with web for core gameplay (start, pause, game over, scoring).
- [x] 8.1.5 - Add mobile HUD fuel display + fuel station UX parity with web.
- [x] 8.1.6 - Add mobile UI for difficulty selection and building/Earth-health feedback parity with web.
- [x] 8.1.7 - Add **radar/minimap** in a corner with parity to web (layout scales for phone/tablet).
- [x] 8.1.8 - Add a **small on-screen control panel** (rotate left/right, thrust, fire, pause) with compact layout that does not dominate the viewport.
- [ ] 8.1.9 - **Hull damage dots** parity with web (player + alien ships).
- [ ] 8.1.10 - Add mobile parity for ammo HUD and salvage/fuel pickup feedback.

---

## Phase 9: Testing and quality

**Objective:** Unit tests for deterministic logic; integration/E2E on **web first** per architecture.

**Dependencies:** Phases 2–7 (iterate as features land).

**Effort estimate:** M (ongoing).

- [x] 9.1.1 - Unit tests: physics step, collisions, missile caps, atmosphere rule, scoring.
- [x] 9.1.2 - Web integration or E2E for critical flows (start game, play, game over, restart).
- [x] 9.1.3 - CI pipeline: lint, test, build on change (tooling choice in Phase 1).
- [x] 9.1.4 - Add regression tests for input rotation direction and camera centering (bugs 0001 and 0004).
- [x] 9.1.5 - Add unit/integration tests for fuel consumption/refueling, fuel depletion lose state, missile->Earth damage, and missile->player lose state.
- [x] 9.1.6 - Add tests for building damage model, scoring (+1 alien, -1 building), and difficulty scaling effects on alien behavior.
- [x] 9.1.7 - Add unit tests for proximity gravity (stronger near Earth, applied to player and alien motion).
- [x] 9.1.8 - Tests for alien firing only toward player or Earth (no preemptive launch); optional assertions on AI target selection.
- [ ] 9.1.9 - Add tests for engagement-range firing, ammo depletion/reload via drops, drop probabilities, and destructible fuel pickups.

---

## Phase 10: Audio, visual polish, and accessibility

**Objective:** Music/SFX; sprites or procedural art, particles, responsive layout; **accessibility** (remap controls, reduced motion, readable UI).

**Dependencies:** Phase 7 (web); Phase 8 optional for mobile polish.

**Effort estimate:** L.

- [ ] 10.1.1 - Audio assets and integration (web first; native audio on RN).
- [ ] 10.1.2 - Art pass: ship, aliens, Earth, effects; responsive HUD for target form factors.
- [ ] 10.1.3 - Accessibility: control remapping where feasible, reduced motion option, UI scaling.

---

## Phase 11: Deployment

**Objective:** **Web**: static hosting or minimal server; **Mobile**: build and distribution pipeline when apps are release-ready.

**Dependencies:** Phases 7–8 and stable builds.

**Effort estimate:** M.

- [ ] 11.1.1 - Web production build, environment config, and hosting instructions.
- [ ] 11.1.2 - Mobile: signing, store metadata, and pipeline (when native release is in scope).
- [ ] 11.1.3 - **Multiplayer and online leaderboards** remain out of scope unless explicitly added later (see spec Not Yet Implemented).

---

## Deferred / explicit opt-in

The following are **not** required to match the base spec unless the product owner opts in:

- [ ] Online multiplayer.
- [ ] Cloud leaderboards or accounts.
