import type { GameDefaults } from "@space-fighter/core";
import {
  createViewportCenteredOn,
  earthLineYWorld,
  worldToViewportNormalized,
  type SpaceFighterSnapshot,
  type Viewport,
} from "@space-fighter/core";
import type { Entity } from "@space-fighter/core";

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
    if (!e.role) continue;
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
        drawTransport(ctx, e, toCanvas, cssWidth, cssHeight);
        break;
      case "fighter":
        drawAlienCircle(ctx, e, "#e85858", toCanvas, cssWidth, cssHeight);
        break;
      case "bomber":
        drawAlienCircle(ctx, e, "#b848d8", toCanvas, cssWidth, cssHeight);
        break;
      case "bullet":
        drawDot(ctx, e.transform.position.x, e.transform.position.y, 4, "#ffffff", toCanvas);
        break;
      case "alienMissile":
        drawDot(ctx, e.transform.position.x, e.transform.position.y, 5, "#ff9966", toCanvas);
        break;
      case "bomb":
        drawDot(ctx, e.transform.position.x, e.transform.position.y, 7, "#ff3333", toCanvas);
        break;
    }
  }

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

/** When an alien maps off-screen (common while camera stays on player), pin a marker to the nearest edge. */
function clampToScreenEdge(
  cx: number,
  cy: number,
  cssWidth: number,
  cssHeight: number,
  inset: number,
): { x: number; y: number; edge: boolean } {
  const loX = inset;
  const hiX = cssWidth - inset;
  const loY = inset;
  const hiY = cssHeight - inset;
  const inside = cx >= loX && cx <= hiX && cy >= loY && cy <= hiY;
  if (inside) return { x: cx, y: cy, edge: false };
  return {
    x: Math.min(Math.max(cx, loX), hiX),
    y: Math.min(Math.max(cy, loY), hiY),
    edge: true,
  };
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  e: Entity,
  toCanvas: (wx: number, wy: number) => [number, number],
): void {
  const { x, y } = e.transform.position;
  const rot = e.transform.rotation;
  const [cx, cy] = toCanvas(x, y);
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

function drawTransport(
  ctx: CanvasRenderingContext2D,
  e: Entity,
  toCanvas: (wx: number, wy: number) => [number, number],
  cssWidth: number,
  cssHeight: number,
): void {
  if (!e.collision) return;
  if (e.collision.shape.kind !== "aabb") return;
  const { halfWidth, halfHeight } = e.collision.shape.aabb;
  const { x, y } = e.transform.position;
  const [cx, cy] = toCanvas(x, y);
  const inset = 10;
  const proj = clampToScreenEdge(cx, cy, cssWidth, cssHeight, inset);
  if (proj.edge) {
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = "#c4863d";
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 2;
    const s = 12;
    ctx.beginPath();
    ctx.rect(proj.x - s / 2, proj.y - s / 2, s, s);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;
    return;
  }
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
  toCanvas: (wx: number, wy: number) => [number, number],
  cssWidth: number,
  cssHeight: number,
): void {
  if (!e.collision) return;
  if (e.collision.shape.kind !== "circle") return;
  const r = e.collision.shape.circle.radius;
  const { x, y } = e.transform.position;
  const [cx, cy] = toCanvas(x, y);
  const inset = 10;
  const proj = clampToScreenEdge(cx, cy, cssWidth, cssHeight, inset);
  if (proj.edge) {
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = color;
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;
    return;
  }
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
