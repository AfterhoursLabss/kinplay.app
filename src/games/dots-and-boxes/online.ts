/**
 * Dots and Boxes with friends, each on their own phone (docs/games/dots-and-boxes.md). The lobby
 * fills the room; everyone picks a colour and taps Ready; a random player starts and turns follow
 * the joining order. Each line has 15 seconds. The Medium bot plays for people who drop off for up
 * to 5 of their turns, then they are removed.
 */
import { COLOURS, type Colour } from "../../lib/colours";
import type { Ctx, OnlineGame, Timer } from "../../lib/online/types";
import { MAX_PLAYERS, MIN_PLAYERS, botLine, draw, newGame, removePlayer, sizeFor, type GameState } from "./engine";

export const TURN_MS = 15_000;
/** How long "Asha starts" shows before the first line. */
export const FIRST_MS = 3000;
export const AWAY_TURNS = 5;
/** After the first line of a turn, lines for someone who is offline come this fast. */
export const AWAY_LINE_MS = 1000;
/** Once two people want to play again, the others have this long to join in. */
export const AGAIN_MS = 10_000;

export interface DotsOnline {
  phase: "pick" | "first" | "play" | "over";
  size: number;
  picks: (Colour | null)[];
  ready: boolean[];
  game: GameState | null;
  /** Seats that didn't join this round after "Play again". */
  sat: boolean[];
  deadline: number | null;
  /** Turns played for each seat while that person was away. */
  awayTurns: number[];
  /** Who tapped Play again on the results screen. */
  again: boolean[];
  againAt: number | null;
}

export type DotsMove =
  | { t: "colour"; c: Colour }
  | { t: "ready"; on: boolean }
  | { t: "line"; line: number }
  | { t: "again"; on: boolean };

/** `dots` is the board size: dots per side. */
export interface DotsOpts { players: number; dots: number }

/** Picks who starts and shows everyone. */
function begin(s: DotsOnline, sat: boolean[], ctx: Ctx): DotsOnline {
  const playing = sat.flatMap((x, i) => (x ? [] : [i]));
  const first = playing[Math.floor(ctx.rng() * playing.length)];
  const none = sat.map(() => false);
  return {
    ...s, phase: "first", sat, game: newGame(s.size, sat.length, first, sat), deadline: ctx.now + FIRST_MS,
    awayTurns: sat.map(() => 0), again: none, againAt: null,
  };
}

const after = (s: DotsOnline, game: GameState, ctx: Ctx): DotsOnline =>
  ({ ...s, game, ...(game.over ? { phase: "over" as const, deadline: null } : { deadline: ctx.now + TURN_MS }) });

/** Time is up, or the player is away: draw with the Medium logic. */
function autoLine(s: DotsOnline, ctx: Ctx): DotsOnline | null {
  const g = s.game!;
  if (g.over) return null;
  const seat = g.turn;
  let next = draw(g, seat, botLine(g, "Medium", ctx.rng))!;
  let awayTurns = s.awayTurns;
  if (ctx.away.has(seat) && (next.over || next.turn !== seat)) {
    awayTurns = awayTurns.map((t, i) => (i === seat ? t + 1 : t));
    if (awayTurns[seat] >= AWAY_TURNS) next = removePlayer(next, seat);
  }
  return after({ ...s, awayTurns }, next, ctx);
}

const wantAgain = (s: DotsOnline, ctx: Ctx) => s.again.map((a, i) => a && !ctx.away.has(i));
const count = (a: boolean[]) => a.filter(Boolean).length;
const again = (s: DotsOnline, ctx: Ctx) => {
  const want = wantAgain(s, ctx);
  return count(want) >= MIN_PLAYERS ? begin(s, want.map((w) => !w), ctx) : null;
};
const setAt = <T,>(list: T[], seat: number, v: T) => list.map((x, i) => (i === seat ? v : x));

export const dotsOnline: OnlineGame<DotsOnline, DotsMove, DotsOpts, DotsOnline> = {
  id: "dots-and-boxes",
  minSeats: MIN_PLAYERS,
  maxSeats: MAX_PLAYERS,
  maxBots: 0,
  defaults: { players: 2, dots: 6 },
  shuffleSeats: false, // turns follow the joining order
  rematch: true,

  start(seats, opts) {
    const none = seats.map(() => false);
    return {
      phase: "pick", size: sizeFor(Number(opts.dots), seats.length), picks: seats.map(() => null), ready: none, game: null, sat: none,
      deadline: null, awayTurns: seats.map(() => 0), again: none, againAt: null,
    };
  },

  move(s, seat, m, ctx) {
    if (m.t === "again") return s.phase === "over" ? { ...s, again: setAt(s.again, seat, !!m.on) } : null;
    if (m.t === "colour") {
      if (s.phase !== "pick" || !COLOURS.includes(m.c) || s.ready[seat] || s.picks.some((c, i) => i !== seat && c === m.c)) return null;
      return { ...s, picks: setAt<Colour | null>(s.picks, seat, m.c) };
    }
    if (m.t === "ready") {
      if (s.phase !== "pick" || (m.on && !s.picks[seat])) return null;
      const next = { ...s, ready: setAt(s.ready, seat, !!m.on) };
      return next.ready.every(Boolean) ? begin(next, next.sat, ctx) : next;
    }
    if (m.t !== "line" || s.phase !== "play") return null;
    const g = draw(s.game!, seat, m.line);
    return g && after(s, g, ctx);
  },

  view: (s) => s, // nothing is secret

  timers(s, ctx) {
    const t: Timer<DotsOnline>[] = [];
    if (s.phase === "pick") {
      // A colour is freed if its player leaves before the game starts.
      if (s.picks.some((c, i) => ctx.away.has(i) && (c || s.ready[i]))) {
        t.push({ at: ctx.now, fire: (x, c) => ({ ...x, picks: x.picks.map((p, i) => (c.away.has(i) ? null : p)), ready: x.ready.map((r, i) => r && !c.away.has(i)) }) });
      }
      return t;
    }
    if (s.phase === "over") {
      const want = wantAgain(s, ctx);
      if (count(want) >= MIN_PLAYERS) {
        if (want.every((w, i) => w || ctx.away.has(i))) t.push({ at: ctx.now, fire: again });
        else if (s.againAt === null) t.push({ at: ctx.now, fire: (x, c) => ({ ...x, againAt: c.now + AGAIN_MS }) });
        else t.push({ at: s.againAt, fire: again });
      } else if (s.againAt !== null) t.push({ at: ctx.now, fire: (x) => ({ ...x, againAt: null }) });
      return t;
    }
    // Back before their 5 turns ran out: the count starts again.
    if (s.awayTurns.some((n, i) => n > 0 && !ctx.away.has(i))) {
      t.push({ at: ctx.now, fire: (x, c) => ({ ...x, awayTurns: x.awayTurns.map((n, i) => (c.away.has(i) ? n : 0)) }) });
    }
    if (s.phase === "first") {
      t.push({ at: s.deadline!, fire: (x, c) => ({ ...x, phase: "play", deadline: c.now + TURN_MS }) });
      return t;
    }
    const g = s.game!;
    // The first line of an away turn gets the full time, so a short drop-out costs nothing.
    const quick = g.taken > 0 && ctx.away.has(g.turn);
    t.push({ at: s.deadline! - (quick ? TURN_MS - AWAY_LINE_MS : 0), fire: autoLine });
    return t;
  },

  over: (s) => s.phase === "over",
};
