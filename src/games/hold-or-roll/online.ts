/** Hold or Roll for 2-4 players on their own phones, with optional computer players. */
import type { Ctx, OnlineGame, Timer } from "../../lib/online/types";
import { hold, newGame, roll, TARGETS, type Event, type State } from "./engine";

export const ROLL_MS = 850; // the die tumbles this long before the result counts
export const TURN_MS = 30_000;
export const AWAY_TURN_MS = 8_000;
export const BOT_NAMES = ["Dot", "Pip", "Lucky", "Rolo", "Sixer"];

export interface HorState {
  game: State;
  /** Seats played by the computer, with how much risk each likes (target turn total). */
  bots: (number | null)[];
  /** A roll in the air: the face it will land on and when. */
  rolling: { face: number; until: number; key: number } | null;
  /** The last thing that happened, for the message line and sounds. */
  last: { seat: number; face?: number; event: Event | "hold"; amount: number; key: number } | null;
  deadline: number | null;
  key: number;
}
export type HorMove = { t: "roll" | "hold"; key: number };
export interface HorOpts { target: number }

function withDeadline(s: HorState, ctx: Ctx): HorState {
  const i = s.game.turn;
  const person = s.game.winner === null && !s.rolling && s.bots[i] === null;
  return { ...s, deadline: person ? ctx.now + (ctx.away.has(i) ? AWAY_TURN_MS : TURN_MS) : null };
}

function startRoll(s: HorState, ctx: Ctx): HorState {
  const face = Math.floor(ctx.rng() * 6) + 1;
  return { ...s, rolling: { face, until: ctx.now + ROLL_MS, key: s.key + 1 }, key: s.key + 1, deadline: null };
}

function land(s: HorState, ctx: Ctx): HorState | null {
  if (!s.rolling) return null;
  const seat = s.game.turn;
  const lost = s.game.turnTotal;
  const out = roll(s.game, s.rolling.face);
  const amount = out.event === "pig" ? lost : s.rolling.face;
  return withDeadline({ ...s, game: out.state, rolling: null, last: { seat, face: s.rolling.face, event: out.event, amount, key: s.key + 1 }, key: s.key + 1 }, ctx);
}

function doHold(s: HorState, ctx: Ctx): HorState | null {
  if (s.rolling || s.game.turnTotal === 0) return null;
  const seat = s.game.turn;
  return withDeadline({ ...s, game: hold(s.game), last: { seat, event: "hold", amount: s.game.turnTotal, key: s.key + 1 }, key: s.key + 1 }, ctx);
}

/** The computer's choice: bank near its target, push harder when someone is close to winning. */
function botWantsRoll(s: HorState, seat: number): boolean {
  const g = s.game;
  if (g.turnTotal === 0) return true;
  if (g.scores[seat] + g.turnTotal >= g.target) return true;
  const leader = Math.max(...g.scores.filter((_, i) => i !== seat));
  let aim = s.bots[seat]!;
  if (leader >= g.target * 0.8) aim += 10;
  if (g.scores[seat] + g.turnTotal > leader + 25) aim -= 5;
  return g.turnTotal < aim;
}

export const horOnline: OnlineGame<HorState, HorMove, HorOpts, Omit<HorState, "bots"> & { bots: boolean[] }> = {
  id: "hold-or-roll",
  minSeats: 2,
  maxSeats: 4,
  maxBots: 3,
  defaults: { target: 50 },

  start(seats, opts, ctx) {
    const target = (TARGETS as readonly number[]).includes(opts.target) ? opts.target : 50;
    const bots = seats.map((x) => (x.uid ? null : 15 + Math.floor(ctx.rng() * 11)));
    return withDeadline({ game: newGame(seats.length, target), bots, rolling: null, last: null, deadline: null, key: 0 }, ctx);
  },

  move(s, seat, m, ctx) {
    if (s.game.winner !== null || s.game.turn !== seat || s.rolling || m.key !== s.key) return null;
    return m.t === "roll" ? startRoll(s, ctx) : doHold(s, ctx);
  },

  view: (s) => ({ ...s, bots: s.bots.map((b) => b !== null) }),

  timers(s, ctx) {
    const t: Timer<HorState>[] = [];
    if (s.game.winner !== null) return t;
    if (s.rolling) return [{ at: s.rolling.until, fire: land }];
    const i = s.game.turn;
    if (s.bots[i] !== null) {
      const wantsRoll = botWantsRoll(s, i);
      t.push({ at: ctx.now + 650 + ctx.rng() * 700, fire: (st, c) => (wantsRoll ? startRoll(st, c) : doHold(st, c)) });
    } else if (s.deadline) {
      t.push({ at: s.deadline, fire: (st, c) => (st.game.turnTotal > 0 ? doHold(st, c) : startRoll(st, c)) });
    }
    return t;
  },

  over: (s) => s.game.winner !== null && !s.rolling,
};
