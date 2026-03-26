import type { GameDefaults } from "@space-fighter/core";
import {
  createViewportCenteredOn,
  earthLineYWorld,
  worldToViewportNormalized,
  type SpaceFighterSnapshot,
  type Viewport,
} from "@space-fighter/core";
import type { Entity } from "@space-fighter/core";
import playerSpaceshipUrl from "../../mobile/assets/player-spaceship.png";
import alienMissileUrl from "../../mobile/assets/alien-missile.png";

type SpriteState = {
  readonly img: HTMLImageElement;
  loaded: boolean;
  failed: boolean;
};

const spriteCache = new Map<string, SpriteState>();
const spriteDebugLogged = new Set<string>();
const spriteFallbackDebugLogged = new Set<string>();
const spriteDrawPathLogged = new Set<string>();

function getSpriteState(url: string): SpriteState {
  const cached = spriteCache.get(url);
  if (cached) return cached;
  const img = new Image();
  const state: SpriteState = { img, loaded: false, failed: false };
  img.decoding = "async";
  img.onload = () => {
    state.loaded = true;
    if (!spriteDebugLogged.has(url)) {
      console.info(`[sprite] loaded: ${url}`);
      spriteDebugLogged.add(url);
    }
  };
  img.onerror = () => {
    state.failed = true;
    console.error(`Failed to load sprite asset: ${url}`);
  };
  img.src = url;
  spriteCache.set(url, state);
  return state;
}

function isSpriteReady(state: SpriteState): boolean {
  if (state.failed) return false;
  if (state.loaded) return true;
  const readyByComplete = state.img.complete && state.img.naturalWidth > 0;
  if (readyByComplete) {
    const url = state.img.currentSrc || state.img.src;
    if (!spriteDebugLogged.has(url)) {
      console.info(
        `[sprite] ready via complete/naturalWidth: ${url} (${state.img.naturalWidth}x${state.img.naturalHeight})`,
      );
      spriteDebugLogged.add(url);
    }
  }
  return readyByComplete;
}

/**
 * Draw the playspace from the simulation world. Uses CSS pixel dimensions (after DPR transform on the context).
 */
export function renderWorld(
  ctx: CanvasRenderingContext2D,
  cssWidth: number,
  cssHeight: number,
  defaults: GameDefaults,
  snap: SpaceFighterSnapshot,
  entities: Iterable<Entity>,
): void {
  ctx.save();
  ctx.fillStyle = "#050810";
  ctx.fillRect(0, 0, cssWidth, cssHeight);

  const viewport = createViewportCenteredOn(
    snap.camera.centerX,
    snap.camera.centerY,
    defaults.viewport.widthWorldUnits,
    defaults.viewport.heightWorldUnits,
  );

  const toCanvas = (wx: number, wy: number): [number, number] => {
    const n = worldToViewportNormalized({ x: wx, y: wy }, viewport);
    return [n.x * cssWidth, n.y * cssHeight];
  };

  drawStars(ctx, viewport, toCanvas, cssWidth, cssHeight);

  const lineY = earthLineYWorld(defaults);
  const topAtmY = lineY - defaults.earth.atmosphereHeight;
  const [, lineCy] = toCanvas(0, lineY);
  const [, atmCy] = toCanvas(0, topAtmY);

  // Atmosphere band.
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = "rgba(120, 190, 255, 0.35)";
  ctx.fillRect(0, Math.min(atmCy, lineCy), cssWidth, Math.abs(lineCy - atmCy));
  ctx.restore();

  // Earth (filled below line) + horizon stroke.
  const earthGrad = ctx.createLinearGradient(0, lineCy - 6, 0, lineCy + 28);
  earthGrad.addColorStop(0, "#2a8a72");
  earthGrad.addColorStop(0.5, "#1a5c4a");
  earthGrad.addColorStop(1, "#0d3d32");
  ctx.fillStyle = earthGrad;
  ctx.fillRect(0, lineCy, cssWidth, cssHeight - lineCy);
  ctx.strokeStyle = "rgba(120, 255, 210, 0.6)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, lineCy);
  ctx.lineTo(cssWidth, lineCy);
  ctx.stroke();

  const sorted = [...entities].sort((a, b) => a.id - b.id);
  for (const e of sorted) {
    if (e.role?.kind === "earthBuilding") {
      drawEarthBuilding(ctx, e, defaults, toCanvas, cssWidth, cssHeight);
    }
  }
  for (const e of sorted) {
    if (!e.role) continue;
    if (e.role.kind === "earthBuilding") continue;
    switch (e.role.kind) {
      case "player":
        if (!snap.isPlayerDestroyed) {
          drawPlayer(ctx, e, toCanvas);
        }
        break;
      case "fuelStation":
        drawFuelStation(ctx, e, defaults, toCanvas, cssWidth, cssHeight);
        break;
      case "transport":
        drawTransport(ctx, e, viewport, toCanvas);
        break;
      case "fighter":
        drawAlienCircle(ctx, e, "#e85858", viewport, toCanvas);
        break;
      case "bomber":
        drawAlienCircle(ctx, e, "#b848d8", viewport, toCanvas);
        break;
      case "bullet":
        drawDot(ctx, e.transform.position.x, e.transform.position.y, 4, "#ffffff", toCanvas);
        break;
      case "alienMissile":
        drawAlienMissile(ctx, e, toCanvas);
        break;
      case "bomb":
        drawDot(ctx, e.transform.position.x, e.transform.position.y, 7, "#ff3333", toCanvas);
        break;
    }
  }

  ctx.restore();
}

