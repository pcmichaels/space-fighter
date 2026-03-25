import type { GameDefaults } from "../config.js";
import { CollisionLayer, combineLayers } from "../collision/layers.js";
import type { Entity, EntityId } from "../entities/types.js";
import { add, scale, vec2 } from "../math/vec2.js";
import { Simulation, type StepContext, type StepHooks } from "../simulation/simulation.js";
import { simulationSettingsFromGameDefaults } from "../simulation/from-game-defaults.js";
import { SimulationWorld } from "../simulation/world-state.js";
import { createInitialCamera, updateCameraFollowPlayer, type CameraState } from "./camera.js";
import { earthCenterWorld, earthLineYWorld, isInAtmosphere } from "./earth-geometry.js";
import type { InputIntent } from "./input.js";
import { emptyInputIntent } from "./input.js";
import { clampVecMagnitude, headingFromRotation, normalizeOrZero, vecLength } from "./math2d.js";

export type { InputIntent } from "./input.js";
export { emptyInputIntent } from "./input.js";

export interface SpaceFighterSnapshot {
  readonly playerHp: number;
  readonly playerFuel: number;
  readonly playerMaxFuel: number;
  readonly isOutOfFuel: boolean;
  readonly earthHp: number;
  readonly score: number;
  /** Count of waves spawned this run; caps at `session.wavesToWin`. */
  readonly waveIndex: number;
  readonly camera: CameraState;
  readonly playerPosition: { x: number; y: number };
  readonly playerRotation: number;
  readonly isPlayerDestroyed: boolean;
  readonly isEarthDestroyed: boolean;
}

/**
 * Phases 3–6: player flight, bullets, camera, Earth/atmosphere drag, aliens, waves, missiles/bombs, Earth HP, scoring and win conditions.
 */
export class SpaceFighterGame {
  readonly world = new SimulationWorld();
  readonly simulation: Simulation;
  private readonly defaults: GameDefaults;

  private playerId!: EntityId;
  private camera: CameraState;

  private earthHp: number;
  private score = 0;
  private waveIndex = 0;
  private waveTimer = 0;
  private fuelStationTimer = 0;
  private rngState = 1;

  private pendingInput: InputIntent = emptyInputIntent;

  constructor(defaults: GameDefaults) {
    this.defaults = defaults;
    this.simulation = new Simulation(simulationSettingsFromGameDefaults(defaults));
    this.camera = createInitialCamera(defaults);
    this.earthHp = defaults.earth.maxHitPoints;
    this.reset();
  }

  reset(): void {
    this.world.clear();
    this.earthHp = this.defaults.earth.maxHitPoints;
    this.score = 0;
    this.waveIndex = 0;
    this.waveTimer = 0;
    this.fuelStationTimer = 0;
    this.rngState = 1;
    this.camera = createInitialCamera(this.defaults);
    this.spawnPlayer();
    this.spawnInitialFuelStations();
    const p0 = this.world.get(this.playerId);
    if (p0) {
      updateCameraFollowPlayer(this.camera, p0.transform.position);
    }
  }

  step(frameDeltaSeconds: number, input: InputIntent): void {
    this.pendingInput = input;
    const hooks: StepHooks = {
      beforePhysics: (ctx) => {
        this.beforePhysics(ctx);
      },
      onCollision: (ctx, a, b) => {
        this.onCollision(ctx, a, b);
      },
      onAI: (ctx) => {
        this.onAI(ctx);
      },
    };
    this.simulation.step(this.world, frameDeltaSeconds, hooks);
    const p = this.world.get(this.playerId);
    if (p) {
      updateCameraFollowPlayer(this.camera, p.transform.position);
    }
  }

  getSnapshot(): SpaceFighterSnapshot {
    const p = this.world.get(this.playerId);
    const fuel = p?.role?.kind === "player" ? Math.max(0, Math.floor(p.role.fuel)) : 0;
    return {
      playerHp: p?.role?.kind === "player" ? p.role.hp : 0,
      playerFuel: fuel,
      playerMaxFuel: this.defaults.player.maxFuel,
      isOutOfFuel: fuel <= 0,
      earthHp: this.earthHp,
      score: this.score,
      waveIndex: this.waveIndex,
      camera: { ...this.camera },
      playerPosition: p ? { ...p.transform.position } : { x: 0, y: 0 },
      playerRotation: p?.transform.rotation ?? 0,
      isPlayerDestroyed: !p || (p.role?.kind === "player" && p.role.hp <= 0),
      isEarthDestroyed: this.earthHp <= 0,
    };
  }

