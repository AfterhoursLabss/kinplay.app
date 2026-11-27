/** Poker as an online game: the host's phone runs this through RoomHost (src/lib/online/host.ts). */
import type { Ctx, OnlineGame, Seat, Timer } from "../../lib/online/types";
import { decide, jitterStyle, STYLES, type Style } from "./bot";
import type { Card } from "./cards";
import { act, alive, newTable, redact, startHand, viewFor, type Action, type Table } from "./engine";
import { actionText, dealMessage, styleLabel } from "./text";

/** Time a person has to act, and the shorter time when their phone has dropped off. */
export const TURN_MS = 30_000;
export const AWAY_TURN_MS = 8_000;
/** Pause after a hand so everyone can see the result. */
export const NEXT_HAND_MS = 7_000;

export const BOT_NAMES = STYLES.map((s) => s.name);

export interface PokerState {
  table: Table;
  /** Computer seats' styles (null for people). */
  bots: (Style | null)[];
  moods: number[];
  /** Goes up with every action and hand; moves must quote it. */
  turn: number;
  /** Server time the person to act runs out of time. */
  deadline: number | null;
  /** Server time the next hand is dealt. */
  nextAt: number | null;
  message: string;
  sound: "deal" | "tap" | "select" | "flip" | "end" | null;
}

export interface PokerView extends Omit<PokerState, "bots" | "moods" | "table"> {
  table: Table;
  /** Computer players' styles, revealed when the game is over. */
  styles: (string | null)[] | null;
}
export interface PokerSecret { handNo: number; hole: Card[] }
export interface PokerMove { turn: number; action: Action }
export interface PokerOpts { stack: number }

const names = (s: PokerState) => s.table.seats.map((x) => x.name);

function withDeadline(s: PokerState, ctx: Ctx, people: boolean[]): PokerState {
  const i = s.table.toAct;
  const person = s.table.phase === "betting" && i !== null && people[i];
  return { ...s, deadline: person ? ctx.now + (ctx.away.has(i!) ? AWAY_TURN_MS : TURN_MS) : null };
}

function apply(s: PokerState, a: Action, ctx: Ctx): PokerState | null {
  let table: Table;
  try { table = act(s.table, a); } catch { return null; }
  const next: PokerState = {
    ...s, table, turn: s.turn + 1, message: actionText(s.table, a, names(s)), deadline: null, nextAt: null,
    sound: table.phase === "over" ? "end" : a.type === "raise" ? "select" : a.type === "fold" ? "flip" : table.board.length > s.table.board.length ? "deal" : "tap",
  };
  if (table.phase === "over") {
    const r = table.result!;
    // A painful loss at a showdown puts a computer player on tilt for a few hands.
    next.moods = s.moods.map((m, i) => {
      const lost = table.seats[i].total - r.won[i];
      const hurt = r.showdown && r.shown.includes(i) && lost > (table.seats[i].stack + lost) * 0.3;
      return Math.min(1, m + (hurt ? 0.5 : 0));
    });
    if (alive(table) >= 2) next.nextAt = ctx.now + NEXT_HAND_MS;
  }
  return withDeadline(next, ctx, s.bots.map((b) => !b));
}

/** Deals the next hand (also used by the host's "Deal now" button). */
export function nextHand(s: PokerState, ctx: Ctx): PokerState | null {
  if (s.table.phase !== "over" || alive(s.table) < 2) return null;
  const table = startHand(s.table);
  return withDeadline({ ...s, table, turn: s.turn + 1, nextAt: null, message: dealMessage(table, names(s), s.table.bb), sound: "deal", moods: s.moods.map((m) => m * 0.75) }, ctx, s.bots.map((b) => !b));
}

export const pokerOnline: OnlineGame<PokerState, PokerMove, PokerOpts, PokerView, PokerSecret> = {
  id: "poker",
  minSeats: 2,
  maxSeats: 8,
  maxBots: 7,
  defaults: { stack: 1000 },

  start(seats: Seat[], opts, ctx) {
    const table = newTable(seats.map((x) => x.name), opts.stack, Math.floor(ctx.rng() * 2 ** 31));
    const bots = seats.map((x) => {
      if (x.uid) return null;
      const st = STYLES.find((y) => y.name === x.name) ?? STYLES[0];
      return jitterStyle(st, ctx.rng);
    });
    const s: PokerState = { table, bots, moods: seats.map(() => 0), turn: 1, deadline: null, nextAt: null, message: dealMessage(table, seats.map((x) => x.name)), sound: "deal" };
    return withDeadline(s, ctx, bots.map((b) => !b));
  },

  move(s, seat, m, ctx) {
    if (s.table.phase !== "betting" || s.table.toAct !== seat || m?.turn !== s.turn) return null;
    return apply(s, m.action, ctx);
  },

  view(s) {
    const over = alive(s.table) < 2 && s.table.phase === "over";
    return {
      table: redact(s.table), turn: s.turn, deadline: s.deadline, nextAt: s.nextAt, message: s.message, sound: s.sound,
      styles: over ? s.bots.map((b) => (b ? styleLabel(b) : null)) : null,
    };
  },

  secret(s, seat) {
    return { handNo: s.table.handNo, hole: s.table.seats[seat].hole };
  },

  timers(s, ctx) {
    const timers: Timer<PokerState>[] = [];
    if (s.table.phase === "over") {
      if (s.nextAt) timers.push({ at: s.nextAt, fire: nextHand });
      return timers;
    }
    const i = s.table.toAct;
    if (i === null) return timers;
    const bot = s.bots[i];
    if (bot) {
      // The computer decides only from its own view of the table, then "thinks" for a moment.
      const d = decide(viewFor(s.table, i), bot, s.moods[i] ?? 0, ctx.rng);
      timers.push({ at: ctx.now + d.thinkMs, fire: (st, c) => apply(st, d.action, c) });
    } else if (s.deadline) {
      timers.push({ at: s.deadline, fire: (st, c) => apply(st, st.table.currentBet === st.table.seats[i].bet ? { type: "check" } : { type: "fold" }, c) });
    }
    return timers;
  },

  over: (s) => s.table.phase === "over" && alive(s.table) < 2,
};
