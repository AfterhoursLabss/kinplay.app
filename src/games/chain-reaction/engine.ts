/**
 * Chain Reaction rules (docs/games/chain-reaction.md). Pure functions, no React: the screens and
 * the online host draw state and call these. Randomness always comes in as an argument.
 */
import type { Level } from "../../lib/levels";

type Rng = () => number;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;

/** Board size by number of players (section 4). */
export const boardFor = (players: number) => (players <= 4 ? { rows: 9, cols: 6 } : players <= 6 ? { rows: 12, cols: 8 } : { rows: 14, cols: 9 });

export interface Board {
  rows: number;
  cols: number;
  /** Seat that owns each cell, or -1 when it is empty. Cells go row by row. */
  owner: number[];
  orbs: number[];
}
export interface GameState extends Board {
  turn: number;
  /** Who has had their first turn. Nobody can be eliminated before it. */
  moved: boolean[];
  /** Players with no orbs left, removed, or not in this round. */
  out: boolean[];
  /** Eliminated players, first one out first. */
  gone: number[];
  winner: number | null;
}

/* ---------- Board ---------- */

const cache = new Map<string, number[][]>();
/** The cells up, down, left and right of every cell. */
export function neighbours({ rows, cols }: Pick<Board, "rows" | "cols">): number[][] {
  const key = `${rows}x${cols}`;
  let all = cache.get(key);
  if (!all) {
    all = Array.from({ length: rows * cols }, (_, i) => {
      const r = Math.floor(i / cols), c = i % cols;
      return [r > 0 ? i - cols : -1, r < rows - 1 ? i + cols : -1, c > 0 ? i - 1 : -1, c < cols - 1 ? i + 1 : -1].filter((n) => n >= 0);
    });
    cache.set(key, all);
  }
  return all;
}
/** Orbs a cell explodes at: 2 in a corner, 3 on an edge, 4 in the middle. */
export const criticalMass = (b: Pick<Board, "rows" | "cols">, cell: number) => neighbours(b)[cell].length;

export function newGame(players: number, first: number, out: boolean[] = Array(players).fill(false)): GameState {
  const { rows, cols } = boardFor(out.filter((o) => !o).length);
  return {
    rows, cols, owner: Array(rows * cols).fill(-1), orbs: Array(rows * cols).fill(0),
    turn: first, moved: out.map(() => false), out, gone: [], winner: null,
  };
}

/** Orbs each player has on the board. */
export function totals(b: Board, players: number): number[] {
  const t = Array<number>(players).fill(0);
  b.owner.forEach((o, i) => { if (o >= 0) t[o] += b.orbs[i]; });
  return t;
}

/* ---------- Playing ---------- */

export const canPlace = (g: GameState, seat: number, cell: number) =>
  g.winner === null && g.turn === seat && !g.out[seat] && Number.isInteger(cell) && cell >= 0 && cell < g.owner.length && (g.owner[cell] === -1 || g.owner[cell] === seat);
export const moves = (g: GameState) => g.owner.flatMap((o, i) => (o === -1 || o === g.turn ? [i] : []));

/** One explosion step: the cells that burst together, and the board afterwards. */
export interface Wave { cells: number[]; owner: number[]; orbs: number[] }

const nextTurn = (out: boolean[], turn: number) => {
  for (let k = 1; k <= out.length; k++) if (!out[(turn + k) % out.length]) return (turn + k) % out.length;
  return turn;
};

/**
 * Places an orb for the player whose turn it is and runs every explosion. `onWave` gets each step,
 * for the animation. Null if the move isn't allowed.
 */
export function play(g: GameState, seat: number, cell: number, onWave?: (w: Wave) => void): GameState | null {
  if (!canPlace(g, seat, cell)) return null;
  const near = neighbours(g);
  const owner = [...g.owner], orbs = [...g.orbs];
  const moved = g.moved.map((m, i) => m || i === seat);
  const count = totals(g, g.out.length);
  owner[cell] = seat;
  orbs[cell]++;
  count[seat]++;
  // Still in: anyone with orbs, and anyone who hasn't had their first turn.
  const alone = () => count.every((n, i) => i === seat || g.out[i] || (moved[i] && n === 0));

  let full = orbs[cell] >= near[cell].length ? [cell] : [];
  let won = alone();
  while (full.length && !won) {
    for (const c of full) {
      orbs[c] -= near[c].length;
      if (orbs[c] === 0) owner[c] = -1;
    }
    const touched = new Set(full);
    for (const c of full) {
      for (const n of near[c]) {
        if (owner[n] !== seat && owner[n] !== -1) { count[owner[n]] -= orbs[n]; count[seat] += orbs[n]; }
        owner[n] = seat;
        orbs[n]++;
        touched.add(n);
      }
    }
    onWave?.({ cells: full, owner: [...owner], orbs: [...orbs] });
    won = alone(); // checked after each step, so the explosions can't go on forever
    full = [...touched].filter((c) => orbs[c] >= near[c].length);
  }

  // Out this turn, ranked in turn order from the mover: the next in turn order places higher.
  const lost: number[] = [];
  for (let k = 1; k < g.out.length; k++) {
    const i = (seat + k) % g.out.length;
    if (!g.out[i] && moved[i] && count[i] === 0) lost.push(i);
  }
  const out = g.out.map((o, i) => o || lost.includes(i));
  return { ...g, owner, orbs, moved, out, gone: [...g.gone, ...lost.reverse()], winner: won ? seat : null, turn: won ? seat : nextTurn(out, seat) };
}

