/**
 * Bingo with friends, each on their own phone (docs/games/bingo.md). The lobby fills the room; then
 * everyone arranges a grid against the clock, a random player starts, and turns follow the joining
 * order. The host's phone plays for people who drop off for up to 5 of their turns. Grids never
 * leave the host except to their owner.
 */
import type { Ctx, OnlineGame, Timer } from "../../lib/online/types";
import {
  MAX_PLAYERS, MIN_PLAYERS, allCalled, bingo, botNumber, call, canBingo, emptyGrid, fillRest, isFull, lettersCut, newGame, removePlayer,
  setupFor, strike, validGrid, type GameState, type Grid,
} from "./engine";

export const CALL_MS = 15_000;
export const STRIKE_MS = 10_000;
/** How long "Asha starts" shows before the first call. */
export const FIRST_MS = 3000;
export const AWAY_TURNS = 5;
/** A disconnected player with every letter cut wins after this, unless someone presses first. */
export const AWAY_BINGO_MS = 10_000;
/** Once two people want to play again, the others have this long to join in. */
export const AGAIN_MS = 10_000;
/** Time for unfinished grids to arrive after the arranging clock runs out. */
const GRACE_MS = 1500;
const AWAY_STRIKE_MS = 1000;
/** Presses this close together are compared by when they were made, so the host's phone has no head start. */
const PRESS_MS = 400;
const MAX_LAG_MS = 1500;

interface Press { seat: number; at: number }

export interface BingoOnline {
  phase: "arrange" | "first" | "play" | "over";
  /** Goes up with each "Play again", so phones start a fresh grid. */
  round: number;
  size: number;
  /** Null until that player is ready. */
  grids: (Grid | null)[];
  /** Seats not playing this round: sat it out, or removed. */
  out: boolean[];
  game: GameState | null;
  /** When the current step (arranging, calling, striking) times out. */
  deadline: number | null;
  /** Turns played for each seat while that person was away. */
  awayTurns: number[];
  /** When the 10 second wait started for a disconnected player with every letter cut. */
  awayBingo: (number | null)[];
  presses: Press[];
  pressedAt: number | null;
  /** Who tapped Play again on the results screen. */
  again: boolean[];
  againAt: number | null;
}

/** What everyone sees: no grids, and no hint that someone has completed their word. */
export interface BingoView {
  phase: BingoOnline["phase"];
  round: number;
  size: number;
  ready: boolean[];
  out: boolean[];
  game: Omit<GameState, "grids" | "size" | "out"> | null;
  deadline: number | null;
  again: boolean[];
  againAt: number | null;
  /** Letters each player had cut, once the game is over. */
  cut: number[] | null;
}
export interface BingoSecret { round: number; grid: Grid | null }

export type BingoMove =
  | { t: "ready"; grid: Grid }
  | { t: "call"; n: number }
  | { t: "strike"; n: number }
  | { t: "bingo"; at: number }
  | { t: "again"; on: boolean };

export interface BingoOpts { players: number }

function arrange(out: boolean[], round: number, ctx: Ctx): BingoOnline {
  const { size, arrangeSec } = setupFor(out.filter((o) => !o).length);
  return {
    phase: "arrange", round, size, out, grids: out.map(() => null), game: null, deadline: ctx.now + arrangeSec * 1000,
    awayTurns: out.map(() => 0), awayBingo: out.map(() => null), presses: [], pressedAt: null, again: out.map(() => false), againAt: null,
  };
}

/** All grids are in: pick who starts and show everyone. */
function begin(s: BingoOnline, ctx: Ctx): BingoOnline {
  const playing = s.out.flatMap((o, i) => (o ? [] : [i]));
  const first = playing[Math.floor(ctx.rng() * playing.length)];
  const grids = s.grids.map((g) => g ?? emptyGrid(s.size));
  return { ...s, phase: "first", game: newGame(s.size, grids, first, s.out), deadline: ctx.now + FIRST_MS };
}

const ended = (s: BingoOnline, game: GameState): BingoOnline => ({ ...s, game, out: game.out, phase: "over", deadline: null });

/** After any change to the game: finish it, remove someone away too long, and restart the clock for a new step. */
function after(s: BingoOnline, game: GameState, ctx: Ctx): BingoOnline {
  const prev = s.game!;
  let g = game;
  if (g.phase === "call" && prev.phase === "strike") {
    // A turn just ended. The caller goes after the 5th turn played for them, unless they are about to win.
    const caller = prev.callers.at(-1)!;
    if (ctx.away.has(caller) && s.awayTurns[caller] >= AWAY_TURNS && !canBingo(g, caller)) g = removePlayer(g, caller);
  }
  if (g.phase === "over") return ended(s, g);
  const sameStep = g.phase === prev.phase && g.called.length === prev.called.length;
  const deadline = sameStep ? s.deadline : allCalled(g) && g.phase === "call" ? null : ctx.now + (g.phase === "call" ? CALL_MS : STRIKE_MS);
  return { ...s, game: g, out: g.out, deadline };
}

/** Time is up, or the player is away: call with the Medium logic. */
function autoCall(s: BingoOnline, ctx: Ctx): BingoOnline | null {
  const g = s.game!;
  if (g.phase !== "call") return null;
  const n = botNumber(g, g.turn, "Medium", ctx.rng);
  if (n === null) return null;
  const awayTurns = ctx.away.has(g.turn) ? s.awayTurns.map((t, i) => (i === g.turn ? t + 1 : t)) : s.awayTurns;
  return after({ ...s, awayTurns }, call(g, g.turn, n)!, ctx);
}

