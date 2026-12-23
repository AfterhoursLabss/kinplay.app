import { nextRandom } from "../../lib/prng";

/** Block Puzzle rules. Pure functions, no React. See docs/games/block-puzzle.md. */
export const SIZE = 8;
export type Colour = 1 | 2 | 3 | 4 | 5;
export interface Piece { cells: readonly (readonly [row: number, col: number])[]; rows: number; cols: number; colour: Colour; name: string }

/** "X" is a square. Every direction of a shape is its own piece. */
const draw = (name: string, colour: Colour, ...pictures: string[]): Piece[] => pictures.map((p) => {
  const lines = p.split("/");
  return { name, colour, rows: lines.length, cols: lines[0].length, cells: lines.flatMap((l, r) => [...l].flatMap((c, i) => (c === "X" ? [[r, i] as const] : []))) };
});
export const PIECES: readonly Piece[] = [
  ...draw("Single square", 4, "X"),
  ...draw("Line of 2", 3, "XX", "X/X"), ...draw("Line of 3", 3, "XXX", "X/X/X"), ...draw("Line of 4", 3, "XXXX", "X/X/X/X"), ...draw("Line of 5", 3, "XXXXX", "X/X/X/X/X"),
  ...draw("Square", 1, "XX/XX", "XXX/XXX/XXX"), ...draw("Rectangle", 1, "XXX/XXX", "XX/XX/XX"),
  ...draw("Small L", 2, "X./XX", ".X/XX", "XX/X.", "XX/.X"), ...draw("Large L", 2, "X../X../XXX", "..X/..X/XXX", "XXX/X../X..", "XXX/..X/..X"),
  ...draw("T shape", 5, "XXX/.X.", ".X./XXX", "X./XX/X.", ".X/XX/.X"),
  ...draw("S shape", 4, ".XX/XX.", "X./XX/.X"), ...draw("Z shape", 4, "XX./.XX", ".X/XX/X."),
];

export interface Game {
  /** 64 squares, row by row. 0 is empty, else the colour. */
  board: number[];
  /** Piece numbers, or null once placed. */
  tray: (number | null)[];
  score: number;
  /** How many moves in a row have cleared a line. */
  combo: number;
  seed: number;
  /** Moves made, so the screen can tell one from the next. */
  moves: number;
  over: boolean;
  last: { cells: number[]; cleared: number[]; lines: number; points: number } | null;
}

export const fits = (board: readonly number[], piece: Piece, row: number, col: number) =>
  piece.cells.every(([r, c]) => row + r >= 0 && row + r < SIZE && col + c >= 0 && col + c < SIZE && !board[(row + r) * SIZE + col + c]);

export function fitsSomewhere(board: readonly number[], piece: Piece) {
  for (let r = 0; r <= SIZE - piece.rows; r++) for (let c = 0; c <= SIZE - piece.cols; c++) if (fits(board, piece, r, c)) return true;
  return false;
}

/** Three random pieces, of which at least one fits. */
export function deal(board: readonly number[], seed: number): { tray: number[]; seed: number } {
  const rnd = (n: number) => { const [v, s] = nextRandom(seed); seed = s; return Math.floor(v * n); };
  const tray = [rnd(PIECES.length), rnd(PIECES.length), rnd(PIECES.length)];
  if (!tray.some((p) => fitsSomewhere(board, PIECES[p]))) {
    const ok = PIECES.flatMap((p, i) => (fitsSomewhere(board, p) ? [i] : []));
    tray[rnd(3)] = ok[rnd(ok.length)];
  }
  return { tray, seed };
}

export function newGame(seed: number): Game {
  const board = Array<number>(SIZE * SIZE).fill(0);
  return { board, ...deal(board, seed), score: 0, combo: 0, moves: 0, over: false, last: null };
}

/** The full rows and columns of a board, each as its eight squares. */
export function fullLines(board: readonly number[]): number[][] {
  const at = Array.from({ length: SIZE }, (_, i) => i);
  return [...at.map((r) => at.map((c) => r * SIZE + c)), ...at.map((c) => at.map((r) => r * SIZE + c))].filter((l) => l.every((i) => board[i]));
}

/** Points for a move: squares placed, lines cleared at once, and which clearing move in a row this is (1 = first). */
export const points = (squares: number, lines: number, combo: number) =>
  squares + (lines ? lines * 10 + (lines - 1) * 10 + (combo - 1) * 5 : 0);

/** Puts a piece on the board. Returns the same game if it can't go there. */
export function place(g: Game, slot: number, row: number, col: number): Game {
  const id = g.tray[slot];
  if (g.over || id === null || id === undefined || !fits(g.board, PIECES[id], row, col)) return g;
  const piece = PIECES[id], cells = piece.cells.map(([r, c]) => (row + r) * SIZE + col + c);
  let board = g.board.map((v, i) => (cells.includes(i) ? piece.colour : v));
  const lines = fullLines(board), cleared = [...new Set(lines.flat())];
  board = board.map((v, i) => (cleared.includes(i) ? 0 : v));
  const combo = lines.length ? g.combo + 1 : 0, won = points(cells.length, lines.length, combo);
  let tray = g.tray.map((p, i) => (i === slot ? null : p)), seed = g.seed;
  if (tray.every((p) => p === null)) ({ tray, seed } = deal(board, seed));
  const over = !tray.some((p) => p !== null && fitsSomewhere(board, PIECES[p]));
  return { board, tray, seed, combo, over, score: g.score + won, moves: g.moves + 1, last: { cells, cleared, lines: lines.length, points: won } };
}

/** The place nearest to where the piece is held, if one within about a square fits. Positions are in squares. */
export function snap(board: readonly number[], piece: Piece, row: number, col: number): [number, number] | null {
  let best: [number, number] | null = null, near = 1;
  for (let r = Math.floor(row); r <= Math.ceil(row); r++) for (let c = Math.floor(col); c <= Math.ceil(col); c++) {
    const d = Math.hypot(r - row, c - col);
    if (d < near && fits(board, piece, r, c)) { best = [r, c]; near = d; }
  }
  return best;
}

/** Accepts a saved game only if it is complete and unfinished. */
export function checkSaved(data: unknown): Game | null {
  const g = data as Game;
  const ok = g && !g.over && Array.isArray(g.board) && g.board.length === SIZE * SIZE && g.board.every((v) => Number.isInteger(v) && v >= 0 && v <= 5)
    && Array.isArray(g.tray) && g.tray.length === 3 && g.tray.every((p) => p === null || !!PIECES[p]) && g.tray.some((p) => p !== null)
    && [g.score, g.combo, g.seed, g.moves].every(Number.isFinite);
  return ok ? { ...g, last: null } : null;
}
