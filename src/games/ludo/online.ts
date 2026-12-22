/**
 * Ludo with friends, each on their own phone (spec sections 2.2 and 6). The lobby fills the room;
 * then everyone picks a colour and taps Ready, and the game starts. Each roll and move has 15
 * seconds. A player who drops off is played by the bot logic for up to 5 turns, then removed.
 */
import type { Ctx, OnlineGame, Timer } from "../../lib/online/types";
import { NO_MOVE_MS, ROLL_MS, moveMs } from "./anim";
import { COLOURS, botChoice, move, movable, newGame, onlyChoice, removePlayer, roll, type Colour, type GameState, type MoveEvent } from "./engine";
import { moveEntry, type LogEntry } from "./text";

export const TURN_MS = 15_000;
export const AWAY_TURNS = 5;
const AUTO_MS = 450;

/** Server-time animation, so every phone plays it in step and the host waits for it. */
export type OnlineAnim =
  | { kind: "roll"; key: number; face: number; at: number; until: number }
  | { kind: "move"; key: number; ev: MoveEvent; at: number; until: number };

export interface LudoOnline {
  phase: "pick" | "play";
  picks: (Colour | null)[];
  ready: boolean[];
  game: GameState | null;
  anim: OnlineAnim | null;
  die: { face: number | null; key: number };
  /** When the current roll or move times out. */
  deadline: number | null;
  /** Turns played for each seat by the bot while that person was away. */
  awayTurns: number[];
  log: LogEntry[];
  /** Bumps with every change; rolls and moves carry it so a stale tap is ignored. */
  key: number;
  /** The game is over and its last move has played. */
  done: boolean;
}

export type LudoMove =
  | { t: "colour"; c: Colour }
  | { t: "ready"; on: boolean }
  | { t: "roll"; key: number }
  | { t: "move"; token: number; key: number };

export interface LudoOpts { players: number }

const busyUntil = (s: LudoOnline) => s.anim?.until ?? 0;
const withDeadline = (s: LudoOnline, ctx: Ctx): LudoOnline =>
  ({ ...s, deadline: s.game && s.game.phase !== "over" ? Math.max(ctx.now, busyUntil(s)) + TURN_MS : null });

function begin(s: LudoOnline, ctx: Ctx): LudoOnline {
  const g = newGame(s.picks as Colour[]);
  const first = Math.floor(ctx.rng() * g.players.length);
  return withDeadline({ ...s, phase: "play", game: { ...g, turn: first }, key: s.key + 1 }, ctx);
}

/** The player whose turn it is rolls. */
function doRoll(s: LudoOnline, ctx: Ctx, auto = false): LudoOnline {
  const g = s.game!;
  const face = Math.floor(ctx.rng() * 6) + 1;
  const out = roll(g, face);
  const at = ctx.now;
  const anim: OnlineAnim = { kind: "roll", key: s.key + 1, face, at, until: at + ROLL_MS + (out.kind === "move" ? 0 : NO_MOVE_MS) };
  const entry: LogEntry = { kind: "roll", seat: g.turn, face, result: out.kind, again: out.again, auto };
  return afterTurn(s, { ...s, game: out.state, anim, die: { face, key: s.die.key + 1 }, log: [...s.log, entry].slice(-60), key: s.key + 1 }, g.turn, ctx, auto);
}

function doMove(s: LudoOnline, token: number, ctx: Ctx, auto = false): LudoOnline {
  const g = s.game!;
  const out = move(g, token);
  const at = ctx.now;
  const anim: OnlineAnim = { kind: "move", key: s.key + 1, ev: out.event, at, until: at + moveMs(out.event) };
  const place = out.event.done ? out.state.finished.indexOf(out.event.player) + 1 : null;
  return afterTurn(s, { ...s, game: out.state, anim, log: [...s.log, moveEntry(out.event, place, auto)].slice(-60), key: s.key + 1 }, g.turn, ctx, auto);
}