function autoStrike(s: BingoOnline, ctx: Ctx, seats: (seat: number) => boolean): BingoOnline | null {
  let g = s.game!;
  if (g.phase !== "strike") return null;
  const n = g.called.at(-1)!;
  for (let i = 0; i < g.out.length; i++) if (seats(i)) g = strike(g, i, n) ?? g;
  return g === s.game ? null : after(s, g, ctx);
}

/** The earliest press wins; an exact tie goes to the earlier player in turn order. */
function decide(s: BingoOnline): BingoOnline | null {
  const best = [...s.presses].filter((p) => canBingo(s.game!, p.seat)).sort((a, b) => a.at - b.at || a.seat - b.seat)[0];
  return best ? ended(s, bingo(s.game!, best.seat)!) : null;
}

const wantAgain = (s: BingoOnline, ctx: Ctx) => s.again.map((a, i) => a && !ctx.away.has(i));
const count = (a: boolean[]) => a.filter(Boolean).length;
const again = (s: BingoOnline, ctx: Ctx) => {
  const want = wantAgain(s, ctx);
  return count(want) >= MIN_PLAYERS ? arrange(want.map((w) => !w), s.round + 1, ctx) : null;
};

export const bingoOnline: OnlineGame<BingoOnline, BingoMove, BingoOpts, BingoView, BingoSecret> = {
  id: "bingo",
  minSeats: MIN_PLAYERS,
  maxSeats: MAX_PLAYERS,
  maxBots: 0,
  defaults: { players: 4 },
  shuffleSeats: false, // turns follow the joining order
  rematch: true,

  start: (seats, _opts, ctx) => arrange(seats.map(() => false), 1, ctx),

  move(s, seat, m, ctx) {
    if (m.t === "again") return s.phase === "over" ? { ...s, again: s.again.map((a, i) => (i === seat ? !!m.on : a)) } : null;
    if (s.out[seat]) return null;
    if (m.t === "ready") {
      if (s.phase !== "arrange" || s.grids[seat] || !validGrid(m.grid, s.size)) return null;
      // A grid with gaps only counts when the time is up; the rest is filled in.
      if (!isFull(m.grid) && ctx.now < s.deadline! - 1000) return null;
      const next = { ...s, grids: s.grids.map((g, i) => (i === seat ? fillRest(m.grid, ctx.rng) : g)) };
      return next.grids.every((g, i) => g || s.out[i]) ? begin(next, ctx) : next;
    }
    if (s.phase !== "play") return null;
    const g = s.game!;
    if (m.t === "bingo") {
      if (!canBingo(g, seat) || s.presses.some((p) => p.seat === seat)) return null;
      const at = Number.isFinite(m.at) ? Math.min(ctx.now, Math.max(ctx.now - MAX_LAG_MS, m.at)) : ctx.now;
      return { ...s, presses: [...s.presses, { seat, at }], pressedAt: s.pressedAt ?? ctx.now };
    }
    const next = m.t === "call" ? call(g, seat, m.n) : m.t === "strike" ? strike(g, seat, m.n) : null;
    return next && after(s, next, ctx);
  },

  view(s) {
    const g = s.game;
    return {
      phase: s.phase, round: s.round, size: s.size, out: s.out, deadline: s.deadline, ready: s.grids.map(Boolean), again: s.again, againAt: s.againAt,
      game: g && { called: g.called, callers: g.callers, turn: g.turn, phase: g.phase, struck: g.struck, winner: g.winner },
      cut: s.phase === "over" && g ? g.grids.map((_, i) => lettersCut(g, i)) : null,
    };
  },

  secret: (s, seat) => ({ round: s.round, grid: s.grids[seat] }),

  timers(s, ctx) {
    const t: Timer<BingoOnline>[] = [];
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
    if (s.phase === "arrange") {
      t.push({ at: s.deadline! + GRACE_MS, fire: (x, c) => begin({ ...x, grids: x.grids.map((g, i) => (x.out[i] ? null : g ?? fillRest(emptyGrid(x.size), c.rng))) }, c) });
      return t;
    }
    if (s.phase === "first") {
      t.push({ at: s.deadline!, fire: (x, c) => ({ ...x, phase: "play", deadline: c.now + CALL_MS }) });
      return t;
    }

    const g = s.game!;
    if (s.pressedAt !== null) t.push({ at: s.pressedAt + PRESS_MS, fire: decide });

    // Disconnected with every letter cut: start or stop their 10 second wait.
    const waits = s.awayBingo.map((at, i) => (ctx.away.has(i) && canBingo(g, i) ? at ?? ctx.now : null));
    if (waits.some((w, i) => (w === null) !== (s.awayBingo[i] === null))) t.push({ at: ctx.now, fire: (x) => ({ ...x, awayBingo: waits }) });
    waits.forEach((at, seat) => {
      if (at !== null) t.push({ at: at + AWAY_BINGO_MS, fire: (x) => { if (x.presses.length) return null; const won = bingo(x.game!, seat); return won && ended(x, won); } });
    });

    if (g.phase === "strike") {
      if (g.struck.some((done, i) => !done && !g.out[i] && ctx.away.has(i))) {
        // Counted back from the deadline, so other people's strikes don't push it later.
        t.push({ at: (s.deadline ?? ctx.now) - STRIKE_MS + AWAY_STRIKE_MS, fire: (x, c) => autoStrike(x, c, (i) => c.away.has(i)) });
      }
      t.push({ at: s.deadline ?? ctx.now, fire: (x, c) => autoStrike(x, c, () => true) });
    } else if (s.deadline) t.push({ at: s.deadline, fire: autoCall });
    return t;
  },

  over: (s) => s.phase === "over",
};
