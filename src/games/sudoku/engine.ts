import type { Level } from "../../lib/levels";
import { nextRandom } from "../../lib/prng";
import { PUZZLES } from "./puzzles";
import { PEERS, solve } from "./solver";

/** Sudoku rules. Pure functions, no React. See docs/games/sudoku.md. */
export const MAX_MISTAKES = 3;
export const MAX_HINTS = 3;
const UNDO_LIMIT = 200;

/** What a cell held before an action, so Undo can put it back. */
interface Before { i: number; value: number; notes: number }

export interface Sudoku {
  level: Level;
  givens: number[];
  solution: number[];
  /** 0 is empty. */
  values: number[];
  /** Pencil numbers as bits: bit 0 is the number 1. */
  notes: number[];
  mistakes: number;
  hints: number;
  history: Before[][];
  phase: "play" | "solved" | "over";
}

export const blank = (level: Level, givens: number[]): Sudoku => ({
  level, givens, solution: solve(givens).values, values: [...givens], notes: Array(81).fill(0), mistakes: 0, hints: 0, history: [], phase: "play",
});

/**
 * Turns one of the stored puzzles into a new-looking one: numbers swapped, rows and columns shuffled within and
 * between their bands, and maybe flipped over. None of this changes how hard it is or that it has one solution.
 */
export function shufflePuzzle(puzzle: string, seed: number): number[] {
  const rnd = (n: number) => { const [v, s] = nextRandom(seed); seed = s; return Math.floor(v * n); };
  const mixed = (a: number[]) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const lines = () => mixed([0, 1, 2]).flatMap((band) => mixed([0, 1, 2]).map((k) => band * 3 + k));
  const digits = [0, ...mixed([1, 2, 3, 4, 5, 6, 7, 8, 9])], rows = lines(), cols = lines(), flip = rnd(2) === 1;
  return Array.from({ length: 81 }, (_, i) => {
    const r = rows[Math.floor(i / 9)], c = cols[i % 9];
    return digits[Number(puzzle[flip ? c * 9 + r : r * 9 + c])];
  });
}

export function newPuzzle(level: Level, seed: number): Sudoku {
  const [v, s] = nextRandom(seed), bank = PUZZLES[level];
  return blank(level, shufflePuzzle(bank[Math.floor(v * bank.length)], s));
}

export const retry = (s: Sudoku) => blank(s.level, s.givens);
export const isWrong = (s: Sudoku, i: number) => s.values[i] !== 0 && s.values[i] !== s.solution[i];
export const cellsLeft = (s: Sudoku) => s.values.filter((v, i) => v !== s.solution[i]).length;
/** How many of a number are still to be placed correctly. */
export const numberLeft = (s: Sudoku, d: number) => 9 - s.values.filter((v, i) => v === d && s.solution[i] === d).length;

function change(s: Sudoku, edits: { i: number; value: number; notes: number }[]): Sudoku {
  const values = [...s.values], notes = [...s.notes];
  const before = edits.map(({ i }) => ({ i, value: values[i], notes: notes[i] }));
  for (const e of edits) { values[e.i] = e.value; notes[e.i] = e.notes; }
  const next = { ...s, values, notes, history: [...s.history, before].slice(-UNDO_LIMIT) };
  return cellsLeft(next) === 0 ? { ...next, phase: "solved" } : next;
}
/** Fills a cell. A correct number also rubs out the same pencil number in its row, column and box. */
function fill(s: Sudoku, i: number, d: number): Sudoku {
  const tidy = d === s.solution[i] ? PEERS[i].filter((p) => s.notes[p] & (1 << (d - 1))) : [];
  return change(s, [{ i, value: d, notes: 0 }, ...tidy.map((p) => ({ i: p, value: s.values[p], notes: s.notes[p] & ~(1 << (d - 1)) }))]);
}

const editable = (s: Sudoku, i: number) => s.phase === "play" && i >= 0 && i < 81 && !s.givens[i];

/** Places a number. A wrong one counts as a mistake and the third ends the game. Returns the same state if nothing changes. */
export function place(s: Sudoku, i: number, d: number): Sudoku {
  if (!editable(s, i) || s.values[i] === d || d < 1 || d > 9) return s;
  const next = fill(s, i, d);
  if (d === s.solution[i]) return next;
  const mistakes = s.mistakes + 1;
  return { ...next, mistakes, phase: mistakes >= MAX_MISTAKES ? "over" : "play" };
}

/** Adds or removes a pencil number in an empty cell. */
export const toggleNote = (s: Sudoku, i: number, d: number): Sudoku =>
  !editable(s, i) || s.values[i] ? s : change(s, [{ i, value: 0, notes: s.notes[i] ^ (1 << (d - 1)) }]);

export const erase = (s: Sudoku, i: number): Sudoku =>
  !editable(s, i) || (!s.values[i] && !s.notes[i]) ? s : change(s, [{ i, value: 0, notes: 0 }]);

export function undo(s: Sudoku): Sudoku {
  if (s.phase !== "play" || !s.history.length) return s;
  const values = [...s.values], notes = [...s.notes];
  for (const b of s.history.at(-1)!) { values[b.i] = b.value; notes[b.i] = b.notes; }
  return { ...s, values, notes, history: s.history.slice(0, -1) };
}

/** The cell a hint fills: the selected one if it is empty, else the empty cell with the fewest possible numbers. */
export function hintCell(s: Sudoku, selected: number | null): number | null {
  if (s.phase !== "play" || s.hints >= MAX_HINTS) return null;
  if (selected !== null && !s.values[selected]) return selected;
  const options = (i: number) => new Set(PEERS[i].map((p) => s.values[p]).filter(Boolean)).size;
  const empty = s.values.flatMap((v, i) => (v ? [] : [i])).sort((a, b) => options(b) - options(a));
  return empty[0] ?? s.values.findIndex((_, i) => isWrong(s, i));
}
export function hint(s: Sudoku, selected: number | null): Sudoku {
  const i = hintCell(s, selected);
  return i === null || i < 0 ? s : { ...fill(s, i, s.solution[i]), hints: s.hints + 1 };
}

/** Accepts a saved puzzle only if it is complete and unfinished. */
export function checkSaved(data: unknown): Sudoku | null {
  const s = data as Sudoku;
  const board = (a: unknown) => Array.isArray(a) && a.length === 81 && a.every((v) => Number.isInteger(v));
  return s && s.phase === "play" && s.level in PUZZLES && board(s.givens) && board(s.solution) && board(s.values) && board(s.notes) && Array.isArray(s.history) ? s : null;
}
