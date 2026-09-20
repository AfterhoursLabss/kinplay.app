/** Random helpers shared by the games. Kept at module level so they're safe to call from event handlers. */

/** Integer in [0, n). */
export const randInt = (n: number) => Math.floor(Math.random() * n);

export const pick = <T,>(arr: readonly T[]): T => arr[randInt(arr.length)];

/** Fisher–Yates shuffle; returns a new array. */
export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
