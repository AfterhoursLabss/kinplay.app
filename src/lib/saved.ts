import { useCallback, useMemo, useSyncExternalStore } from "react";

const PREFIX = "kinplay-save:";
const listeners = new Set<() => void>();
const read = (key: string) => {
  try { return localStorage.getItem(PREFIX + key); } catch { return null; }
};
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => { listeners.delete(cb); window.removeEventListener("storage", cb); };
};

/**
 * Something a game keeps on the device as JSON, such as an unfinished board. It is null on the server and
 * first paint, and whenever nothing valid is stored: `check` gets the parsed data and returns it, or null if
 * it is damaged or from an old version. Pass a module-level `check`. Save null to delete it.
 */
export function useSaved<T>(key: string, check: (data: unknown) => T | null) {
  const raw = useSyncExternalStore(subscribe, () => read(key), () => null);
  const value = useMemo(() => {
    if (!raw) return null;
    try { return check(JSON.parse(raw)); } catch { return null; }
  }, [raw, check]);
  const save = useCallback((next: T | null) => {
    try {
      if (next === null) localStorage.removeItem(PREFIX + key);
      else localStorage.setItem(PREFIX + key, JSON.stringify(next));
    } catch {}
    listeners.forEach((l) => l());
  }, [key]);
  return [value, save] as const;
}
