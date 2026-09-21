import { nextRandom } from "../../lib/prng";

export const COLS = 7;
export const ROWS = 6;
export type Player = 1 | 2;
export type Cell = 0 | Player;
/** Flat board, index = row * COLS + col, with row 0 at the BOTTOM (discs fall towards row 0). */
export type Board = readonly Cell[];

export const emptyBoard = (): Board => Array<Cell>(COLS * ROWS).fill(0);
export const other = (p: Player): Player => (p === 1 ? 2 : 1);
export const at = (b: Board, row: number, col: number) => b[row * COLS + col];

export const canDrop = (b: Board, col: number) => col >= 0 && col < COLS && at(b, ROWS - 1, col) === 0;
export const isFull = (b: Board) => b.every((c) => c !== 0);

/** Drop a disc in a column. Returns the new board and the row it landed in, or null if the column is full. */
export function drop(b: Board, col: number, p: Player): { board: Board; row: number } | null {
  if (!canDrop(b, col)) return null;
  let row = 0;
  while (at(b, row, col) !== 0) row++;
  const next = b.slice();
  next[row * COLS + col] = p;
  return { board: next, row };
}

const DIRS: readonly (readonly [number, number])[] = [[0, 1], [1, 0], [1, 1], [1, -1]];

/**
 * If the disc at (row, col) is part of a line of four or more, returns every cell of that line
 * as [row, col] pairs (the longest such line). Otherwise null.
 */
export function winLine(b: Board, row: number, col: number): [number, number][] | null {
  const p = at(b, row, col);
  if (p === 0) return null;
  let best: [number, number][] | null = null;
  for (const [dr, dc] of DIRS) {
    const line: [number, number][] = [[row, col]];
    for (const sign of [1, -1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (r >= 0 && r < ROWS && c >= 0 && c < COLS && at(b, r, c) === p) {
        line.push([r, c]);
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (line.length >= 4 && (!best || line.length > best.length)) best = line;
  }
  return best;
}

// ---------------------------------------------------------------------------
// Computer opponent: negamax with alpha-beta pruning and a window-counting heuristic.
// ---------------------------------------------------------------------------

export type Level = "Easy" | "Medium" | "Hard";
const DEPTH: Record<Level, number> = { Easy: 2, Medium: 4, Hard: 6 };
/** Chance that Easy ignores its analysis and plays a random legal move. */
const BLUNDER: Record<Level, number> = { Easy: 0.3, Medium: 0, Hard: 0 };
const ORDER = [3, 2, 4, 1, 5, 0, 6]; // centre columns first: better pruning and better play
const WIN = 100000;

/** Every window of four cells on the board, as flat indexes. */
const WINDOWS: number[][] = (() => {
  const w: number[][] = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      for (const [dr, dc] of DIRS) {
        const er = r + dr * 3;
        const ec = c + dc * 3;
        if (er < 0 || er >= ROWS || ec < 0 || ec >= COLS) continue;
        w.push([0, 1, 2, 3].map((k) => (r + dr * k) * COLS + (c + dc * k)));
      }
  return w;
})();

/** How good the board looks for `me` (positive = good). */
function evaluate(b: Board, me: Player): number {
  const foe = other(me);
  let score = 0;
  for (let r = 0; r < ROWS; r++) if (at(b, r, 3) === me) score += 3;
  for (const w of WINDOWS) {
    let mine = 0;
    let theirs = 0;
    for (const i of w) {
      if (b[i] === me) mine++;
      else if (b[i] === foe) theirs++;
    }
    if (mine > 0 && theirs > 0) continue; // blocked window
    if (mine === 3) score += 6;
    else if (mine === 2) score += 2;
    if (theirs === 3) score -= 7;
    else if (theirs === 2) score -= 2;
  }
  return score;
}

function negamax(b: Board, me: Player, depth: number, alpha: number, beta: number): number {
  if (isFull(b)) return 0;
  if (depth === 0) return evaluate(b, me);
  let best = -Infinity;
  for (const col of ORDER) {
    const d = drop(b, col, me);
    if (!d) continue;
    // Winning now is the best result; the higher `depth` is, the sooner the win.
    if (winLine(d.board, d.row, col)) return WIN + depth;
    const score = -negamax(d.board, other(me), depth - 1, -beta, -alpha);
    if (score > best) best = score;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

/** Score every column for `me` (null = column full). */
export function scoreMoves(b: Board, me: Player, depth: number): (number | null)[] {
  return Array.from({ length: COLS }, (_, col) => {
    const d = drop(b, col, me);
    if (!d) return null;
    if (winLine(d.board, d.row, col)) return WIN + depth;
    return -negamax(d.board, other(me), depth - 1, -Infinity, Infinity);
  });
}

/** Pick a column for the computer. Returns the column and the advanced random seed. */
export function chooseMove(b: Board, me: Player, level: Level, seed: number): { col: number; seed: number } {
  const legal = ORDER.filter((c) => canDrop(b, c));
  if (legal.length === 0) throw new Error("No legal move");
  let [r, s] = nextRandom(seed);
  if (r < BLUNDER[level]) {
    // A deliberate slip: any legal column, so Easy can be beaten.
    const [r2, s2] = nextRandom(s);
    return { col: legal[Math.floor(r2 * legal.length)], seed: s2 };
  }
  const scores = scoreMoves(b, me, DEPTH[level]);
  const top = Math.max(...scores.map((x) => (x === null ? -Infinity : x)));
  const best = legal.filter((c) => scores[c] === top);
  [r, s] = nextRandom(s);
  return { col: best[Math.floor(r * best.length)], seed: s };
}
