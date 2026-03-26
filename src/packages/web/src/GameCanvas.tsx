import type {
  Entity,
  GameDefaults,
  InputIntent,
  SessionPhase,
  SpaceFighterSession,
} from "@space-fighter/core";
import { useEffect, useRef, type MutableRefObject, type ReactElement } from "react";
import { drawRadar } from "./drawRadar.js";
import { renderWorld } from "./renderWorld.js";

function countEarthBuildings(entities: Iterable<Entity>): number {
  let n = 0;
  for (const e of entities) {
    if (e.role?.kind === "earthBuilding") n += 1;
  }
  return n;
}

function nearestFuelStationDistance(entities: Iterable<Entity>, px: number, py: number): number {
  let best = Infinity;
  for (const e of entities) {
    if (e.role?.kind !== "fuelStation") continue;
    const dx = e.transform.position.x - px;
    const dy = e.transform.position.y - py;
    const d = Math.hypot(dx, dy);
    if (d < best) best = d;
  }
  return best;
}

export interface GameCanvasProps {
  readonly defaults: GameDefaults;
  readonly session: SpaceFighterSession;
  readonly inputRef: MutableRefObject<InputIntent>;
  readonly playing: boolean;
  readonly onPhaseChange: (phase: SessionPhase) => void;
}

