/** Snakes & Ladders for 2-4 players on their own phones, with optional computer players. */
import type { Ctx, OnlineGame, Timer } from "../../lib/online/types";
import { applyRoll, newGame, type GameState, type Move } from "./engine";

/** Animation beats, shared by the host (to know when a move is done) and the phones (to draw it). */
export const REVEAL_MS = 850;
export const WALK_MS = 190;
export const JUMP_MS = 520;
export const SETTLE_MS = 450;
export const moveDuration = (m: Move) => REVEAL_MS + m.path.length * WALK_MS + (m.final !== m.landed ? JUMP_MS : 0) + SETTLE_MS;

export const TURN_MS = 20_000;
export const AWAY_TURN_MS = 5_000;
export const BOT_NAMES = ["Ziggy", "Hops", "Coco", "Bolt", "Mimi"];

export interface SnlState {
  game: GameState;
  bots: boolean[];
  /** A roll being shown: the face, the move, who rolled and when the animation ends. */
  rolling: { face: number; move: Move; seat: number; again: boolean; until: number; key: number; next: GameState } | null;
  last: { seat: number; face: number; move: Move; again: boolean } | null;
  deadline: number | null;
  key: number;
}
export type SnlMove = { t: "roll"; key: number };
export interface SnlOpts { exactFinish: boolean; sixAgain: boolean }

function withDeadline(s: SnlState, ctx: Ctx): SnlState {
  const i = s.game.turn;
  const person = s.game.winner === null && !s.rolling && !s.bots[i];
  return { ...s, deadline: person ? ctx.now + (ctx.away.has(i) ? AWAY_TURN_MS : TURN_MS) : null };
}

function startRoll(s: SnlState, ctx: Ctx): SnlState | null {
  if (s.rolling || s.game.winner !== null) return null;
  const face = Math.floor(ctx.rng() * 6) + 1;
  const out = applyRoll(s.game, face);
  return { ...s, rolling: { face, move: out.move, seat: s.game.turn, again: out.again, until: ctx.now + moveDuration(out.move), key: s.key + 1, next: out.state }, key: s.key + 1, deadline: null };
}

function settle(s: SnlState, ctx: Ctx): SnlState | null {
  const r = s.rolling;
  if (!r) return null;
  return withDeadline({ ...s, game: r.next, rolling: null, last: { seat: r.seat, face: r.face, move: r.move, again: r.again }, key: s.key + 1 }, ctx);
}

export const snlOnline: OnlineGame<SnlState, SnlMove, SnlOpts, Omit<SnlState, "rolling"> & { rolling: Omit<NonNullable<SnlState["rolling"]>, "next"> | null }> = {
  id: "snakes-and-ladders",
  minSeats: 2,
  maxSeats: 4,
  maxBots: 3,
  defaults: { exactFinish: true, sixAgain: true },

  start(seats, opts, ctx) {
    const game = newGame(seats.length, { exactFinish: opts.exactFinish !== false, sixAgain: opts.sixAgain !== false });
    return withDeadline({ game, bots: seats.map((x) => !x.uid), rolling: null, last: null, deadline: null, key: 0 }, ctx);
  },

  move(s, seat, m, ctx) {
    if (s.game.turn !== seat || m.key !== s.key) return null;
    return startRoll(s, ctx);
  },

  // The next state stays on the host until the animation has played, so nobody sees the result early.
  view: (s) => ({ ...s, rolling: s.rolling ? { face: s.rolling.face, move: s.rolling.move, seat: s.rolling.seat, again: s.rolling.again, until: s.rolling.until, key: s.rolling.key } : null }),

  timers(s, ctx) {
    if (s.rolling) return [{ at: s.rolling.until, fire: settle }];
    if (s.game.winner !== null) return [];
    const t: Timer<SnlState>[] = [];
    if (s.bots[s.game.turn]) t.push({ at: ctx.now + 700 + ctx.rng() * 600, fire: startRoll });
    else if (s.deadline) t.push({ at: s.deadline, fire: startRoll });
    return t;
  },

  over: (s) => s.game.winner !== null && !s.rolling,
};
