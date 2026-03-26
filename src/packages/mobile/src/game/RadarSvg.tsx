import type { GameDefaults } from "@space-fighter/core";
import {
  earthLineYWorld,
  type Entity,
  type SpaceFighterSnapshot,
} from "@space-fighter/core";
import type { ReactElement } from "react";
import Svg, { Circle, G, Line, Rect, Text } from "react-native-svg";

export interface RadarSvgProps {
  readonly width: number;
  readonly height: number;
  readonly defaults: GameDefaults;
  readonly snap: SpaceFighterSnapshot;
  readonly entities: readonly Entity[];
}

export function RadarSvg({ width, height, defaults, snap, entities }: RadarSvgProps): ReactElement {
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

  const lineY = earthLineYWorld(defaults);
  const [lx0, ly] = toRadar(0, lineY);
  const [lx1] = toRadar(w, lineY);

  const dots: ReactElement[] = [];
  for (const e of entities) {
    const k = e.role?.kind;
    if (k === "transport") {
      const [x, y] = toRadar(e.transform.position.x, e.transform.position.y);
      dots.push(<Circle key={`rt-${String(e.id)}`} cx={x} cy={y} r={3} fill="#f59e0b" />);
    } else if (k === "fighter") {
      const [x, y] = toRadar(e.transform.position.x, e.transform.position.y);
      dots.push(<Circle key={`rf-${String(e.id)}`} cx={x} cy={y} r={2.5} fill="#f87171" />);
    } else if (k === "bomber") {
      const [x, y] = toRadar(e.transform.position.x, e.transform.position.y);
      dots.push(<Circle key={`rb-${String(e.id)}`} cx={x} cy={y} r={2.5} fill="#c084fc" />);
    }
  }

  let playerDot: ReactElement | null = null;
  if (!snap.isPlayerDestroyed) {
    const [px, py] = toRadar(snap.playerPosition.x, snap.playerPosition.y);
    playerDot = (
      <G>
        <Circle cx={px} cy={py} r={3.5} fill="#38bdf8" />
        <Circle cx={px} cy={py} r={5} fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth={1} />
      </G>
    );
  }

  return (
    <Svg width={width} height={height}>
      <Rect x={0} y={0} width={width} height={height} fill="rgba(4, 12, 28, 0.88)" stroke="rgba(56, 189, 248, 0.45)" strokeWidth={1.5} />
      <Line x1={lx0} y1={ly} x2={lx1} y2={ly} stroke="rgba(52, 211, 153, 0.75)" strokeWidth={2} />
      {dots}
      {playerDot}
      <Text x={pad} y={pad + 10} fill="rgba(186, 230, 253, 0.85)" fontSize={10} fontWeight="600">
        RADAR
      </Text>
    </Svg>
  );
}
