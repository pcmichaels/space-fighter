import {
  emptyInputIntent,
  gameDefaults,
  type DifficultyPresetId,
  type SessionPhase,
  SpaceFighterSession,
} from "@space-fighter/core";
import { useCallback, useEffect, useRef, useState, type ReactElement } from "react";
import type { DimensionValue } from "react-native";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { ControlPanel } from "./src/components/ControlPanel";
import { createAsyncStorageScorePersistence } from "./src/persistence/asyncBestScore";
import { GameWorldSvg } from "./src/game/GameWorldSvg";
import { RadarSvg } from "./src/game/RadarSvg";

function outcomeLabel(outcome: string | undefined): string {
  const o = outcome ?? "playerDestroyed";
  if (o === "victory") return "Victory";
  if (o === "earthDestroyed") return "Earth destroyed";
  if (o === "outOfFuel") return "Out of fuel";
  if (o === "playerHitByMissile") return "Ship destroyed by missile";
  return "Game over";
}

export default function App(): ReactElement {
  const { width: windowWidth } = useWindowDimensions();
  const compactControls = windowWidth < 420;

  const [session, setSession] = useState<SpaceFighterSession | null>(null);
  const [phase, setPhase] = useState<SessionPhase>("menu");
  const [, setTick] = useState(0);
  const [gameLayout, setGameLayout] = useState({ width: 0, height: 0 });
  const [difficulty, setDifficulty] = useState(gameDefaults.difficulty.defaultPreset);

  const inputRef = useRef({ ...emptyInputIntent });

  const persistenceMounted = useRef(true);
  useEffect(() => {
    persistenceMounted.current = true;
    void (async () => {
      const persistence = await createAsyncStorageScorePersistence(
        `${gameDefaults.persistence.highScoreStorageKey}-rn`,
      );
      if (!persistenceMounted.current) {
        return;
      }
      setSession(new SpaceFighterSession(gameDefaults, persistence));
    })();
    return () => {
      persistenceMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!session || phase !== "playing") return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number): void => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      session.step(dt, inputRef.current);
      setTick((t) => t + 1);
      const snap = session.getSnapshot();
      if (snap.phase !== "playing") {
        setPhase(snap.phase);
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [session, phase]);

  const snap = session?.getSnapshot();
  const game = snap?.game;
  const entities =
    game && session ? [...session.game.world.readonlySnapshot().values()] : [];

  const startGame = useCallback(() => {
    if (!session) return;
    session.startGame({ difficulty });
    setPhase("playing");
    setTick((t) => t + 1);
  }, [session, difficulty]);

  const returnToMenu = useCallback(() => {
    if (!session) return;
    session.returnToMenu();
    setPhase("menu");
  }, [session]);

  const restart = useCallback(() => {
    if (!session) return;
    session.restart();
    setPhase("playing");
    setTick((t) => t + 1);
  }, [session]);

  const pause = useCallback(() => {
    if (!session) return;
    session.pause();
    setPhase(session.getSnapshot().phase);
  }, [session]);

  const resume = useCallback(() => {
    if (!session) return;
    session.resume();
    setPhase(session.getSnapshot().phase);
  }, [session]);

  const maxBuildings = gameDefaults.earth.buildings.count;
  const buildingsLeft = entities.filter((e) => e.role?.kind === "earthBuilding").length;

  const fuelFrac =
    game && game.playerMaxFuel > 0 ? Math.min(1, Math.max(0, game.playerFuel / game.playerMaxFuel)) : 0;
  let fuelHint = "";
  if (game && session) {
    const px = game.playerPosition.x;
    const py = game.playerPosition.y;
    let nearest = Infinity;
    for (const e of entities) {
      if (e.role?.kind !== "fuelStation") continue;
      const dx = e.transform.position.x - px;
      const dy = e.transform.position.y - py;
      nearest = Math.min(nearest, Math.hypot(dx, dy));
    }
    if (nearest < 420 && game.playerFuel < game.playerMaxFuel) {
      fuelHint = "Fuel station nearby — fly over to refuel";
    } else if (fuelFrac <= 0.2 && game.playerFuel > 0) {
      fuelHint = "Low fuel — find a yellow station near Earth";
    }
  }

  if (!session) {
    return (
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaProvider>
          <SafeAreaView style={styles.centered}>
            <Text style={styles.loading}>Loading…</Text>
            <StatusBar style="light" />
          </SafeAreaView>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    );
  }

  const radarW = Math.min(168, Math.round(windowWidth * 0.38));
  const radarH = Math.round(radarW * (108 / 152));

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.shell} edges={["top", "left", "right"]}>
          <StatusBar style="light" />
          <Text style={styles.title}>Space Fighter</Text>

          {phase === "menu" && (
            <View style={styles.overlay}>
              <Text style={styles.best}>Best score: {String(session.getSnapshot().highScore)}</Text>
              <Text style={styles.help}>Touch controls below in-game · Pause = II</Text>
              <Text style={styles.label}>Difficulty</Text>
              <View style={styles.diffRow}>
                {(["easy", "normal", "hard"] as const satisfies readonly DifficultyPresetId[]).map((d) => (
                  <Pressable
                    key={d}
                    style={[styles.diffBtn, difficulty === d && styles.diffBtnOn]}
                    onPress={() => {
                      setDifficulty(d);
                    }}
                  >
                    <Text style={[styles.diffTxt, difficulty === d && styles.diffTxtOn]}>
                      {d === "easy" ? "Easy" : d === "normal" ? "Normal" : "Hard"}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Pressable style={styles.primaryBtn} onPress={startGame}>
                <Text style={styles.primaryTxt}>Start</Text>
              </Pressable>
            </View>
          )}

          {(phase === "playing" || phase === "paused") &&
            game &&
            gameLayout.width > 0 &&
            gameLayout.height > 0 && (
            <View style={styles.gameRow}>
              <View
                style={styles.gameClip}
                onLayout={(e) => {
                  const { width, height } = e.nativeEvent.layout;
                  setGameLayout({ width, height });
                }}
              >
                <GameWorldSvg
                  width={gameLayout.width}
                  height={gameLayout.height}
                  defaults={gameDefaults}
                  snap={game}
                  entities={entities}
                />
                <View style={[styles.radarBox, { width: radarW, height: radarH }]} pointerEvents="none">
                  <RadarSvg
                    width={radarW}
                    height={radarH}
                    defaults={gameDefaults}
                    snap={game}
                    entities={entities}
                  />
                </View>
                <View style={styles.hud} pointerEvents="none">
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hudScroll}>
                    <Text style={styles.hudLine}>
                      Score <Text style={styles.hudStrong}>{String(game.score)}</Text>
                    </Text>
                    <Text style={styles.hudLine}>
                      Lives <Text style={styles.hudStrong}>{String(Math.max(0, game.playerHp))}</Text>
                    </Text>
                    <Text style={styles.hudLine}>
                      Wave <Text style={styles.hudStrong}>{String(game.waveIndex)}</Text>
                    </Text>
                    <Text style={styles.hudLine}>
                      Earth HP <Text style={styles.hudStrong}>{String(Math.max(0, game.earthHp))}</Text>
                    </Text>
                    <Text style={styles.hudLine}>
                      Buildings <Text style={styles.hudStrong}>{`${String(buildingsLeft)}/${String(maxBuildings)}`}</Text>
                    </Text>
                    <Text style={styles.hudLine}>
                      Fuel <Text style={styles.hudStrong}>{`${String(game.playerFuel)}/${String(game.playerMaxFuel)}`}</Text>
                    </Text>
                  </ScrollView>
                  <View style={styles.fuelBarOuter}>
                    <View
                      style={[
                        styles.fuelBarInner,
                        {
                          width: `${String(Math.round(fuelFrac * 100))}%` as DimensionValue,
                        },
                      ]}
                    />
                  </View>
                  {fuelHint ? <Text style={styles.fuelHint}>{fuelHint}</Text> : null}
                </View>
              </View>
            </View>
          )}

          {phase === "paused" && (
            <View style={styles.overlay}>
              <Text style={styles.pauseTitle}>Paused</Text>
              <Pressable style={styles.primaryBtn} onPress={resume}>
                <Text style={styles.primaryTxt}>Resume</Text>
              </Pressable>
            </View>
          )}

          {phase === "gameOver" && snap && (
            <View style={styles.overlay}>
              <Text style={styles.goTitle}>{outcomeLabel(snap.outcome)}</Text>
              <Text style={styles.best}>Score: {String(snap.game.score)}</Text>
              <Text style={styles.best}>Best: {String(snap.highScore)}</Text>
              <View style={styles.rowActions}>
                <Pressable style={styles.primaryBtn} onPress={restart}>
                  <Text style={styles.primaryTxt}>Play again</Text>
                </Pressable>
                <Pressable style={styles.ghostBtn} onPress={returnToMenu}>
                  <Text style={styles.ghostTxt}>Menu</Text>
                </Pressable>
              </View>
            </View>
          )}

          {(phase === "playing" || phase === "paused") && (
            <ControlPanel
              intentRef={inputRef}
              compact={compactControls}
              onPause={() => {
                if (phase === "playing") pause();
                else resume();
              }}
            />
          )}
        </SafeAreaView>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#02040a" },
  shell: { flex: 1 },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "#7dd3fc",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  loading: { color: "#e8f0ff" },
  gameRow: { flex: 1, minHeight: 200 },
  gameClip: {
    flex: 1,
    marginHorizontal: 8,
    marginBottom: 4,
    borderRadius: 8,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(120, 180, 255, 0.25)",
    backgroundColor: "#000",
  },
  radarBox: {
    position: "absolute",
    right: 8,
    bottom: 8,
  },
  hud: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    padding: 8,
    backgroundColor: "rgba(0, 8, 20, 0.55)",
  },
  hudScroll: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    alignItems: "center",
  },
  hudLine: { color: "#bae6fd", fontSize: 12 },
  hudStrong: { color: "#fde68a", fontWeight: "700" },
  fuelBarOuter: {
    marginTop: 6,
    height: 10,
    borderRadius: 5,
    backgroundColor: "rgba(15, 30, 50, 0.95)",
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.35)",
    overflow: "hidden",
  },
  fuelBarInner: {
    height: "100%",
    borderRadius: 4,
    backgroundColor: "#38bdf8",
  },
  fuelHint: { marginTop: 4, fontSize: 11, color: "#fde68a", maxWidth: 360 },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(2, 6, 18, 0.88)",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    zIndex: 10,
  },
  best: { color: "#fde68a", fontSize: 16, marginBottom: 8 },
  help: { color: "rgba(200, 220, 255, 0.75)", fontSize: 13, marginBottom: 16, textAlign: "center" },
  label: { color: "#bae6fd", marginBottom: 8, fontSize: 14 },
  diffRow: { flexDirection: "row", gap: 8, marginBottom: 20 },
  diffBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(120, 180, 255, 0.4)",
    backgroundColor: "rgba(15, 30, 55, 0.9)",
  },
  diffBtnOn: {
    borderColor: "#38bdf8",
    backgroundColor: "rgba(2, 132, 199, 0.35)",
  },
  diffTxt: { color: "#e0f2fe", fontSize: 14 },
  diffTxtOn: { fontWeight: "700" },
  primaryBtn: {
    backgroundColor: "#0284c7",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginTop: 8,
  },
  primaryTxt: { color: "#020617", fontWeight: "700", fontSize: 16 },
  ghostBtn: {
    marginTop: 12,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(120, 180, 255, 0.35)",
  },
  ghostTxt: { color: "#e0f2fe", fontSize: 15 },
  pauseTitle: { fontSize: 22, color: "#7dd3fc", marginBottom: 16 },
  goTitle: { fontSize: 22, color: "#7dd3fc", marginBottom: 12 },
  rowActions: { flexDirection: "row", gap: 12, flexWrap: "wrap", justifyContent: "center" },
});