  /** Win: all configured waves spawned and no alien ships remain. */
  isVictoryConditionMet(): boolean {
    const g = this.defaults;
    if (this.waveIndex < g.session.wavesToWin) return false;
    return this.countAlienShips() === 0;
  }

  countAlienShips(): number {
    let n = 0;
    for (const id of this.world.sortedEntityIds()) {
      const e = this.world.get(id);
      if (this.isAlienShip(e)) n += 1;
    }
    return n;
  }

  private isAlienShip(e: Entity | undefined): boolean {
    if (!e?.role) return false;
    const k = e.role.kind;
    return k === "transport" || k === "fighter" || k === "bomber";
  }

  private spawnPlayer(): void {
    const g = this.defaults;
    const p = g.player;
    this.playerId = this.world.spawn({
      transform: {
        position: vec2(g.world.width / 2, g.world.height * 0.28),
        rotation: -Math.PI / 2,
      },
      velocity: { linear: vec2(0, 0), rotation: 0 },
      collision: {
        shape: { kind: "circle", circle: { radius: p.radius } },
        layer: CollisionLayer.Player,
        mask: combineLayers(CollisionLayer.Alien, CollisionLayer.AlienMissile, CollisionLayer.Bomb),
      },
      role: { kind: "player", hp: p.hitPoints, fireCooldown: 0, fuel: p.maxFuel },
    });
  }

  private beforePhysics(ctx: StepContext): void {
    const dt = ctx.deltaSeconds;
    const g = this.defaults;
    const input = this.pendingInput;

    const player = ctx.world.get(this.playerId);
    if (player?.role?.kind === "player" && player.role.hp > 0) {
      let rot = 0;
      // headingFromRotation uses +y down; increasing θ rotates the ship clockwise on screen.
      if (input.rotateLeft) rot -= g.player.rotationSpeedRadians;
      if (input.rotateRight) rot += g.player.rotationSpeedRadians;
      player.velocity.rotation = rot;

      const h = headingFromRotation(player.transform.rotation);
      const canThrust = input.thrust && player.role.fuel > 0;
      if (canThrust) {
        const acc = scale(h, g.player.thrustAcceleration * dt);
        player.velocity.linear = add(player.velocity.linear, acc);
        player.role.fuel = Math.max(
          0,
          player.role.fuel - g.player.fuelBurnPerSecondWhileThrusting * dt,
        );
      }
      player.velocity.linear = clampVecMagnitude(player.velocity.linear, g.player.maxSpeed);

      if (isInAtmosphere(player.transform.position, g)) {
        const drag = g.earth.atmosphereDragPerSecond;
        const factor = Math.max(0, 1 - drag * dt);
        const damped = scale(player.velocity.linear, factor);
        player.velocity.linear = {
          x: damped.x,
          y: damped.y + g.earth.atmosphereSinkAcceleration * dt,
        };
      }
    }

    this.runAlienVelocities(ctx);
  }

  private runAlienVelocities(ctx: StepContext): void {
    const g = this.defaults;
    const ec = earthCenterWorld(g);
    for (const id of ctx.world.sortedEntityIds()) {
      const e = ctx.world.get(id);
      if (!e?.role) continue;
      if (e.role.kind === "transport") {
        e.velocity.linear = vec2(0, g.aliens.transport.speed * 0.35);
      } else if (e.role.kind === "fighter") {
        const home = ctx.world.get(e.role.homeTransportId);
        const orbit = g.aliens.fighter.orbitRadius;
        const phase = id * 0.7;
        const ox = Math.cos(phase + ctx.deltaSeconds * 0.4) * orbit;
        const oy = Math.sin(phase + ctx.deltaSeconds * 0.4) * orbit * 0.5;
        const target = home
          ? vec2(home.transform.position.x + ox, home.transform.position.y + oy)
          : vec2(e.transform.position.x, e.transform.position.y);
        const to = normalizeOrZero(
          vec2(target.x - e.transform.position.x, target.y - e.transform.position.y),
        );
        e.velocity.linear = scale(to, g.aliens.fighter.speed);
      } else if (e.role.kind === "bomber") {
        const to = normalizeOrZero(
          vec2(ec.x - e.transform.position.x, ec.y - e.transform.position.y),
        );
        e.velocity.linear = scale(to, g.aliens.bomber.speed);
      }
    }
  }