export function GameCanvas({
  defaults,
  session,
  inputRef,
  playing,
  onPhaseChange,
}: GameCanvasProps): ReactElement {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const radarRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const scoreRef = useRef<HTMLSpanElement>(null);
  const livesRef = useRef<HTMLSpanElement>(null);
  const waveRef = useRef<HTMLSpanElement>(null);
  const earthRef = useRef<HTMLSpanElement>(null);
  const buildingsRef = useRef<HTMLSpanElement>(null);
  const fuelRef = useRef<HTMLSpanElement>(null);
  const fuelBarFillRef = useRef<HTMLDivElement>(null);
  const fuelHintRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (!playing) return;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let raf = 0;
    let last = performance.now();
    let prevFuel = -1;
    let refuelFlashUntil = 0;

    const resize = (): void => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${String(w)}px`;
      canvas.style.height = `${String(h)}px`;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      const radarCanvas = radarRef.current;
      if (radarCanvas) {
        const rw = 152;
        const rh = 108;
        const rdpr = Math.min(window.devicePixelRatio || 1, 2);
        radarCanvas.width = Math.floor(rw * rdpr);
        radarCanvas.height = Math.floor(rh * rdpr);
        radarCanvas.style.width = `${String(rw)}px`;
        radarCanvas.style.height = `${String(rh)}px`;
        const rctx = radarCanvas.getContext("2d");
        if (rctx) {
          rctx.setTransform(rdpr, 0, 0, rdpr, 0, 0);
        }
      }
    };

    const ro = new ResizeObserver(() => {
      resize();
    });
    ro.observe(container);
    resize();

    container.focus({ preventScroll: true });

    const loop = (now: number): void => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;

      session.step(dt, inputRef.current);
      const snap = session.getSnapshot();
      const game = snap.game;
      const ctx = canvas.getContext("2d");
      const entityList = [...session.game.world.readonlySnapshot().values()];
      if (ctx) {
        renderWorld(ctx, container.clientWidth, container.clientHeight, defaults, game, entityList);
      }

      const radarCanvas = radarRef.current;
      const rctx = radarCanvas?.getContext("2d");
      if (rctx) {
        drawRadar(rctx, 152, 108, defaults, game, entityList);
      }

      if (scoreRef.current) scoreRef.current.textContent = String(game.score);
      if (livesRef.current) livesRef.current.textContent = String(Math.max(0, game.playerHp));
      if (waveRef.current) waveRef.current.textContent = String(game.waveIndex);
      if (earthRef.current) earthRef.current.textContent = String(Math.max(0, game.earthHp));

      const maxB = defaults.earth.buildings.count;
      const bCount = countEarthBuildings(entityList);
      if (buildingsRef.current) {
        buildingsRef.current.textContent = `${String(bCount)}/${String(maxB)}`;
      }

      const maxFuel = game.playerMaxFuel;
      const fuel = game.playerFuel;
      const fuelFrac = maxFuel > 0 ? Math.min(1, Math.max(0, fuel / maxFuel)) : 0;
      if (fuelBarFillRef.current) {
        fuelBarFillRef.current.style.width = `${String(fuelFrac * 100)}%`;
        fuelBarFillRef.current.classList.toggle(
          "fuel-bar-fill--low",
          fuelFrac <= 0.2 && fuelFrac > 0,
        );
        fuelBarFillRef.current.classList.toggle("fuel-bar-fill--empty", fuel <= 0);
      }
      if (fuelRef.current) {
        fuelRef.current.textContent = `${String(fuel)}/${String(maxFuel)}`;
      }

      if (prevFuel >= 0 && fuel >= maxFuel * 0.99 && prevFuel < maxFuel * 0.85) {
        refuelFlashUntil = now + 900;
      }
      prevFuel = fuel;
      if (fuelBarFillRef.current) {
        fuelBarFillRef.current.classList.toggle("fuel-bar-fill--refueled", now < refuelFlashUntil);
      }

      const px = game.playerPosition.x;
      const py = game.playerPosition.y;
      const dStation = nearestFuelStationDistance(entityList, px, py);
      const nearStation = dStation < 420 && fuel < maxFuel;
      if (fuelHintRef.current) {
        if (nearStation) {
          fuelHintRef.current.textContent = "Fuel station nearby — fly over to refuel";
          fuelHintRef.current.hidden = false;
        } else if (fuelFrac <= 0.2 && fuel > 0) {
          fuelHintRef.current.textContent = "Low fuel — find a yellow station near Earth";
          fuelHintRef.current.hidden = false;
        } else {
          fuelHintRef.current.textContent = "";
          fuelHintRef.current.hidden = true;
        }
      }

      if (hudRef.current) {
        hudRef.current.classList.toggle("hud--low-fuel", fuelFrac <= 0.2 && fuel > 0);
        hudRef.current.classList.toggle("hud--empty-fuel", fuel <= 0);
      }

      if (snap.phase !== "playing") {
        onPhaseChange(snap.phase);
        return;
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [playing, session, inputRef, defaults, onPhaseChange]);

  return (
    <div
      className="game-canvas-wrap"
      ref={containerRef}
      tabIndex={-1}
      role="application"
      aria-label="Game controls: Left and Right to rotate, Up to thrust, Space to fire, Esc to pause"
    >
      <canvas ref={canvasRef} className="game-canvas" aria-label="Game view" />
      <canvas ref={radarRef} className="game-radar" width={152} height={108} aria-hidden="true" />
      <div className="hud" ref={hudRef} aria-hidden="true">
        <div className="hud-row hud-row--main">
          <span>
            Score: <strong ref={scoreRef}>0</strong>
          </span>
          <span>
            Lives: <strong ref={livesRef}>0</strong>
          </span>
          <span>
            Wave: <strong ref={waveRef}>0</strong>
          </span>
        </div>
        <div className="hud-row hud-row--status">
          <span className="hud-earth">
            Earth HP: <strong ref={earthRef}>0</strong>
          </span>
          <span className="hud-buildings" title="Buildings remaining / total">
            Buildings: <strong ref={buildingsRef}>—</strong>
          </span>
          <div className="hud-fuel-block">
            <span className="hud-fuel-label">Fuel</span>
            <div
              className="fuel-bar"
              role="meter"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Fuel level"
            >
              <div className="fuel-bar-fill" ref={fuelBarFillRef} />
            </div>
            <strong ref={fuelRef} className="hud-fuel-numbers">
              0/0
            </strong>
          </div>
        </div>
        <p className="hud-fuel-hint" ref={fuelHintRef} hidden />
      </div>
    </div>
  );
}