function drawEarthBuilding(
  ctx: CanvasRenderingContext2D,
  e: Entity,
  defaults: GameDefaults,
  toCanvas: (wx: number, wy: number) => [number, number],
  cssWidth: number,
  cssHeight: number,
): void {
  const b = defaults.earth.buildings;
  const sh = e.collision?.shape;
  const hw = sh?.kind === "aabb" ? sh.aabb.halfWidth : b.halfWidth;
  const hh = sh?.kind === "aabb" ? sh.aabb.halfHeight : b.halfHeight;
  const cx = e.transform.position.x;
  const cy = e.transform.position.y;
  const left = cx - hw;
  const top = cy - hh;
  const right = cx + hw;
  const bottom = cy + hh;
  const [x1, y1] = toCanvas(left, top);
  const [x2, y2] = toCanvas(right, bottom);
  const x = Math.min(x1, x2);
  const y = Math.min(y1, y2);
  const w = Math.abs(x2 - x1);
  const h = Math.abs(y2 - y1);
  if (x > cssWidth + 80 || x + w < -80 || y > cssHeight + 120 || y + h < -120) return;
  ctx.save();
  ctx.fillStyle = "rgba(118, 142, 168, 0.92)";
  ctx.strokeStyle = "rgba(20, 28, 40, 0.55)";
  ctx.lineWidth = 2;
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
  ctx.fillRect(x + w * 0.15, y + h * 0.12, w * 0.22, h * 0.2);
  ctx.restore();
}

