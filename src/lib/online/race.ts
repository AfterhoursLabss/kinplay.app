/**
 * A score race: everyone plays their own board from the same random seed at the same time, and
 * a live leaderboard shows each player's score. Highest score when the clock runs out (or when
 * everyone is finished) wins. Used by Snake and 2048.
 */
import type { OnlineGame } from "./types";

export const COUNTDOWN_MS = 3_500;

export interface RaceState<O> {
  seed: number;
  /** Server times the race starts and ends. */
  startAt: number;
  endAt: number;
  scores: number[];
  done: boolean[];
  over: boolean;
  opts: O;
}
export interface RaceMove { score: number; done: boolean }

export function raceGame<O extends object>(id: string, { durationMs, defaults, maxSeats = 8 }: { durationMs: number; defaults: O; maxSeats?: number }): OnlineGame<RaceState<O>, RaceMove, O, RaceState<O>> {
  return {
    id,
    minSeats: 2,
    maxSeats,
    maxBots: 0,
    defaults,
    start(seats, opts, ctx) {
      const startAt = ctx.now + COUNTDOWN_MS;
      return {
        seed: Math.floor(ctx.rng() * 2 ** 31), startAt, endAt: startAt + durationMs,
        scores: seats.map(() => 0), done: seats.map(() => false), over: false, opts: { ...defaults, ...opts },
      };
    },
    move(s, seat, m, ctx) {
      if (s.over || s.done[seat] || ctx.now < s.startAt - 500) return null;
      const score = Math.max(s.scores[seat], Math.min(Math.floor(Number(m.score) || 0), 1_000_000));
      const done = s.done.map((d, i) => (i === seat ? d || !!m.done : d));
      if (score === s.scores[seat] && done[seat] === s.done[seat]) return null;
      const st = { ...s, scores: s.scores.map((v, i) => (i === seat ? score : v)), done };
      // Everyone still here is finished: no need to wait for the clock.
      return done.every((d, i) => d || ctx.away.has(i)) ? { ...st, over: true } : st;
    },
    view: (s) => s,
    timers: (s) => (s.over ? [] : [{ at: s.endAt, fire: (st) => ({ ...st, over: true }) }]),
    over: (s) => s.over,
  };
}
