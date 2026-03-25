import type {
  GameDefaults,
  InputIntent,
  SessionPhase,
  SpaceFighterSession,
} from "@space-fighter/core";
import { useEffect, useRef, type MutableRefObject, type ReactElement } from "react";
import { renderWorld } from "./renderWorld.js";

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
  const containerRef = useRef<HTMLDivElement>(null);
  const scoreRef = useRef<HTMLSpanElement>(null);
  const livesRef = useRef<HTMLSpanElement>(null);
  const waveRef = useRef<HTMLSpanElement>(null);
  const earthRef = useRef<HTMLSpanElement>(null);
  const fuelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!playing) return;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let raf = 0;
    let last = performance.now();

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
      if (ctx) {
        renderWorld(ctx, container.clientWidth, container.clientHeight, defaults, game, [
          ...session.game.world.readonlySnapshot().values(),
        ]);
      }

      if (scoreRef.current) scoreRef.current.textContent = String(game.score);
      if (livesRef.current) livesRef.current.textContent = String(Math.max(0, game.playerHp));
      if (waveRef.current) waveRef.current.textContent = String(game.waveIndex);
      if (earthRef.current) earthRef.current.textContent = String(Math.max(0, game.earthHp));
      if (fuelRef.current)
        fuelRef.current.textContent = `${String(game.playerFuel)}/${String(game.playerMaxFuel)}`;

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
      aria-label="Game controls: arrow keys, Space, Z"
    >
      <canvas ref={canvasRef} className="game-canvas" aria-label="Game view" />
      <div className="hud" aria-hidden="true">
        <div className="hud-row">
          <span>
            Score: <strong ref={scoreRef}>0</strong>
          </span>
          <span>
            Lives: <strong ref={livesRef}>0</strong>
          </span>
          <span>
            Wave: <strong ref={waveRef}>0</strong>
          </span>
          <span>
            Earth: <strong ref={earthRef}>0</strong>
          </span>
          <span>
            Fuel: <strong ref={fuelRef}>0</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