  private onCollision(ctx: StepContext, a: EntityId, b: EntityId): void {
    const ea = ctx.world.get(a);
    const eb = ctx.world.get(b);
    if (!ea || !eb) return;

    const bulletAlien = this.resolveBulletVsAlien(ea, eb);
    if (bulletAlien) {
      const [bullet, alien] = bulletAlien;
      this.applyDamageToAlien(alien, bullet.role?.kind === "bullet" ? bullet.role.damage : 0);
      ctx.world.remove(bullet.id);
      return;
    }

    const missilePlayer = this.resolveMissileVsPlayer(ea, eb);
    if (missilePlayer) {
      const [missile, player] = missilePlayer;
      if (player.role?.kind === "player" && missile.role?.kind === "alienMissile") {
        player.role.hp -= missile.role.damage;
      }
      ctx.world.remove(missile.id);
      return;
    }

    const bombHit = this.resolveBombHits(ea, eb);
    if (bombHit) {
      const [bomb, other] = bombHit;
      if (other.role?.kind === "player") {
        other.role.hp -= 2;
      }
      ctx.world.remove(bomb.id);
    }
  }

  private resolveBulletVsAlien(ea: Entity, eb: Entity): [Entity, Entity] | undefined {
    if (ea.role?.kind === "bullet" && this.isAlienShip(eb)) return [ea, eb];
    if (eb.role?.kind === "bullet" && this.isAlienShip(ea)) return [eb, ea];
    return undefined;
  }

  private resolveMissileVsPlayer(ea: Entity, eb: Entity): [Entity, Entity] | undefined {
    if (ea.role?.kind === "alienMissile" && eb.role?.kind === "player") return [ea, eb];
    if (eb.role?.kind === "alienMissile" && ea.role?.kind === "player") return [eb, ea];
    return undefined;
  }

  private resolveBombHits(ea: Entity, eb: Entity): [Entity, Entity] | undefined {
    if (ea.role?.kind === "bomb" && eb.role?.kind === "player") return [ea, eb];
    if (eb.role?.kind === "bomb" && ea.role?.kind === "player") return [eb, ea];
    return undefined;
  }

  private applyDamageToAlien(alien: Entity, dmg: number): void {
    const r = alien.role;
    if (!r || (r.kind !== "transport" && r.kind !== "fighter" && r.kind !== "bomber")) return;
    r.hp -= dmg;
    if (r.hp <= 0) {
      this.score += this.defaults.session.pointsPerKill;
      this.world.remove(alien.id);
    }
  }

  private onAI(ctx: StepContext): void {
    const dt = ctx.deltaSeconds;
    const g = this.defaults;
    const input = this.pendingInput;

    for (const id of ctx.world.sortedEntityIds()) {
      const e = ctx.world.get(id);
      if (!e?.role) continue;
      if (e.role.kind === "bullet" || e.role.kind === "alienMissile" || e.role.kind === "bomb") {
        e.role.timeLeft -= dt;
        if (e.role.timeLeft <= 0) ctx.world.remove(id);
      }
    }

    const player = ctx.world.get(this.playerId);
    if (player?.role?.kind === "player" && player.role.hp > 0) {
      if (player.role.fireCooldown > 0) {
        player.role.fireCooldown -= dt;
      }
      if (input.fire && player.role.fireCooldown <= 0) {
        this.spawnBullet(ctx, player);
        player.role.fireCooldown = g.player.fireCooldownSeconds;
      }

      this.tryAlienWeapons(ctx, player.transform.position);
    }

    this.waveTimer -= dt;
    if (this.waveTimer <= 0 && this.waveIndex < g.session.wavesToWin) {
      this.spawnWave(ctx);
      this.score += g.session.waveBonusPerWave;
      this.waveTimer = g.waves.spawnIntervalSeconds;
      this.waveIndex += 1;
    }

    this.handleEarthLineImpacts(ctx);
    this.handleFuelStations(ctx);
    this.cleanupDeadAliens(ctx);
  }

