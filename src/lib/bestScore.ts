import { useCallback, useSyncExternalStore } from "react";

const PREFIX = "kinplay-best:";
const listeners = new Set<() => void>();

const read = (key: string) => {
  try { return Number(localStorage.getItem(PREFIX + key)) || 0; } catch { return 0; }
};
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => { listeners.delete(cb); window.removeEventListener("storage", cb); };
};

/**
 * A personal best kept in localStorage. Server render and first paint show 0, then the stored
 * value appears (no hydration mismatch). `submit(score)` only saves if it beats the best.
 */
export function useBestScore(key: string) {
  const best = useSyncExternalStore(subscribe, () => read(key), () => 0);
  const submit = useCallback((score: number) => {
    if (score <= read(key)) return;
    try { localStorage.setItem(PREFIX + key, String(score)); } catch {}
    listeners.forEach((l) => l());
  }, [key]);
  return [best, submit] as const;
}
