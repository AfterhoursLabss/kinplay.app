/** Animation timings, shared with the online host so it waits for the explosions on every phone. */
import { play, wavesOf, type GameState, type Wave } from "./engine";

/** The orb landing, before the first explosion. */
export const PLACE_MS = 220;
/** Long chains speed up, so nobody waits too long for the last explosions. */
export const waveMs = (i: number) => (i < 6 ? 320 : i < 14 ? 230 : 150);

/** A move being shown: the position it was played from, the cell, and when (this device's clock). */
export interface LastMove { key: number; from: GameState; cell: number; at: number }

export function moveMs(from: GameState, cell: number): number {
  let ms = PLACE_MS, i = 0;
  play(from, from.turn, cell, () => { ms += waveMs(i++); });
  return ms;
}

export interface Timeline { placed: { owner: number[]; orbs: number[] }; waves: Wave[]; /** When each wave starts, then the end. */ starts: number[] }

export function timeline({ from, cell }: Pick<LastMove, "from" | "cell">): Timeline {
  const waves = wavesOf(from, cell);
  const starts = [PLACE_MS];
  waves.forEach((_, i) => starts.push(starts[i] + waveMs(i)));
  const at = (list: number[], v: number) => list.map((x, i) => (i === cell ? v : x));
  return { placed: { owner: at(from.owner, from.turn), orbs: at(from.orbs, from.orbs[cell] + 1) }, waves, starts };
}
