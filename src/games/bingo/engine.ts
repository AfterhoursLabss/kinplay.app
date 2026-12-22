/**
 * Bingo rules (docs/games/bingo.md). Pure functions, no React: the screens and the online host
 * draw state and call these. Randomness always comes in as an argument.
 */
import type { Level } from "../../lib/levels";

/** A player's squares, row by row. 0 = still empty while arranging. */
export type Grid = number[];
type Rng = () => number;

/** Grid size, word and arranging time by number of players (section 3). */
const SETUPS: Record<number, { size: number; word: string; arrangeSec: number }> = {
  2: { size: 5, word: "BINGO", arrangeSec: 60 },
  3: { size: 6, word: "WINNER", arrangeSec: 90 },
  4: { size: 7, word: "VICTORY", arrangeSec: 120 },
  5: { size: 8, word: "CHAMPION", arrangeSec: 150 },
};
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 5;
export const setupFor = (players: number) => SETUPS[Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, players))];
export const wordFor = (size: number) => Object.values(SETUPS).find((s) => s.size === size)!.word;

/* ---------- Arranging ---------- */

export const emptyGrid = (size: number): Grid => Array<number>(size * size).fill(0);
export const isFull = (grid: Grid) => grid.length > 0 && grid.every((n) => n > 0);
/** The number the next tap adds, or null when the grid is full. */
export const nextNumber = (grid: Grid) => (isFull(grid) ? null : Math.max(0, ...grid) + 1);

/** Adds the next number in order to an empty square. */
export function place(grid: Grid, square: number): Grid {
  const n = nextNumber(grid);
  return n === null || grid[square] !== 0 ? grid : grid.map((v, i) => (i === square ? n : v));
}

/** Removes the last number added. */
export function undo(grid: Grid): Grid {
  const last = Math.max(0, ...grid);
  return last ? grid.map((v) => (v === last ? 0 : v)) : grid;
}

/** Fills the empty squares randomly with the numbers not used yet. */
export function fillRest(grid: Grid, rng: Rng): Grid {
  const left = grid.map((_, i) => i + 1).filter((n) => !grid.includes(n));
  for (let i = left.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [left[i], left[j]] = [left[j], left[i]];
  }
  return grid.map((v) => v || left.pop()!);
}
export const randomGrid = (size: number, rng: Rng) => fillRest(emptyGrid(size), rng);

/** A grid sent by a player: the right size, with no wrong or repeated numbers (0 = empty). */
export function validGrid(grid: unknown, size: number): grid is Grid {
  if (!Array.isArray(grid) || grid.length !== size * size) return false;
  const used = grid.filter((n) => n !== 0);
  return used.every((n) => Number.isInteger(n) && n >= 1 && n <= size * size) && new Set(used).size === used.length;
}

/* ---------- Lines and letters ---------- */

/** Every line as square indexes: rows, then columns, then the two diagonals. */
export function linesOf(size: number): number[][] {
  const k = Array.from({ length: size }, (_, i) => i);
  return [
    ...k.map((r) => k.map((c) => r * size + c)),
    ...k.map((c) => k.map((r) => r * size + c)),
    k.map((i) => i * size + i),
    k.map((i) => i * size + size - 1 - i),
  ];
}

/** Completed lines (indexes into `linesOf`). */
export function fullLines(size: number, grid: Grid, struck: ReadonlySet<number>): number[] {
  return linesOf(size).flatMap((line, i) => (line.every((sq) => struck.has(grid[sq])) ? [i] : []));
}

/* ---------- The game ---------- */

export interface GameState {
  size: number;
  grids: Grid[];
  /** Players not in this game (removed, or sitting it out). */
  out: boolean[];
  /** Numbers called so far, and who called each. */
  called: number[];
  callers: number[];
  turn: number;
  /** `call`: `turn` picks a number. `strike`: everyone strikes the last called number. */
  phase: "call" | "strike" | "over";
  /** Who has struck the last called number. */
  struck: boolean[];
  winner: number | null;
}

export function newGame(size: number, grids: Grid[], first: number, out: boolean[] = grids.map(() => false)): GameState {
  return { size, grids, out, called: [], callers: [], turn: first, phase: "call", struck: grids.map(() => false), winner: null };
}

