/** Tile Tumble for 2-4 players on their own phones. The layout stays on the host; phones see only face-up tiles. */
import type { Ctx, OnlineGame, Timer } from "../../lib/online/types";

export const SIZES = { Easy: 6, Medium: 8, Hard: 10 } as const;
export type SizeName = keyof typeof SIZES;
export const TURN_MS = 30_000;
export const AWAY_TURN_MS = 6_000;
const MATCH_MS = 650;
const MISS_MS = 1_200;
export const BOT_NAMES = ["Memo", "Blink", "Echo", "Pixel", "Nova"];

export interface TileState {
  /** Face index of every tile. Host only. */
  layout: number[];
  matched: boolean[];
  /** Tiles face up right now (0-2). */
  up: number[];
  turn: number;
  scores: number[];
  moves: number;
  /** For computer seats: the chance they remember a tile they have seen. */
  bots: (number | null)[];
  /** Tiles that have been face up at some point (everyone saw them). */
  seen: boolean[];
  resolveAt: number | null;
  deadline: number | null;
  key: number;
  /** Last pair result, for sounds. */
  last: { seat: number; match: boolean; key: number } | null;
}
export interface TileView extends Omit<TileState, "layout" | "bots"> { faces: (number | null)[]; bots: boolean[] }
export type TileMove = { t: "flip"; i: number; key: number };
export interface TileOpts { size: SizeName }

const done = (s: TileState) => s.matched.every(Boolean);

function withDeadline(s: TileState, ctx: Ctx): TileState {
  const person = !done(s) && s.resolveAt === null && s.bots[s.turn] === null;
  return { ...s, deadline: person ? ctx.now + (ctx.away.has(s.turn) ? AWAY_TURN_MS : TURN_MS) : null };
}

function flip(s: TileState, i: number, ctx: Ctx): TileState | null {
  if (s.resolveAt !== null || s.up.length >= 2 || s.matched[i] || s.up.includes(i) || i < 0 || i >= s.layout.length) return null;
  const up = [...s.up, i];
  const seen = s.seen.map((v, k) => v || k === i);
  if (up.length < 2) return withDeadline({ ...s, up, seen, key: s.key + 1 }, ctx);
  const match = s.layout[up[0]] === s.layout[up[1]];
  return { ...s, up, seen, moves: s.moves + 1, key: s.key + 1, deadline: null, resolveAt: ctx.now + (match ? MATCH_MS : MISS_MS) };
}

function resolve(s: TileState, ctx: Ctx): TileState | null {
  if (s.resolveAt === null || s.up.length !== 2) return null;
  const [a, b] = s.up;
  const match = s.layout[a] === s.layout[b];
  const last = { seat: s.turn, match, key: s.key + 1 };
  if (match) {
    const matched = s.matched.map((v, k) => v || k === a || k === b);
    return withDeadline({ ...s, matched, up: [], scores: s.scores.map((v, k) => (k === s.turn ? v + 1 : v)), resolveAt: null, last, key: s.key + 1 }, ctx);
  }
  return withDeadline({ ...s, up: [], turn: (s.turn + 1) % s.scores.length, resolveAt: null, last, key: s.key + 1 }, ctx);
}

/** A computer player's flip: use what it remembers (imperfectly), otherwise try an unseen tile. */
function botFlip(s: TileState, memory: number, rng: () => number): number {
  const open = s.layout.map((_, i) => i).filter((i) => !s.matched[i] && !s.up.includes(i));
  const known = open.filter((i) => s.seen[i] && rng() < memory);
  const unseen = open.filter((i) => !s.seen[i]);
  const pick = (list: number[]) => list[Math.floor(rng() * list.length)];
  if (s.up.length === 1) {
    const mate = known.find((i) => s.layout[i] === s.layout[s.up[0]]);
    if (mate !== undefined) return mate;
    return pick(unseen.length ? unseen : open);
  }
  // A remembered pair: go for it.
  for (const i of known) {
    const j = known.find((k) => k !== i && s.layout[k] === s.layout[i]);
    if (j !== undefined) return i;
  }
  return pick(unseen.length ? unseen : open);
}

export const tileOnline: OnlineGame<TileState, TileMove, TileOpts, TileView> = {
  id: "tile-tumble",
  minSeats: 2,
  maxSeats: 4,
  maxBots: 3,
  defaults: { size: "Medium" },

  start(seats, opts, ctx) {
    const pairs = SIZES[opts.size] ?? SIZES.Medium;
    const layout = Array.from({ length: pairs * 2 }, (_, k) => Math.floor(k / 2));
    for (let i = layout.length - 1; i > 0; i--) {
      const j = Math.floor(ctx.rng() * (i + 1));
      [layout[i], layout[j]] = [layout[j], layout[i]];
    }
    const n = layout.length;
    return withDeadline({
      layout, matched: Array(n).fill(false), up: [], turn: 0, scores: seats.map(() => 0), moves: 0,
      bots: seats.map((x) => (x.uid ? null : 0.55 + ctx.rng() * 0.3)), seen: Array(n).fill(false),
      resolveAt: null, deadline: null, key: 0, last: null,
    }, ctx);
  },

  move(s, seat, m, ctx) {
    if (done(s) || s.turn !== seat || m.key !== s.key) return null;
    return flip(s, m.i, ctx);
  },

  view(s) {
    const { layout, bots, ...rest } = s;
    return { ...rest, bots: bots.map((b) => b !== null), faces: layout.map((f, i) => (s.matched[i] || s.up.includes(i) ? f : null)) };
  },

  timers(s, ctx) {
    if (s.resolveAt !== null) return [{ at: s.resolveAt, fire: resolve }];
    if (done(s)) return [];
    const t: Timer<TileState>[] = [];
    const memory = s.bots[s.turn];
    if (memory !== null) {
      const i = botFlip(s, memory, ctx.rng);
      t.push({ at: ctx.now + 600 + ctx.rng() * 700, fire: (st, c) => flip(st, i, c) });
    } else if (s.deadline) {
      // Out of time: flip a random tile for them.
      t.push({ at: s.deadline, fire: (st, c) => { const open = st.layout.map((_, i) => i).filter((i) => !st.matched[i] && !st.up.includes(i)); return flip(st, open[Math.floor(c.rng() * open.length)], c); } });
    }
    return t;
  },

  over: (s) => done(s) && s.resolveAt === null,
};
