import type { GameDefaults } from "@space-fighter/core";
import {
  createViewportCenteredOn,
  earthLineYWorld,
  worldToViewportNormalized,
  type Entity,
  type SpaceFighterSnapshot,
  type Viewport,
} from "@space-fighter/core";
import { Fragment, type ReactElement } from "react";
import Svg, { Circle, Defs, G, Line, LinearGradient, Polygon, Rect, Stop } from "react-native-svg";

export interface GameWorldSvgProps {
  readonly width: number;
  readonly height: number;
  readonly defaults: GameDefaults;
  readonly snap: SpaceFighterSnapshot;
  readonly entities: readonly Entity[];
}

function fract01(v: number): number {
  return v - Math.floor(v);
}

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

/**
 * Canvas-equivalent world view (react-native-svg). Matches web `renderWorld` behavior.
 */
export function GameWorldSvg({ width, height, defaults, snap, entities }: GameWorldSvgProps): ReactElement {
  const viewport = createViewportCenteredOn(
    snap.camera.centerX,
    snap.camera.centerY,
    defaults.viewport.widthWorldUnits,
    defaults.viewport.heightWorldUnits,
  );

  const toCanvas = (wx: number, wy: number): [number, number] => {
    const n = worldToViewportNormalized({ x: wx, y: wy }, viewport);
    return [n.x * width, n.y * height];
  };

  const lineY = earthLineYWorld(defaults);
  const topAtmY = lineY - defaults.earth.atmosphereHeight;
  const [, lineCy] = toCanvas(0, lineY);
  const [, atmCy] = toCanvas(0, topAtmY);

  const cell = 88;
  const margin = cell * 2;
  const minGX = Math.floor((viewport.centerX - viewport.halfWidth - margin) / cell);
  const maxGX = Math.ceil((viewport.centerX + viewport.halfWidth + margin) / cell);
  const minGY = Math.floor((viewport.centerY - viewport.halfHeight - margin) / cell);
  const maxGY = Math.ceil((viewport.centerY + viewport.halfHeight + margin) / cell);

  const stars: ReactElement[] = [];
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
        if (cx < -4 || cx > width + 4 || cy < -4 || cy > height + 4) continue;
        const s = 1 + (k % 3);
        const opacity = 0.22 + (k % 4) * 0.07;
        stars.push(
          <Rect
            key={`st-${String(gx)}-${String(gy)}-${String(k)}`}
            x={cx}
            y={cy}
            width={s}
            height={s}
            fill={k % 5 === 0 ? "#ddeeff" : "#aaccff"}
            opacity={opacity}
          />,
        );
      }
    }
  }

  const sorted = [...entities].sort((a, b) => a.id - b.id);

  const buildingNodes: ReactElement[] = [];
  const bcfg = defaults.earth.buildings;
  for (const e of sorted) {
    if (e.role?.kind !== "earthBuilding") continue;
    const sh = e.collision?.shape;
    const hw = sh?.kind === "aabb" ? sh.aabb.halfWidth : bcfg.halfWidth;
    const hh = sh?.kind === "aabb" ? sh.aabb.halfHeight : bcfg.halfHeight;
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
    if (x > width + 80 || x + w < -80 || y > height + 120 || y + h < -120) continue;
    buildingNodes.push(
      <Fragment key={`bld-${String(e.id)}`}>
        <Rect
          x={x}
          y={y}
          width={w}
          height={h}
          fill="rgba(118, 142, 168, 0.92)"
          stroke="rgba(20, 28, 40, 0.55)"
          strokeWidth={2}
        />
        <Rect x={x + w * 0.15} y={y + h * 0.12} width={w * 0.22} height={h * 0.2} fill="rgba(255, 255, 255, 0.12)" />
      </Fragment>,
    );
  }

  const rest: ReactElement[] = [];
  for (const e of sorted) {
    if (!e.role || e.role.kind === "earthBuilding") continue;
    switch (e.role.kind) {
      case "player": {
        if (!snap.isPlayerDestroyed) {
          const { x, y } = e.transform.position;
          const rot = e.transform.rotation;
          const [cx, cy] = toCanvas(x, y);
          const r = 18;
          const tipX = cx + Math.cos(rot) * r;
          const tipY = cy + Math.sin(rot) * r;
          const bx = cx - Math.cos(rot) * r * 0.55;
          const by = cy - Math.sin(rot) * r * 0.55;
          const perp = rot + Math.PI / 2;
          const wr = r * 0.55;
          const leftX = bx + Math.cos(perp) * wr;
          const leftY = by + Math.sin(perp) * wr;
          const rightX = bx - Math.cos(perp) * wr;
          const rightY = by - Math.sin(perp) * wr;
          rest.push(
            <Polygon
              key={`pl-${String(e.id)}`}
              points={`${String(tipX)},${String(tipY)} ${String(leftX)},${String(leftY)} ${String(rightX)},${String(rightY)}`}
              fill="#5ee3ff"
              stroke="rgba(255,255,255,0.4)"
              strokeWidth={1.5}
            />,
          );
        }
        break;
      }
      case "fuelStation": {
        const sh = e.collision?.shape;
        const rWorld = sh?.kind === "circle" ? sh.circle.radius : defaults.fuelStations.radius;
        const [cx, cy] = toCanvas(e.transform.position.x, e.transform.position.y);
        if (cx < -50 || cx > width + 50 || cy < -50 || cy > height + 50) break;
        const [px, py] = toCanvas(e.transform.position.x + rWorld, e.transform.position.y);
        const rad = Math.max(3, Math.hypot(px - cx, py - cy));
        rest.push(
          <Circle
            key={`fs-${String(e.id)}`}
            cx={cx}
            cy={cy}
            r={rad}
            fill="rgba(250, 204, 21, 0.85)"
            stroke="rgba(0, 0, 0, 0.45)"
            strokeWidth={2}
          />,
        );
        break;
      }
      case "transport": {
        if (e.collision?.shape.kind !== "aabb") break;
        const { halfWidth, halfHeight } = e.collision.shape.aabb;
        const { x, y } = e.transform.position;
        const leftW = x - halfWidth;
        const topW = y - halfHeight;
        const rightW = x + halfWidth;
        const bottomW = y + halfHeight;
        if (!worldRectIntersectsViewport(viewport, leftW, topW, rightW, bottomW)) break;
        const [lx, ly] = toCanvas(x - halfWidth, y - halfHeight);
        const [rx, ry] = toCanvas(x + halfWidth, y + halfHeight);
        const left = Math.min(lx, rx);
        const top = Math.min(ly, ry);
        const rw = Math.abs(rx - lx);
        const rh = Math.abs(ry - ly);
        rest.push(
          <Rect
            key={`tr-${String(e.id)}`}
            x={left}
            y={top}
            width={rw}
            height={rh}
            fill="#c4863d"
            stroke="rgba(0,0,0,0.35)"
            strokeWidth={2}
          />,
        );
        break;
      }
      case "fighter": {
        if (e.collision?.shape.kind !== "circle") break;
        const rad = e.collision.shape.circle.radius;
        const { x, y } = e.transform.position;
        if (!worldRectIntersectsViewport(viewport, x - rad, y - rad, x + rad, y + rad)) break;
        const [cx, cy] = toCanvas(x, y);
        const [px, py] = toCanvas(x + rad, y);
        const rpix = Math.max(2, Math.hypot(px - cx, py - cy));
        rest.push(
          <Circle
            key={`fg-${String(e.id)}`}
            cx={cx}
            cy={cy}
            r={rpix}
            fill="#e85858"
            stroke="rgba(0,0,0,0.35)"
            strokeWidth={2}
          />,
        );
        break;
      }
      case "bomber": {
        if (e.collision?.shape.kind !== "circle") break;
        const rad = e.collision.shape.circle.radius;
        const { x, y } = e.transform.position;
        if (!worldRectIntersectsViewport(viewport, x - rad, y - rad, x + rad, y + rad)) break;
        const [cx, cy] = toCanvas(x, y);
        const [px, py] = toCanvas(x + rad, y);
        const rpix = Math.max(2, Math.hypot(px - cx, py - cy));
        rest.push(
          <Circle
            key={`bm-${String(e.id)}`}
            cx={cx}
            cy={cy}
            r={rpix}
            fill="#b848d8"
            stroke="rgba(0,0,0,0.35)"
            strokeWidth={2}
          />,
        );
        break;
      }
      case "bullet": {
        const [cx, cy] = toCanvas(e.transform.position.x, e.transform.position.y);
        rest.push(<Circle key={`bu-${String(e.id)}`} cx={cx} cy={cy} r={4} fill="#ffffff" />);
        break;
      }
      case "alienMissile": {
        const [cx, cy] = toCanvas(e.transform.position.x, e.transform.position.y);
        rest.push(<Circle key={`am-${String(e.id)}`} cx={cx} cy={cy} r={5} fill="#ff9966" />);
        break;
      }
      case "bomb": {
        const [cx, cy] = toCanvas(e.transform.position.x, e.transform.position.y);
        rest.push(<Circle key={`bb-${String(e.id)}`} cx={cx} cy={cy} r={7} fill="#ff3333" />);
        break;
      }
      default:
        break;
    }
  }

  const atmTop = Math.min(atmCy, lineCy);
  const atmH = Math.abs(lineCy - atmCy);

  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient
          id="sfEarthFill"
          x1="0"
          y1={lineCy - 6}
          x2="0"
          y2={lineCy + 28}
          gradientUnits="userSpaceOnUse"
        >
          <Stop offset="0" stopColor="#2a8a72" />
          <Stop offset="0.5" stopColor="#1a5c4a" />
          <Stop offset="1" stopColor="#0d3d32" />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={width} height={height} fill="#050810" />
      {stars}
      <G opacity={0.16}>
        <Rect x={0} y={atmTop} width={width} height={atmH} fill="rgb(120, 190, 255)" />
      </G>
      <Rect
        x={0}
        y={lineCy}
        width={width}
        height={Math.max(0, height - lineCy)}
        fill="url(#sfEarthFill)"
      />
      <Line
        x1={0}
        y1={lineCy}
        x2={width}
        y2={lineCy}
        stroke="rgba(120, 255, 210, 0.6)"
        strokeWidth={2}
      />
      {buildingNodes}
      {rest}
    </Svg>
  );
}
