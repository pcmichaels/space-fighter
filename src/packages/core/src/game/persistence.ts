/**
 * Phase 6: pluggable high-score persistence. Web uses `localStorage`; React Native can pass an adapter.
 */

export interface ScorePersistence {
  /** Best score ever recorded (0 if none). */
  loadBestScore(): number;
  /** Persist if `score` is strictly greater than stored best. */
  saveBestScoreIfBetter(score: number): void;
}

export function createMemoryScorePersistence(): ScorePersistence {
  let best = 0;
  return {
    loadBestScore(): number {
      return best;
    },
    saveBestScoreIfBetter(score: number): void {
      if (score > best) best = score;
    },
  };
}

/**
 * Browser / Electron: uses `globalThis.localStorage`. No-ops if unavailable (SSR/tests).
 * @param storageKey - e.g. from `gameDefaults.persistence.highScoreStorageKey`
 */
export function createWebLocalStorageScorePersistence(storageKey: string): ScorePersistence {
  return {
    loadBestScore(): number {
      try {
        const ls = getLocalStorage();
        if (!ls) return 0;
        const v = ls.getItem(storageKey);
        if (v === null) return 0;
        const n = Number(v);
        return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
      } catch {
        return 0;
      }
    },
    saveBestScoreIfBetter(score: number): void {
      try {
        const ls = getLocalStorage();
        if (!ls) return;
        const raw = ls.getItem(storageKey);
        const cur = raw === null ? 0 : Number(raw);
        const best = Number.isFinite(cur) ? Math.max(0, Math.floor(cur)) : 0;
        if (score > best) {
          ls.setItem(storageKey, String(Math.floor(score)));
        }
      } catch {
        /* ignore quota / privacy mode */
      }
    },
  };
}

function getLocalStorage(): Storage | undefined {
  if (typeof globalThis === "undefined") return undefined;
  const g = globalThis as unknown as { localStorage?: Storage };
  return g.localStorage;
}
