/**
 * UNO with friends, each on their own phone (docs/games/uno.md). The lobby fills the room and
 * everyone gets ready; a random player starts and turns follow the joining order. Each turn has 15
 * seconds. The Medium bot plays for people who drop off for up to 5 of their turns, then they are
 * removed. Hands never leave the host except to their owner.
 */
import type { Ctx, OnlineGame, Timer } from "../../lib/online/types";
import { botTurn } from "./bot";
import type { Card, Suit } from "./cards";
import { MAX_PLAYERS, MIN_PLAYERS, callUno, catchPlayer, draw, inPlay, keep, newGame, play, publicView, removePlayer, type GameState, type TableState } from "./engine";

export const TURN_MS = 15_000;
/** How long "Asha starts" shows before the first turn. */
export const FIRST_MS = 3000;
export const AWAY_TURNS = 5;
/** Once two people want to play again, the others have this long to join in. */
export const AGAIN_MS = 10_000;

export interface UnoOnline {
  phase: "first" | "play" | "over";
  /** Goes up with each "Play again". */
  round: number;
  game: GameState;
  deadline: number | null;
  /** Turns played for each seat while that person was away. */
  awayTurns: number[];
  /** Who tapped Play again on the results screen. */
  again: boolean[];
  againAt: number | null;
}
/** What everyone sees: how many cards people hold, never which. */
export interface UnoView extends Pick<UnoOnline, "phase" | "round" | "deadline" | "again" | "againAt"> { table: TableState }
export interface UnoSecret { round: number; hand: Card[]; drawn: Card | null }

/** `turn` is the turn the tap was made in, so a late tap can't count for the next one. */
export type UnoMove =
  | { t: "play"; card: Card; suit: Suit | null; turn: number }
  | { t: "draw"; turn: number }
  | { t: "keep"; turn: number }
  | { t: "uno" }
  | { t: "catch"; seat: number }
  | { t: "again"; on: boolean };

export interface UnoOpts { players: number }

function deal(sat: boolean[], round: number, ctx: Ctx): UnoOnline {
  const none = sat.map(() => false);
  return { phase: "first", round, game: newGame(sat, ctx.rng), deadline: ctx.now + FIRST_MS, awayTurns: sat.map(() => 0), again: none, againAt: null };
}

/** After any change: the clock restarts only for a new turn. */
function after(s: UnoOnline, game: GameState, ctx: Ctx): UnoOnline {
  if (game.over) return { ...s, game, phase: "over", deadline: null };
  return { ...s, game, deadline: game.turns === s.game.turns ? s.deadline : ctx.now + TURN_MS };
}

/** Time is up: play the turn with the Medium logic. */
function autoTurn(s: UnoOnline, ctx: Ctx): UnoOnline | null {
  if (s.game.over) return null;
  const seat = s.game.turn;
  let game = botTurn(s.game, "Medium", ctx.rng);
  let awayTurns = s.awayTurns;
  if (ctx.away.has(seat)) {
    awayTurns = awayTurns.map((t, i) => (i === seat ? t + 1 : t));
    if (awayTurns[seat] >= AWAY_TURNS) game = removePlayer(game, seat, ctx.rng);
  }
  return after({ ...s, awayTurns }, game, ctx);
}

const wantAgain = (s: UnoOnline, ctx: Ctx) => s.again.map((a, i) => a && !ctx.away.has(i));
const count = (a: boolean[]) => a.filter(Boolean).length;
const again = (s: UnoOnline, ctx: Ctx) => {
  const want = wantAgain(s, ctx);
  return count(want) >= MIN_PLAYERS ? deal(want.map((w) => !w), s.round + 1, ctx) : null;
};

export const unoOnline: OnlineGame<UnoOnline, UnoMove, UnoOpts, UnoView, UnoSecret> = {
  id: "uno",
  minSeats: MIN_PLAYERS,
  maxSeats: MAX_PLAYERS,
  maxBots: 0,
  defaults: { players: 4 },
  shuffleSeats: false, // turns follow the joining order
  rematch: true,

  start: (seats, _opts, ctx) => deal(seats.map(() => false), 1, ctx),

  move(s, seat, m, ctx) {
    if (m.t === "again") return s.phase === "over" ? { ...s, again: s.again.map((a, i) => (i === seat ? !!m.on : a)) } : null;
    if (s.phase !== "play") return null;
    const g = s.game;
    if ("turn" in m && m.turn !== g.turns) return null;
    const next = m.t === "play" ? play(g, seat, m.card, m.suit)
      : m.t === "draw" ? draw(g, seat, ctx.rng)
      : m.t === "keep" ? keep(g, seat)
      : m.t === "uno" ? callUno(g, seat)
      : m.t === "catch" ? catchPlayer(g, seat, m.seat, ctx.rng) : null;
    return next && after(s, next, ctx);
  },

  view: (s) => ({ phase: s.phase, round: s.round, deadline: s.deadline, again: s.again, againAt: s.againAt, table: publicView(s.game) }),

  secret: (s, seat) => ({ round: s.round, hand: s.game.hands[seat], drawn: s.game.turn === seat ? s.game.drawn : null }),

  timers(s, ctx) {
    const t: Timer<UnoOnline>[] = [];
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
    if (s.awayTurns.some((n, i) => n > 0 && !ctx.away.has(i) && inPlay(s.game, i))) {
      t.push({ at: ctx.now, fire: (x, c) => ({ ...x, awayTurns: x.awayTurns.map((n, i) => (c.away.has(i) ? n : 0)) }) });
    }
    if (s.phase === "first") {
      t.push({ at: s.deadline!, fire: (x, c) => ({ ...x, phase: "play", deadline: c.now + TURN_MS }) });
      return t;
    }
    // The game calls UNO for someone who dropped off.
    const late = s.game.catchable;
    if (late !== null && ctx.away.has(late)) t.push({ at: ctx.now, fire: (x, c) => { const g = callUno(x.game, late); return g && after(x, g, c); } });
    t.push({ at: s.deadline!, fire: autoTurn });
    return t;
  },

  over: (s) => s.phase === "over",
};
