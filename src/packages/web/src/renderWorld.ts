import type { GameDefaults } from "@space-fighter/core";
import {
  createViewportCenteredOn,
  earthCenterWorld,
  worldToViewportNormalized,
  type SpaceFighterSnapshot,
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

  const ec = earthCenterWorld(defaults);
  const worldRadiusToCss = (rWorld: number): number => {
    const [ax, ay] = toCanvas(ec.x, ec.y);
    const [bx, by] = toCanvas(ec.x + rWorld, ec.y);
    return Math.hypot(bx - ax, by - ay);
  };

  drawStars(ctx, cssWidth, cssHeight);

  const [ecx, ecy] = toCanvas(ec.x, ec.y);
  const rAtm = worldRadiusToCss(defaults.earth.atmosphereRadius);
  const rSolid = worldRadiusToCss(defaults.earth.earthRadius);

  ctx.globalAlpha = 0.22;
  ctx.fillStyle = "rgba(120, 190, 255, 0.35)";
  ctx.beginPath();
  ctx.arc(ecx, ecy, rAtm, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  const earthGrad = ctx.createRadialGradient(ecx, ecy, rSolid * 0.1, ecx, ecy, rSolid);
  earthGrad.addColorStop(0, "#2a8a72");
  earthGrad.addColorStop(0.6, "#1a5c4a");
  earthGrad.addColorStop(1, "#0d3d32");
  ctx.fillStyle = earthGrad;
  ctx.beginPath();
  ctx.arc(ecx, ecy, rSolid, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(100, 220, 180, 0.5)";
  ctx.lineWidth = 2;
  ctx.stroke();

  const sorted = [...entities].sort((a, b) => a.id - b.id);
  for (const e of sorted) {
    if (!e.role) continue;
    switch (e.role.kind) {
      case "earthStatic":
        break;
      case "player":
        if (!snap.isPlayerDestroyed) {
          drawPlayer(ctx, e, toCanvas);
        }
        break;
      case "transport":
        drawTransport(ctx, e, toCanvas);
        break;
      case "fighter":
        drawAlienCircle(ctx, e, "#e85858", toCanvas);
        break;
      case "bomber":
        drawAlienCircle(ctx, e, "#b848d8", toCanvas);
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

function drawStars(ctx: CanvasRenderingContext2D, cssWidth: number, cssHeight: number): void {
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = "#aaccff";
  const seed = 42;
  for (let i = 0; i < 80; i++) {
    const x = ((Math.sin(seed + i * 17) * 43758.5453) % 1) * cssWidth;
    const y = ((Math.cos(seed + i * 31) * 23421.123) % 1) * cssHeight;
    const s = 1 + (i % 3);
    ctx.fillRect(Math.abs(x), Math.abs(y), s, s);
  }
  ctx.restore();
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
): void {
  if (!e.collision) return;
  if (e.collision.shape.kind !== "aabb") return;
  const { halfWidth, halfHeight } = e.collision.shape.aabb;
  const { x, y } = e.transform.position;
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
): void {
  if (!e.collision) return;
  if (e.collision.shape.kind !== "circle") return;
  const r = e.collision.shape.circle.radius;
  const { x, y } = e.transform.position;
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