/** Counts a turn the bot played for someone away; the 5th one removes them. */
function afterTurn(prev: LudoOnline, s: LudoOnline, seat: number, ctx: Ctx, auto: boolean): LudoOnline {
  const passed = s.game!.turn !== seat || s.game!.phase === "over";
  let next = s;
  if (auto && passed && ctx.away.has(seat)) {
    const awayTurns = prev.awayTurns.map((n, i) => (i === seat ? n + 1 : n));
    next = { ...next, awayTurns };
    if (awayTurns[seat] >= AWAY_TURNS) {
      next = { ...next, game: removePlayer(next.game!, seat), log: [...next.log, { kind: "left" as const, seat }] };
    }
  }
  return withDeadline(next, ctx);
}

/** Time is up: roll, or move with the bot logic. */
function autoAct(s: LudoOnline, ctx: Ctx): LudoOnline | null {
  const g = s.game;
  if (!g || g.phase === "over" || ctx.now < busyUntil(s)) return null;
  return g.phase === "roll" ? doRoll(s, ctx, true) : doMove(s, botChoice(g), ctx, true);
}

export const ludoOnline: OnlineGame<LudoOnline, LudoMove, LudoOpts, LudoOnline> = {
  id: "ludo",
  minSeats: 2,
  maxSeats: 6,
  maxBots: 0, // bots and friends are never mixed
  defaults: { players: 4 },
  shuffleSeats: false,

  start(seats) {
    return {
      phase: "pick", picks: seats.map(() => null), ready: seats.map(() => false), game: null, anim: null,
      die: { face: null, key: 0 }, deadline: null, awayTurns: seats.map(() => 0), log: [], key: 0, done: false,
    };
  },

  move(s, seat, m, ctx) {
    if (s.phase === "pick") {
      if (m.t === "colour") {
        if (!COLOURS.includes(m.c) || s.ready[seat] || s.picks.some((c, i) => i !== seat && c === m.c)) return null;
        return { ...s, picks: s.picks.map((c, i) => (i === seat ? m.c : c)), key: s.key + 1 };
      }
      if (m.t === "ready") {
        if (m.on && !s.picks[seat]) return null;
        const next = { ...s, ready: s.ready.map((r, i) => (i === seat ? m.on : r)), key: s.key + 1 };
        return next.ready.every(Boolean) ? begin(next, ctx) : next;
      }
      return null;
    }
    const g = s.game;
    if (m.t !== "roll" && m.t !== "move") return null;
    if (!g || g.phase === "over" || g.turn !== seat || m.key !== s.key || ctx.now < busyUntil(s) - 50) return null;
    if (m.t === "roll" && g.phase === "roll") return doRoll(s, ctx);
    if (m.t === "move" && g.phase === "move" && movable(g, seat, g.dice!).includes(m.token)) return doMove(s, m.token, ctx);
    return null;
  },

  view: (s) => s,

  timers(s, ctx) {
    const t: Timer<LudoOnline>[] = [];
    if (s.phase === "pick") {
      // A colour is freed if its player leaves before the game starts.
      if (s.picks.some((c, i) => ctx.away.has(i) && (c || s.ready[i]))) {
        t.push({ at: ctx.now, fire: (x, c) => ({ ...x, picks: x.picks.map((p, i) => (c.away.has(i) ? null : p)), ready: x.ready.map((r, i) => (c.away.has(i) ? false : r)), key: x.key + 1 }) });
      }
      return t;
    }
    const g = s.game!;
    if (g.phase === "over") {
      if (!s.done) t.push({ at: busyUntil(s), fire: (x) => ({ ...x, done: true, deadline: null }) });
      return t;
    }
    // Back before their 5 turns ran out: the count starts again.
    if (s.awayTurns.some((n, i) => n > 0 && !ctx.away.has(i))) {
      t.push({ at: ctx.now, fire: (x, c) => ({ ...x, awayTurns: x.awayTurns.map((n, i) => (c.away.has(i) ? n : 0)) }) });
    }
    const only = onlyChoice(g);
    if (only !== null && !ctx.away.has(g.turn)) {
      t.push({ at: Math.max(ctx.now, busyUntil(s)) + AUTO_MS, fire: (x, c) => (x.game?.phase === "move" && c.now >= busyUntil(x) ? doMove(x, only, c) : null) });
    }
    if (s.deadline) t.push({ at: s.deadline, fire: autoAct });
    return t;
  },

  over: (s) => s.done,
};
