import { nextRandom } from "../../lib/prng";

export type Mark = "X" | "O";
export type Cell = Mark | null;
/** Nine cells, row by row: 0 1 2 / 3 4 5 / 6 7 8. */
export type Board = readonly Cell[];
export type Level = "Easy" | "Medium" | "Hard";

export const LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6], // diagonals
];

export const emptyBoard = (): Board => Array<Cell>(9).fill(null);
export const other = (m: Mark): Mark => (m === "X" ? "O" : "X");
export const emptyCells = (b: Board) => b.flatMap((c, i) => (c === null ? [i] : []));
export const isFull = (b: Board) => b.every((c) => c !== null);

/** The winning mark and the three cells of its line, or null. */
export function winner(b: Board): { mark: Mark; line: readonly [number, number, number] } | null {
  for (const line of LINES) {
    const [a, c, d] = line;
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return { mark: b[a] as Mark, line };
  }
  return null;
}

/** Place a mark. Returns the new board, or null if the cell is taken or out of range. */
export function play(b: Board, i: number, m: Mark): Board | null {
  if (!Number.isInteger(i) || i < 0 || i > 8 || b[i] !== null) return null;
  const next = b.slice();
  next[i] = m;
  return next;
}

/** The mark whose turn it is (X always goes first). */
export function turnOf(b: Board): Mark {
  const x = b.filter((c) => c === "X").length;
  const o = b.filter((c) => c === "O").length;
  return x === o ? "X" : "O";
}

// ---------------------------------------------------------------------------
// Computer: full minimax (the game is tiny), so "Hard" can never lose.
// ---------------------------------------------------------------------------

/** Value of the position for `me` with `turn` to move: +10 win, -10 loss, 0 draw; faster wins score higher. */
function minimax(b: Board, turn: Mark, me: Mark, depth: number): number {
  const w = winner(b);
  if (w) return w.mark === me ? 10 - depth : depth - 10;
  if (isFull(b)) return 0;
  let best = turn === me ? -Infinity : Infinity;
  for (const i of emptyCells(b)) {
    const v = minimax(play(b, i, turn)!, other(turn), me, depth + 1);
    best = turn === me ? Math.max(best, v) : Math.min(best, v);
  }
  return best;
}

/** Every cell that leads to the best possible result for `me` (whose turn it is). */
export function bestMoves(b: Board, me: Mark): number[] {
  const scored = emptyCells(b).map((i) => ({ i, v: minimax(play(b, i, me)!, other(me), me, 1) }));
  const top = Math.max(...scored.map((s) => s.v));
  return scored.filter((s) => s.v === top).map((s) => s.i);
}

/** A cell where `m` would win immediately, or -1. */
const winningCell = (b: Board, m: Mark) => emptyCells(b).find((i) => winner(play(b, i, m)!)?.mark === m) ?? -1;

/**
 * Choose the computer's move.
 * - Easy: mostly random, so it can be beaten easily.
 * - Medium: takes a win, blocks a loss, otherwise random (fork tricks beat it).
 * - Hard: perfect play; it never loses, and picks randomly among equally good moves for variety.
 */
export function chooseMove(b: Board, me: Mark, level: Level, seed: number): { cell: number; seed: number } {
  const free = emptyCells(b);
  if (free.length === 0) throw new Error("No legal move");
  const [r, s1] = nextRandom(seed);
  const [r2, s2] = nextRandom(s1);
  const pick = (cells: number[]) => cells[Math.floor(r2 * cells.length)];
  if (level === "Hard") return { cell: pick(bestMoves(b, me)), seed: s2 };
  if (level === "Easy") return { cell: r < 0.25 ? pick(bestMoves(b, me)) : pick(free), seed: s2 };
  const win = winningCell(b, me);
  if (win >= 0) return { cell: win, seed: s2 };
  const block = winningCell(b, other(me));
  if (block >= 0) return { cell: block, seed: s2 };
  return { cell: pick(free), seed: s2 };
}