  private handleEarthLineImpacts(ctx: StepContext): void {
    const g = this.defaults;
    const lineY = earthLineYWorld(g);

    for (const id of ctx.world.sortedEntityIds()) {
      const e = ctx.world.get(id);
      if (!e?.role) continue;
      if (e.transform.position.y < lineY) continue;

      if (e.role.kind === "player") {
        // Crash ends the run (Phase 4.2.2); large damage to guarantee destruction.
        e.role.hp -= g.earth.impactDamage.player;
        continue;
      }
      if (e.role.kind === "alienMissile" || e.role.kind === "bomb") {
        this.earthHp -= e.role.damage;
        ctx.world.remove(id);
        continue;
      }
      if (e.role.kind === "bullet") {
        ctx.world.remove(id);
        continue;
      }
      if (e.role.kind === "transport") {
        this.earthHp -= g.earth.impactDamage.transport;
        ctx.world.remove(id);
        continue;
      }
      if (e.role.kind === "fighter") {
        this.earthHp -= g.earth.impactDamage.fighter;
        ctx.world.remove(id);
        continue;
      }
      if (e.role.kind === "bomber") {
        this.earthHp -= g.earth.impactDamage.bomber;
        ctx.world.remove(id);
        continue;
      }
      if (e.role.kind === "fuelStation") {
        // Stations should never spawn under the line, but just in case.
        ctx.world.remove(id);
      }
    }
  }

  private handleFuelStations(ctx: StepContext): void {
    const g = this.defaults;
    const player = ctx.world.get(this.playerId);
    if (player?.role?.kind !== "player") return;

    // Refuel on overlap.
    const pr = g.player.radius;
    for (const id of ctx.world.sortedEntityIds()) {
      const e = ctx.world.get(id);
      if (e?.role?.kind !== "fuelStation") continue;
      const sh = e.collision?.shape;
      const rr = sh?.kind === "circle" ? sh.circle.radius : g.fuelStations.radius;
      const dx = e.transform.position.x - player.transform.position.x;
      const dy = e.transform.position.y - player.transform.position.y;
      if (dx * dx + dy * dy <= (pr + rr) * (pr + rr)) {
        player.role.fuel = g.player.maxFuel;
        ctx.world.remove(id);
      }
    }

    // Spawn to keep population near Earth.
    const existing = this.countFuelStations(ctx);
    if (existing >= g.fuelStations.maxStations) return;
    this.fuelStationTimer -= ctx.deltaSeconds;
    if (this.fuelStationTimer > 0) return;
    this.spawnFuelStation(ctx);
    this.fuelStationTimer = g.fuelStations.spawnIntervalSeconds;
  }

  private spawnInitialFuelStations(): void {
    const g = this.defaults;
    for (let i = 0; i < g.fuelStations.maxStations; i++) {
      this.spawnFuelStation({ world: this.world, deltaSeconds: 0, bounds: this.defaults.world });
    }
    this.fuelStationTimer = g.fuelStations.spawnIntervalSeconds;
  }

  private countFuelStations(ctx: StepContext): number {
    let n = 0;
    for (const id of ctx.world.sortedEntityIds()) {
      const e = ctx.world.get(id);
      if (e?.role?.kind === "fuelStation") n += 1;
    }
    return n;
  }

  private spawnFuelStation(ctx: Pick<StepContext, "world" | "bounds" | "deltaSeconds">): void {
    const g = this.defaults;
    const lineY = earthLineYWorld(g);
    const pad = g.fuelStations.xPadding;
    const x = pad + this.nextRand01() * Math.max(1, g.world.width - pad * 2);
    const minY = Math.max(0, lineY - g.fuelStations.nearEarthSpawnHeight);
    const maxY = Math.max(0, lineY - g.fuelStations.radius * 2);
    const y = minY + this.nextRand01() * Math.max(1, maxY - minY);
    ctx.world.spawn({
      transform: { position: vec2(x, y), rotation: 0 },
      velocity: { linear: vec2(0, 0), rotation: 0 },
      collision: {
        shape: { kind: "circle", circle: { radius: g.fuelStations.radius } },
        layer: 0,
        mask: 0,
      },
      role: { kind: "fuelStation" },
    });
  }

