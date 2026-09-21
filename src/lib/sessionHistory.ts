import { shuffle } from "./random";

/** Keys of items already played in this browser session (survives reloads, cleared when the tab closes). */
export function loadKeys(storageKey: string): string[] {
  try { return JSON.parse(sessionStorage.getItem(storageKey) ?? "[]"); } catch { return []; }
}
export function saveKeys(storageKey: string, keys: string[]) {
  try { sessionStorage.setItem(storageKey, JSON.stringify(keys)); } catch {}
}

/**
 * Draw `count` items from `pool` that haven't been played yet this session.
 * If fewer than `count` are unplayed, everything unplayed is used first, then the
 * least-recently-played items fill the gap and the pool's history starts over
 * (`reshuffled: true`), so the most recent questions are the last to come back.
 * `used` is ordered oldest to newest.
 */
export function takeFresh<T extends { key: string }>(pool: T[], used: string[], count: number) {
  const fresh = shuffle(pool.filter((p) => !used.includes(p.key)));
  if (fresh.length >= count) {
    const picked = fresh.slice(0, count);
    return { picked, used: [...used, ...picked.map((p) => p.key)], reshuffled: false };
  }
  const byKey = new Map(pool.map((p) => [p.key, p]));
  const leastRecent = used.filter((k) => byKey.has(k)).map((k) => byKey.get(k)!);
  const picked = [...fresh, ...leastRecent.slice(0, count - fresh.length)];
  const inPool = new Set(pool.map((p) => p.key));
  return { picked, used: [...used.filter((k) => !inPool.has(k)), ...picked.map((p) => p.key)], reshuffled: true };
}