/** Every explosion step of a move, for the animation. */
export function wavesOf(g: GameState, cell: number): Wave[] {
  const waves: Wave[] = [];
  play(g, g.turn, cell, (w) => waves.push(w));
  return waves;
}

/** Takes a player and their orbs off the board. The last one left wins. */
export function removePlayer(g: GameState, seat: number): GameState {
  if (g.winner !== null || g.out[seat]) return g;
  const out = g.out.map((o, i) => o || i === seat);
  const left = out.flatMap((o, i) => (o ? [] : [i]));
  return {
    ...g, out, gone: [...g.gone, seat],
    orbs: g.orbs.map((n, i) => (g.owner[i] === seat ? 0 : n)), owner: g.owner.map((o) => (o === seat ? -1 : o)),
    winner: left.length === 1 ? left[0] : null, turn: left.length === 1 ? left[0] : g.turn === seat ? nextTurn(out, seat) : g.turn,
  };
}

/** Seats from first place to last. */
export const ranking = (g: GameState) => [...(g.winner === null ? [] : [g.winner]), ...[...g.gone].reverse()];

/* ---------- Bot ---------- */

const pick = <T,>(list: T[], rng: Rng) => list[Math.floor(rng() * list.length)];
/** Everything with the highest score. */
function best(cells: number[], score: (cell: number) => number): number[] {
  let top = -Infinity, list: number[] = [];
  for (const c of cells) {
    const s = score(c);
    if (s > top) { top = s; list = [c]; } else if (s === top) list.push(c);
  }
  return list;
}
/** One orb from exploding. */
const loaded = (b: Board, c: number) => b.orbs[c] === criticalMass(b, c) - 1;

/** How strong a position is for a seat: orbs, safe cells, loaded cells and good spots. */
function strength(g: GameState, seat: number): number {
  if (g.winner !== null) return g.winner === seat ? 1e6 : -1e6;
  const near = neighbours(g);
  let score = 0;
  for (let c = 0; c < g.owner.length; c++) {
    const o = g.owner[c];
    if (o === -1) continue;
    const mass = near[c].length;
    const danger = near[c].filter((n) => g.owner[n] !== -1 && g.owner[n] !== o && loaded(g, n)).length;
    const value = g.orbs[c] + (danger ? -(5 - mass) * danger : (4 - mass) + (loaded(g, c) ? 2 : 0));
    score += o === seat ? value : -value;
  }
  return score;
}

/** The cell the bot plays for the player whose turn it is (section 7). */
export function botCell(g: GameState, level: Level, rng: Rng): number {
  const seat = g.turn;
  const cells = moves(g);
  if (level === "Easy") return pick(cells, rng);
  const after = new Map(cells.map((c) => [c, play(g, seat, c)!]));
  const wins = cells.filter((c) => after.get(c)!.winner === seat);
  if (wins.length) return pick(wins, rng);

  if (level === "Hard") {
    return pick(best(cells, (c) => {
      const mine = after.get(c)!;
      return Math.min(...moves(mine).map((r) => strength(play(mine, mine.turn, r)!, seat)));
    }), rng);
  }

  const before = totals(g, g.out.length)[seat];
  const captured = (c: number) => totals(after.get(c)!, g.out.length)[seat] - before - 1;
  const takes = best(cells, captured);
  if (captured(takes[0]) > 0) return pick(takes, rng);
  const near = neighbours(g);
  const safe = cells.filter((c) => !near[c].some((n) => g.owner[n] !== -1 && g.owner[n] !== seat && loaded(g, n)));
  return pick(best(safe.length ? safe : cells, (c) => -near[c].length), rng);
}
