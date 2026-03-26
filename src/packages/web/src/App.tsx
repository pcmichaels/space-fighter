import {
  createWebLocalStorageScorePersistence,
  gameDefaults,
  type DifficultyPresetId,
  type GameOverOutcome,
  type SessionPhase,
  SpaceFighterSession,
} from "@space-fighter/core";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { GameCanvas } from "./GameCanvas.js";
import { useKeyboardInput } from "./useKeyboardInput.js";

function outcomeLabel(outcome: GameOverOutcome | undefined): string {
  const o = outcome ?? "playerDestroyed";
  if (o === "victory") return "Victory";
  if (o === "earthDestroyed") return "Earth destroyed";
  if (o === "outOfFuel") return "Out of fuel";
  if (o === "playerHitByMissile") return "Ship destroyed by missile";
  return "Game over";
}

export function App(): ReactElement {
  const persistence = useMemo(
    () => createWebLocalStorageScorePersistence(gameDefaults.persistence.highScoreStorageKey),
    [],
  );
  const [session] = useState(() => new SpaceFighterSession(gameDefaults, persistence));
  const [difficulty, setDifficulty] = useState<DifficultyPresetId>(
    () => gameDefaults.difficulty.defaultPreset,
  );
  const [phase, setPhase] = useState<SessionPhase>(() => session.getSnapshot().phase);
  const inputRef = useKeyboardInput();

  const shellRef = useRef<HTMLDivElement>(null);
  const onPhaseChange = useCallback((p: SessionPhase) => {
    setPhase(p);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.code !== "Escape") return;
      e.preventDefault();
      const snap = session.getSnapshot();
      if (snap.phase === "playing") {
        session.pause();
        setPhase(session.getSnapshot().phase);
      } else if (snap.phase === "paused") {
        session.resume();
        setPhase(session.getSnapshot().phase);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [session]);

  const startGame = (): void => {
    session.startGame({ difficulty });
    setPhase(session.getSnapshot().phase);
  };

  const restart = (): void => {
    session.restart();
    setPhase(session.getSnapshot().phase);
  };

  const returnToMenu = (): void => {
    session.returnToMenu();
    setPhase(session.getSnapshot().phase);
  };

  const toggleFullscreen = async (): Promise<void> => {
    const el = shellRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  };

  const snap = session.getSnapshot();
  const highScore = snap.highScore;
  const playing = phase === "playing";

  return (
    <div className="app-shell" ref={shellRef}>
      <header className="app-header">
        <h1 className="title">Space Fighter</h1>
        <div className="header-actions">
          <button type="button" className="btn ghost" onClick={() => void toggleFullscreen()}>
            Fullscreen
          </button>
        </div>
      </header>

      <main className="app-main">
        <div className="game-frame">
          <GameCanvas
            defaults={gameDefaults}
            session={session}
            inputRef={inputRef}
            playing={playing}
            onPhaseChange={onPhaseChange}
          />

          {phase === "menu" && (
            <div className="overlay menu-overlay" role="dialog" aria-label="Main menu">
              <p className="menu-high">Best score: {highScore}</p>
              <p className="menu-help">← → rotate · ↑ thrust · Space fire · Esc pause</p>
              <label className="menu-difficulty">
                Difficulty{" "}
                <select
                  value={difficulty}
                  onChange={(e) => {
                    setDifficulty(e.target.value as DifficultyPresetId);
                  }}
                >
                  <option value="easy">Easy</option>
                  <option value="normal">Normal</option>
                  <option value="hard">Hard</option>
                </select>
              </label>
              <button type="button" className="btn primary" onClick={startGame}>
                Start
              </button>
            </div>
          )}

          {phase === "paused" && (
            <div className="overlay pause-overlay" role="dialog" aria-label="Paused">
              <h2>Paused</h2>
              <p className="menu-help">Press Esc to resume</p>
              <button
                type="button"
                className="btn primary"
                onClick={() => {
                  session.resume();
                  setPhase(session.getSnapshot().phase);
                }}
              >
                Resume
              </button>
            </div>
          )}

          {phase === "gameOver" && (
            <div className="overlay gameover-overlay" role="dialog" aria-label="Game over">
              <h2>{outcomeLabel(snap.outcome)}</h2>
              <p className="menu-high">Score: {snap.game.score}</p>
              <p className="menu-high">Best: {highScore}</p>
              <div className="overlay-actions">
                <button type="button" className="btn primary" onClick={restart}>
                  Play again
                </button>
                <button type="button" className="btn ghost" onClick={returnToMenu}>
                  Menu
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