  private nextRand01(): number {
    // LCG: deterministic per reset.
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 0xffffffff;
  }

  private cleanupDeadAliens(ctx: StepContext): void {
    for (const id of ctx.world.sortedEntityIds()) {
      const e = ctx.world.get(id);
      if (!e?.role) continue;
      if (e.role.kind === "transport" && e.role.hp <= 0) ctx.world.remove(id);
      if (e.role.kind === "fighter" && e.role.hp <= 0) ctx.world.remove(id);
      if (e.role.kind === "bomber" && e.role.hp <= 0) ctx.world.remove(id);
    }
  }

  private spawnBullet(ctx: StepContext, player: Entity): void {
    const g = this.defaults;
    const h = headingFromRotation(player.transform.rotation);
    const start = add(player.transform.position, scale(h, g.player.radius + g.bullet.radius + 2));
    const v = add(scale(h, g.bullet.speed), player.velocity.linear);
    ctx.world.spawn({
      transform: { position: start, rotation: player.transform.rotation },
      velocity: { linear: v, rotation: 0 },
      collision: {
        shape: { kind: "circle", circle: { radius: g.bullet.radius } },
        layer: CollisionLayer.PlayerBullet,
        mask: CollisionLayer.Alien,
      },
      role: { kind: "bullet", damage: g.bullet.damage, timeLeft: g.bullet.lifetimeSeconds },
    });
  }

  private tryAlienWeapons(ctx: StepContext, playerPos: { x: number; y: number }): void {
    const g = this.defaults;
    for (const id of ctx.world.sortedEntityIds()) {
      const e = ctx.world.get(id);
      if (!e?.role) continue;
      if (e.role.kind === "fighter") {
        const role = e.role;
        if (role.missileCooldown > 0) role.missileCooldown -= ctx.deltaSeconds;
        const n = this.countMissiles(ctx, id);
        if (
          n < g.aliens.fighter.maxSimultaneousMissiles &&
          role.missileCooldown <= 0 &&
          vecLength(
            vec2(playerPos.x - e.transform.position.x, playerPos.y - e.transform.position.y),
          ) < 2200
        ) {
          this.spawnAlienMissile(ctx, e, playerPos, g.aliens.fighter, id);
          role.missileCooldown = g.aliens.fighter.missileCooldownSeconds;
        }
      }
      if (e.role.kind === "bomber") {
        const role = e.role;
        if (role.bombCooldown > 0) role.bombCooldown -= ctx.deltaSeconds;
        if (role.missileCooldown > 0) role.missileCooldown -= ctx.deltaSeconds;
        if (role.bombCooldown <= 0) {
          this.spawnBomb(ctx, e, id);
          role.bombCooldown = g.aliens.bomber.bombCooldownSeconds;
        }
        const n = this.countMissiles(ctx, id);
        if (n < g.aliens.bomber.maxSimultaneousMissiles && role.missileCooldown <= 0) {
          this.spawnAlienMissile(ctx, e, playerPos, g.aliens.bomber, id);
          role.missileCooldown = g.aliens.bomber.missileCooldownSeconds;
        }
      }
    }
  }

  private countMissiles(ctx: StepContext, ownerId: EntityId): number {
    let n = 0;
    for (const id of ctx.world.sortedEntityIds()) {
      const e = ctx.world.get(id);
      if (e?.role?.kind === "alienMissile" && e.role.ownerId === ownerId) n += 1;
    }
    return n;
  }

  private spawnAlienMissile(
    ctx: StepContext,
    shooter: Entity,
    target: { x: number; y: number },
    cfg: GameDefaults["aliens"]["fighter"] | GameDefaults["aliens"]["bomber"],
    ownerId: EntityId,
  ): void {
    const to = normalizeOrZero(
      vec2(target.x - shooter.transform.position.x, target.y - shooter.transform.position.y),
    );
    const v = scale(to, cfg.missileSpeed);
    ctx.world.spawn({
      transform: { position: { ...shooter.transform.position }, rotation: 0 },
      velocity: { linear: v, rotation: 0 },
      collision: {
        shape: { kind: "circle", circle: { radius: cfg.missileRadius } },
        layer: CollisionLayer.AlienMissile,
        mask: CollisionLayer.Player,
      },
      role: {
        kind: "alienMissile",
        damage: cfg.missileDamage,
        timeLeft: cfg.missileLifetimeSeconds,
        ownerId,
      },
    });
  }

