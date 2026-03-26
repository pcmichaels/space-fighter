import AsyncStorage from "@react-native-async-storage/async-storage";
import type { ScorePersistence } from "@space-fighter/core";

/**
 * Loads the stored best score once, then keeps an in-memory value in sync with AsyncStorage on save.
 */
export async function createAsyncStorageScorePersistence(storageKey: string): Promise<ScorePersistence> {
  let best = 0;
  try {
    const raw = await AsyncStorage.getItem(storageKey);
    if (raw !== null) {
      const n = Number(raw);
      if (Number.isFinite(n)) best = Math.max(0, Math.floor(n));
    }
  } catch {
    /* ignore */
  }
  return {
    loadBestScore(): number {
      return best;
    },
    saveBestScoreIfBetter(score: number): void {
      const s = Math.floor(score);
      if (s > best) {
        best = s;
        void AsyncStorage.setItem(storageKey, String(best)).catch(() => {
          /* ignore */
        });
      }
    },
  };
}
