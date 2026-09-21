/**
 * Tiny seeded random number generator (mulberry32), so game reducers stay pure:
 * the seed lives in state and each draw returns the next seed.
 * Create the first seed in an event handler with `randomSeed()`.
 */
export function nextRandom(seed: number): readonly [value: number, nextSeed: number] {
  const a = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, a];
}

/** Call from event handlers only (it uses Math.random). */
export const randomSeed = () => Math.floor(Math.random() * 2 ** 31);