export const allCalled = (g: Pick<GameState, "called" | "size">) => g.called.length >= g.size * g.size;

/** The numbers struck on one player's grid. */
export function struckBy(g: Pick<GameState, "called" | "phase" | "struck">, seat: number): Set<number> {
  const waiting = g.phase !== "call" && g.called.length > 0 && !g.struck[seat];
  return new Set(waiting ? g.called.slice(0, -1) : g.called);
}

/** Letters this player has cut, up to the length of the word. */
export const lettersCut = (g: GameState, seat: number) => Math.min(g.size, fullLines(g.size, g.grids[seat], struckBy(g, seat)).length);
export const canBingo = (g: GameState, seat: number) => g.phase !== "over" && !g.out[seat] && lettersCut(g, seat) >= g.size;

function nextTurn(g: GameState): number {
  for (let k = 1; k <= g.out.length; k++) {
    const seat = (g.turn + k) % g.out.length;
    if (!g.out[seat]) return seat;
  }
  return g.turn;
}

/** Once everyone still playing has struck the number, the next player calls. */
const settle = (g: GameState): GameState =>
  g.phase === "strike" && g.struck.every((s, i) => s || g.out[i]) ? { ...g, phase: "call", turn: nextTurn(g) } : g;

/** The player whose turn it is calls a number, which is struck on their own grid. Null if not allowed. */
export function call(g: GameState, seat: number, n: number): GameState | null {
  if (g.phase !== "call" || g.turn !== seat || g.out[seat]) return null;
  if (!Number.isInteger(n) || n < 1 || n > g.size * g.size || g.called.includes(n)) return null;
  return settle({ ...g, phase: "strike", called: [...g.called, n], callers: [...g.callers, seat], struck: g.struck.map((_, i) => i === seat) });
}

/** A player strikes the called number. No other number can be struck. */
export function strike(g: GameState, seat: number, n: number): GameState | null {
  if (g.phase !== "strike" || g.out[seat] || g.struck[seat] || n !== g.called.at(-1)) return null;
  return settle({ ...g, struck: g.struck.map((s, i) => s || i === seat) });
}

/** Pressing BINGO: wins if all the player's letters are cut. */
export const bingo = (g: GameState, seat: number): GameState | null => (canBingo(g, seat) ? { ...g, phase: "over", winner: seat } : null);

/** Takes a player out. The last one left wins. */
export function removePlayer(g: GameState, seat: number): GameState {
  if (g.phase === "over" || g.out[seat]) return g;
  const out = g.out.map((o, i) => o || i === seat);
  const left = out.flatMap((o, i) => (o ? [] : [i]));
  const next = { ...g, out };
  if (left.length === 1) return { ...next, phase: "over", winner: left[0] };
  if (g.phase === "call") return g.turn === seat ? { ...next, turn: nextTurn(next) } : next;
  return settle(next);
}

/* ---------- Bot ---------- */

/** How long a bot waits before pressing BINGO (section 7). */
export const BOT_BINGO_MS: Record<Level, number> = { Easy: 3000, Medium: 2000, Hard: 1000 };

/** The number a bot calls (section 8). It only looks at its own grid. Null when every number is called. */
export function botNumber(g: GameState, seat: number, level: Level, rng: Rng): number | null {
  const grid = g.grids[seat];
  const struck = new Set(g.called);
  const open = grid.filter((n) => !struck.has(n));
  const pick = <T,>(a: T[]) => a[Math.floor(rng() * a.length)];
  if (!open.length) return null;
  if (level === "Easy") return pick(open);

  const lines = linesOf(g.size)
    .map((line) => line.map((sq) => grid[sq]).filter((n) => !struck.has(n)))
    .filter((missing) => missing.length > 0);
  if (level === "Medium") {
    const fewest = Math.min(...lines.map((m) => m.length));
    return pick(pick(lines.filter((m) => m.length === fewest)));
  }
  // Hard: each line a number is on counts four times as much for every square closer to completion.
  const score = (n: number) => lines.reduce((sum, m) => (m.includes(n) ? sum + 4 ** (g.size - m.length) : sum), 0);
  const best = Math.max(...open.map(score));
  return pick(open.filter((n) => score(n) === best));
}