  private spawnBomb(ctx: StepContext, bomber: Entity, ownerId: EntityId): void {
    const g = this.defaults;
    const ec = earthCenterWorld(g);
    const to = normalizeOrZero(
      vec2(ec.x - bomber.transform.position.x, ec.y - bomber.transform.position.y),
    );
    const v = scale(to, g.aliens.bomber.bombSpeed);
    ctx.world.spawn({
      transform: { position: { ...bomber.transform.position }, rotation: 0 },
      velocity: { linear: v, rotation: 0 },
      collision: {
        shape: { kind: "circle", circle: { radius: g.aliens.bomber.bombRadius } },
        layer: CollisionLayer.Bomb,
        mask: combineLayers(CollisionLayer.Earth, CollisionLayer.Player),
      },
      role: {
        kind: "bomb",
        damage: g.aliens.bomber.bombDamageToEarth,
        timeLeft: g.aliens.bomber.bombLifetimeSeconds,
        ownerId,
      },
    });
  }

  private spawnWave(ctx: StepContext): void {
    const g = this.defaults;
    const y = g.world.height * g.waves.spawnYFraction;
    const spacing = 220;
    const x0 = g.world.width / 2 - ((g.waves.transportsPerWave - 1) * spacing) / 2;
    const transports: EntityId[] = [];
    for (let i = 0; i < g.waves.transportsPerWave; i++) {
      const tid = this.spawnTransport(ctx, vec2(x0 + i * spacing, y));
      transports.push(tid);
    }
    for (let t = 0; t < transports.length; t++) {
      const tid = transports[t];
      if (tid === undefined) continue;
      for (let f = 0; f < g.waves.fightersPerTransport; f++) {
        this.spawnFighter(ctx, tid, vec2(x0 + t * spacing + (f - 0.5) * 70, y + 50));
      }
    }
    const bx = g.world.width * (0.25 + (this.waveIndex % 5) * 0.12);
    for (let b = 0; b < g.waves.bombersPerWave; b++) {
      this.spawnBomber(ctx, vec2(bx + b * 160, y * 0.55));
    }
  }

  private spawnTransport(ctx: StepContext, pos: ReturnType<typeof vec2>): EntityId {
    const g = this.defaults;
    const t = g.aliens.transport;
    return ctx.world.spawn({
      transform: { position: pos, rotation: 0 },
      velocity: { linear: vec2(0, 0), rotation: 0 },
      collision: {
        shape: { kind: "aabb", aabb: { halfWidth: t.halfWidth, halfHeight: t.halfHeight } },
        layer: CollisionLayer.Alien,
        mask: CollisionLayer.PlayerBullet,
      },
      role: { kind: "transport", hp: t.hitPoints },
    });
  }

  private spawnFighter(
    ctx: StepContext,
    transportId: EntityId,
    pos: ReturnType<typeof vec2>,
  ): void {
    const g = this.defaults;
    const f = g.aliens.fighter;
    ctx.world.spawn({
      transform: { position: pos, rotation: 0 },
      velocity: { linear: vec2(0, 0), rotation: 0 },
      collision: {
        shape: { kind: "circle", circle: { radius: f.radius } },
        layer: CollisionLayer.Alien,
        mask: CollisionLayer.PlayerBullet,
      },
      role: {
        kind: "fighter",
        hp: f.hitPoints,
        homeTransportId: transportId,
        missileCooldown: 0.4,
      },
    });
  }

  private spawnBomber(ctx: StepContext, pos: ReturnType<typeof vec2>): void {
    const g = this.defaults;
    const b = g.aliens.bomber;
    ctx.world.spawn({
      transform: { position: pos, rotation: 0 },
      velocity: { linear: vec2(0, 0), rotation: 0 },
      collision: {
        shape: { kind: "circle", circle: { radius: b.radius } },
        layer: CollisionLayer.Alien,
        mask: CollisionLayer.PlayerBullet,
      },
      role: {
        kind: "bomber",
        hp: b.hitPoints,
        bombCooldown: 0.5,
        missileCooldown: 1,
      },
    });
  }
}
