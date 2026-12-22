/**
 * Chain Reaction with friends, each on their own phone (docs/games/chain-reaction.md). The lobby
 * fills the room; everyone picks a colour and taps Ready; a random player starts and turns follow
 * the joining order. Each turn has 15 seconds, counted from the end of the explosions. The Medium
 * bot plays for people who drop off for up to 5 of their turns, then they are removed.
 */
import { COLOURS_8, type Colour } from "../../lib/colours";
import type { Ctx, OnlineGame, Timer } from "../../lib/online/types";
import { moveMs } from "./anim";
import { MAX_PLAYERS, MIN_PLAYERS, botCell, newGame, play, removePlayer, type GameState } from "./engine";

export const TURN_MS = 15_000;
/** How long "Asha starts" shows before the first orb. */
export const FIRST_MS = 3000;
export const AWAY_TURNS = 5;
/** Once two people want to play again, the others have this long to join in. */
export const AGAIN_MS = 10_000;

export interface ChainOnline {
  phase: "pick" | "first" | "play" | "over";
  picks: (Colour | null)[];
  ready: boolean[];
  /** Seats that didn't join this round after "Play again". */
  sat: boolean[];
  game: GameState | null;
  /** The latest move, in server time. Phones work the explosions out themselves; `until` is when they end. */
  last: { key: number; from: GameState; cell: number; at: number; until: number } | null;
  deadline: number | null;
  /** Turns played for each seat while that person was away. */
  awayTurns: number[];
  /** Who tapped Play again on the results screen. */
  again: boolean[];
  againAt: number | null;
}

export type ChainMove =
  | { t: "colour"; c: Colour }
  | { t: "ready"; on: boolean }
  /** `key` is the last move the player saw, so a late tap can't land on a changed board. */
  | { t: "place"; cell: number; key: number }
  | { t: "again"; on: boolean };

export interface ChainOpts { players: number }

const keyOf = (s: ChainOnline) => s.last?.key ?? 0;
const busyUntil = (s: ChainOnline) => s.last?.until ?? 0;

/** Picks who starts and shows everyone. */
function begin(s: ChainOnline, sat: boolean[], ctx: Ctx): ChainOnline {
  const playing = sat.flatMap((x, i) => (x ? [] : [i]));
  const first = playing[Math.floor(ctx.rng() * playing.length)];
  return {
    ...s, phase: "first", sat, game: newGame(sat.length, first, sat), last: null, deadline: ctx.now + FIRST_MS,
    awayTurns: sat.map(() => 0), again: sat.map(() => false), againAt: null,
  };
}

function place(s: ChainOnline, cell: number, ctx: Ctx, auto = false): ChainOnline | null {
  const from = s.game!, seat = from.turn;
  let game = play(from, seat, cell);
  if (!game) return null;
  let awayTurns = s.awayTurns;
  if (auto && ctx.away.has(seat)) {
    awayTurns = awayTurns.map((t, i) => (i === seat ? t + 1 : t));
    if (awayTurns[seat] >= AWAY_TURNS) game = removePlayer(game, seat);
  }
  const until = ctx.now + moveMs(from, cell);
  return { ...s, game, awayTurns, last: { key: keyOf(s) + 1, from, cell, at: ctx.now, until }, deadline: game.winner === null ? until + TURN_MS : null };
}

const wantAgain = (s: ChainOnline, ctx: Ctx) => s.again.map((a, i) => a && !ctx.away.has(i));
const count = (a: boolean[]) => a.filter(Boolean).length;
const again = (s: ChainOnline, ctx: Ctx) => {
  const want = wantAgain(s, ctx);
  return count(want) >= MIN_PLAYERS ? begin(s, want.map((w) => !w), ctx) : null;
};
const setAt = <T,>(list: T[], seat: number, v: T) => list.map((x, i) => (i === seat ? v : x));

export const chainOnline: OnlineGame<ChainOnline, ChainMove, ChainOpts, ChainOnline> = {
  id: "chain-reaction",
  minSeats: MIN_PLAYERS,
  maxSeats: MAX_PLAYERS,
  maxBots: 0,
  defaults: { players: 2 },
  shuffleSeats: false, // turns follow the joining order
  rematch: true,

  start(seats) {
    const none = seats.map(() => false);
    return {
      phase: "pick", picks: seats.map(() => null), ready: none, sat: none, game: null, last: null,
      deadline: null, awayTurns: seats.map(() => 0), again: none, againAt: null,
    };
  },

  move(s, seat, m, ctx) {
    if (m.t === "again") return s.phase === "over" ? { ...s, again: setAt(s.again, seat, !!m.on) } : null;
    if (m.t === "colour") {
      if (s.phase !== "pick" || !COLOURS_8.includes(m.c) || s.ready[seat] || s.picks.some((c, i) => i !== seat && c === m.c)) return null;
      return { ...s, picks: setAt<Colour | null>(s.picks, seat, m.c) };
    }
    if (m.t === "ready") {
      if (s.phase !== "pick" || (m.on && !s.picks[seat])) return null;
      const next = { ...s, ready: setAt(s.ready, seat, !!m.on) };
      return next.ready.every(Boolean) ? begin(next, next.sat, ctx) : next;
    }
    if (m.t !== "place" || s.phase !== "play" || s.game!.turn !== seat || m.key !== keyOf(s) || ctx.now < busyUntil(s) - 50) return null;
    return place(s, m.cell, ctx);
  },

  view: (s) => s, // nothing is secret

  timers(s, ctx) {
    const t: Timer<ChainOnline>[] = [];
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
    if (s.phase === "first") t.push({ at: s.deadline!, fire: (x, c) => ({ ...x, phase: "play", deadline: c.now + TURN_MS }) });
    // The result waits for the last explosions.
    else if (s.game!.winner !== null) t.push({ at: busyUntil(s), fire: (x) => ({ ...x, phase: "over", deadline: null }) });
    else t.push({ at: s.deadline!, fire: (x, c) => place(x, botCell(x.game!, "Medium", c.rng), c, true) });
    return t;
  },

  over: (s) => s.phase === "over",
};