function drawFuelStation(
  ctx: CanvasRenderingContext2D,
  e: Entity,
  defaults: GameDefaults,
  toCanvas: (wx: number, wy: number) => [number, number],
  cssWidth: number,
  cssHeight: number,
): void {
  const sh = e.collision?.shape;
  const rWorld = sh?.kind === "circle" ? sh.circle.radius : defaults.fuelStations.radius;
  const [cx, cy] = toCanvas(e.transform.position.x, e.transform.position.y);
  if (cx < -50 || cx > cssWidth + 50 || cy < -50 || cy > cssHeight + 50) return;
  const [px, py] = toCanvas(e.transform.position.x + rWorld, e.transform.position.y);
  const r = Math.max(3, Math.hypot(px - cx, py - cy));
  ctx.save();
  ctx.fillStyle = "rgba(250, 204, 21, 0.85)";
  ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function fract01(v: number): number {
  return v - Math.floor(v);
}

/**
 * Dense world-space stars in a grid around the visible viewport so parallax clearly shows movement
 * (centered camera + sparse world stars made motion hard to see).
 */
function drawStars(
  ctx: CanvasRenderingContext2D,
  viewport: Viewport,
  toCanvas: (wx: number, wy: number) => [number, number],
  cssWidth: number,
  cssHeight: number,
): void {
  const cell = 88;
  const margin = cell * 2;
  const minGX = Math.floor((viewport.centerX - viewport.halfWidth - margin) / cell);
  const maxGX = Math.ceil((viewport.centerX + viewport.halfWidth + margin) / cell);
  const minGY = Math.floor((viewport.centerY - viewport.halfHeight - margin) / cell);
  const maxGY = Math.ceil((viewport.centerY + viewport.halfHeight + margin) / cell);

  ctx.save();
  for (let gx = minGX; gx <= maxGX; gx++) {
    for (let gy = minGY; gy <= maxGY; gy++) {
      const base = gx * 318211 + gy * 70123;
      for (let k = 0; k < 4; k++) {
        const seed = base + k * 199;
        const u = fract01(Math.sin(seed * 12.9898) * 43758.5453);
        const v = fract01(Math.cos(seed * 78.233) * 28411.121);
        const wx = gx * cell + u * cell;
        const wy = gy * cell + v * cell;
        const [cx, cy] = toCanvas(wx, wy);
        if (cx < -4 || cx > cssWidth + 4 || cy < -4 || cy > cssHeight + 4) continue;
        const s = 1 + (k % 3);
        ctx.globalAlpha = 0.22 + (k % 4) * 0.07;
        ctx.fillStyle = k % 5 === 0 ? "#ddeeff" : "#aaccff";
        ctx.fillRect(cx, cy, s, s);
      }
    }
  }
  ctx.restore();
}

/** True if an axis-aligned world rectangle overlaps the camera viewport (world units). */
function worldRectIntersectsViewport(
  viewport: Viewport,
  left: number,
  top: number,
  right: number,
  bottom: number,
): boolean {
  const vl = viewport.centerX - viewport.halfWidth;
  const vr = viewport.centerX + viewport.halfWidth;
  const vt = viewport.centerY - viewport.halfHeight;
  const vb = viewport.centerY + viewport.halfHeight;
  return !(right < vl || left > vr || bottom < vt || top > vb);
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  e: Entity,
  toCanvas: (wx: number, wy: number) => [number, number],
): void {
  const { x, y } = e.transform.position;
  const rot = e.transform.rotation;
  const [cx, cy] = toCanvas(x, y);
  const ship = getSpriteState(playerSpaceshipUrl);
  if (isSpriteReady(ship)) {
    if (!spriteDrawPathLogged.has(playerSpaceshipUrl)) {
      console.info(`[sprite] player sprite draw path active: ${playerSpaceshipUrl}`);
      spriteDrawPathLogged.add(playerSpaceshipUrl);
    }
    // Sprite faces up by default; game rotation uses +x heading.
    drawSpriteCenteredCropped(ctx, ship.img, cx, cy, 70, 70, rot + Math.PI / 2, 0.16);
    return;
  }
  if (!spriteFallbackDebugLogged.has(playerSpaceshipUrl)) {
    console.warn(
      `[sprite] player fallback in use: loaded=${String(ship.loaded)} complete=${String(
        ship.img.complete,
      )} width=${String(ship.img.naturalWidth)} failed=${String(ship.failed)} src=${ship.img.currentSrc || ship.img.src}`,
    );
    spriteFallbackDebugLogged.add(playerSpaceshipUrl);
  }
  const r = 18;
  const tipX = cx + Math.cos(rot) * r;
  const tipY = cy + Math.sin(rot) * r;
  const bx = cx - Math.cos(rot) * r * 0.55;
  const by = cy - Math.sin(rot) * r * 0.55;
  const perp = rot + Math.PI / 2;
  const w = r * 0.55;
  const leftX = bx + Math.cos(perp) * w;
  const leftY = by + Math.sin(perp) * w;
  const rightX = bx - Math.cos(perp) * w;
  const rightY = by - Math.sin(perp) * w;
  ctx.fillStyle = "#5ee3ff";
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(leftX, leftY);
  ctx.lineTo(rightX, rightY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawAlienMissile(
  ctx: CanvasRenderingContext2D,
  e: Entity,
  toCanvas: (wx: number, wy: number) => [number, number],
): void {
  const [cx, cy] = toCanvas(e.transform.position.x, e.transform.position.y);
  const missile = getSpriteState(alienMissileUrl);
  if (isSpriteReady(missile)) {
    if (!spriteDrawPathLogged.has(alienMissileUrl)) {
      console.info(`[sprite] alien missile sprite draw path active: ${alienMissileUrl}`);
      spriteDrawPathLogged.add(alienMissileUrl);
    }
    const vx = e.velocity.linear.x;
    const vy = e.velocity.linear.y;
    const rot = Math.atan2(vy, vx) + Math.PI / 2;
    drawSpriteCenteredCropped(ctx, missile.img, cx, cy, 34, 34, rot, 0.24);
    return;
  }
  if (!spriteFallbackDebugLogged.has(alienMissileUrl)) {
    console.warn(
      `[sprite] alienMissile fallback in use: loaded=${String(missile.loaded)} complete=${String(
        missile.img.complete,
      )} width=${String(missile.img.naturalWidth)} failed=${String(missile.failed)} src=${missile.img.currentSrc || missile.img.src}`,
    );
    spriteFallbackDebugLogged.add(alienMissileUrl);
  }
  drawDot(ctx, e.transform.position.x, e.transform.position.y, 5, "#ff9966", toCanvas);
}

function drawSpriteCentered(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  width: number,
  height: number,
  rotation: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.drawImage(img, -width / 2, -height / 2, width, height);
  ctx.restore();
}

function drawSpriteCenteredCropped(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  width: number,
  height: number,
  rotation: number,
  cropFractionPerSide: number,
): void {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (iw <= 0 || ih <= 0) {
    drawSpriteCentered(ctx, img, cx, cy, width, height, rotation);
    return;
  }
  const frac = Math.min(Math.max(cropFractionPerSide, 0), 0.45);
  const sx = iw * frac;
  const sy = ih * frac;
  const sw = iw * (1 - frac * 2);
  const sh = ih * (1 - frac * 2);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.drawImage(img, sx, sy, sw, sh, -width / 2, -height / 2, width, height);
  ctx.restore();
}

function drawTransport(
  ctx: CanvasRenderingContext2D,
  e: Entity,
  viewport: Viewport,
  toCanvas: (wx: number, wy: number) => [number, number],
): void {
  if (!e.collision) return;
  if (e.collision.shape.kind !== "aabb") return;
  const { halfWidth, halfHeight } = e.collision.shape.aabb;
  const { x, y } = e.transform.position;
  const leftW = x - halfWidth;
  const topW = y - halfHeight;
  const rightW = x + halfWidth;
  const bottomW = y + halfHeight;
  if (!worldRectIntersectsViewport(viewport, leftW, topW, rightW, bottomW)) return;
  const [lx, ly] = toCanvas(x - halfWidth, y - halfHeight);
  const [rx, ry] = toCanvas(x + halfWidth, y + halfHeight);
  const left = Math.min(lx, rx);
  const top = Math.min(ly, ry);
  const w = Math.abs(rx - lx);
  const h = Math.abs(ry - ly);
  ctx.fillStyle = "#c4863d";
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.rect(left, top, w, h);
  ctx.fill();
  ctx.stroke();
}

function drawAlienCircle(
  ctx: CanvasRenderingContext2D,
  e: Entity,
  color: string,
  viewport: Viewport,
  toCanvas: (wx: number, wy: number) => [number, number],
): void {
  if (!e.collision) return;
  if (e.collision.shape.kind !== "circle") return;
  const r = e.collision.shape.circle.radius;
  const { x, y } = e.transform.position;
  if (!worldRectIntersectsViewport(viewport, x - r, y - r, x + r, y + r)) return;
  const [cx, cy] = toCanvas(x, y);
  const [px, py] = toCanvas(x + r, y);
  const rad = Math.hypot(px - cx, py - cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(2, rad), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawDot(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  radiusCss: number,
  color: string,
  toCanvas: (wx: number, wy: number) => [number, number],
): void {
  const [cx, cy] = toCanvas(wx, wy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, radiusCss, 0, Math.PI * 2);
  ctx.fill();
}
