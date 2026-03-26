import {
  earthLineYWorld,
  type Entity,
  type GameDefaults,
  type SpaceFighterSnapshot,
} from "@space-fighter/core";

/**
 * Corner minimap: world positions mapped into a small rectangle (radar-style).
 */
export function drawRadar(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  defaults: GameDefaults,
  snap: SpaceFighterSnapshot,
  entities: Iterable<Entity>,
): void {
  const w = defaults.world.width;
  const h = defaults.world.height;
  const pad = 6;
  const innerW = width - pad * 2;
  const innerH = height - pad * 2;

  const toRadar = (wx: number, wy: number): [number, number] => {
    const rx = pad + (wx / w) * innerW;
    const ry = pad + (wy / h) * innerH;
    return [rx, ry];
  };

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  ctx.fillStyle = "rgba(4, 12, 28, 0.88)";
  ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeRect(0.5, 0.5, width - 1, height - 1);

  const lineY = earthLineYWorld(defaults);
  const [lx0, ly] = toRadar(0, lineY);
  const [lx1] = toRadar(w, lineY);
  ctx.strokeStyle = "rgba(52, 211, 153, 0.75)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lx0, ly);
  ctx.lineTo(lx1, ly);
  ctx.stroke();

  const dot = (wx: number, wy: number, r: number, color: string): void => {
    const [x, y] = toRadar(wx, wy);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  const list = [...entities];
  for (const e of list) {
    const k = e.role?.kind;
    if (k === "transport") {
      dot(e.transform.position.x, e.transform.position.y, 3, "#f59e0b");
    } else if (k === "fighter") {
      dot(e.transform.position.x, e.transform.position.y, 2.5, "#f87171");
    } else if (k === "bomber") {
      dot(e.transform.position.x, e.transform.position.y, 2.5, "#c084fc");
    }
  }

  if (!snap.isPlayerDestroyed) {
    dot(snap.playerPosition.x, snap.playerPosition.y, 3.5, "#38bdf8");
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 1;
    const [px, py] = toRadar(snap.playerPosition.x, snap.playerPosition.y);
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(186, 230, 253, 0.85)";
  ctx.font = "10px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("RADAR", pad, pad + 10);

  ctx.restore();
}
