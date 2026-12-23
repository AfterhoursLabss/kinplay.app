import type { Level } from "../../lib/levels";

/**
 * Solves Sudoku the way a person does, to grade puzzles by the methods they need.
 * Tier 1: one number fits a cell, or one cell fits a number. Tier 2: locked candidates and pairs.
 * Tier 3: triples, X-Wing, Swordfish and XY-Wing. It never guesses, so a puzzle it finishes has exactly one solution.
 */
export type Tier = 1 | 2 | 3;
export const TIER: Record<Level, Tier> = { Easy: 1, Medium: 2, Hard: 3 };

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const ROWS = range(9).map((r) => range(9).map((c) => r * 9 + c));
const COLS = range(9).map((c) => range(9).map((r) => r * 9 + c));
const BOXES = range(9).map((b) => range(9).map((k) => (Math.floor(b / 3) * 3 + Math.floor(k / 3)) * 9 + (b % 3) * 3 + (k % 3)));
const UNITS = [...ROWS, ...COLS, ...BOXES];
/** The other cells in each cell's row, column and box. */
export const PEERS = range(81).map((i) => [...new Set(UNITS.filter((u) => u.includes(i)).flat())].filter((j) => j !== i));

const DIGITS = range(9).map((d) => 1 << d);
const bits = (m: number) => { let n = 0; for (; m; m &= m - 1) n++; return n; };
function combos<T>(a: T[], k: number): T[][] {
  if (k === 0) return [[]];
  return a.flatMap((x, i) => combos(a.slice(i + 1), k - 1).map((rest) => [x, ...rest]));
}
const PAIRS = combos(range(9), 2), TRIPLES = combos(range(9), 3);

export function solve(givens: readonly number[], max: Tier = 3): { values: number[]; solved: boolean } {
  const values = Array<number>(81).fill(0), cand = Array<number>(81).fill(511);
  const put = (i: number, bit: number) => {
    values[i] = DIGITS.indexOf(bit) + 1;
    cand[i] = 0;
    for (const p of PEERS[i]) cand[p] &= ~bit;
  };
  const drop = (cells: number[], mask: number) => {
    let hit = false;
    for (const i of cells) if (cand[i] & mask) { cand[i] &= ~mask; hit = true; }
    return hit;
  };
  givens.forEach((d, i) => { if (d) put(i, DIGITS[d - 1]); });

  const singles = () => {
    let hit = false;
    for (let i = 0; i < 81; i++) if (bits(cand[i]) === 1) { put(i, cand[i]); hit = true; }
    for (const u of UNITS) for (const bit of DIGITS) {
      const spots = u.filter((i) => cand[i] & bit);
      if (spots.length === 1) { put(spots[0], bit); hit = true; }
    }
    return hit;
  };
  /** A number confined to where a box meets a row or column can't be elsewhere in either. */
  const locked = () => {
    for (const box of BOXES) for (const line of [...ROWS, ...COLS]) {
      const both = box.filter((i) => line.includes(i));
      if (!both.length) continue;
      const inBox = box.filter((i) => !both.includes(i)), inLine = line.filter((i) => !both.includes(i));
      for (const bit of DIGITS) {
        if (!both.some((i) => cand[i] & bit)) continue;
        if (!inBox.some((i) => cand[i] & bit) && drop(inLine, bit)) return true;
        if (!inLine.some((i) => cand[i] & bit) && drop(inBox, bit)) return true;
      }
    }
    return false;
  };
  /** k cells that share only k numbers, or k numbers that fit only k cells. */
  const subsets = (groups: number[][]) => {
    const k = groups[0].length;
    for (const u of UNITS) for (const g of groups) {
      const cells = g.map((j) => u[j]);
      if (cells.every((i) => cand[i])) {
        const mask = cells.reduce((m, i) => m | cand[i], 0);
        if (bits(mask) === k && drop(u.filter((i) => !cells.includes(i)), mask)) return true;
      }
      const nums = g.map((j) => DIGITS[j]), mask = nums.reduce((m, b) => m | b, 0);
      const spots = u.filter((i) => cand[i] & mask);
      if (spots.length === k && nums.every((b) => spots.some((i) => cand[i] & b)) && drop(spots, 511 & ~mask)) return true;
    }
    return false;
  };
  /** X-Wing (k = 2) and Swordfish (k = 3). */
  const fish = (groups: number[][]) => {
    const k = groups[0].length;
    for (const [base, cover] of [[ROWS, COLS], [COLS, ROWS]]) for (const bit of DIGITS) for (const g of groups) {
      const lines = g.map((j) => base[j].flatMap((i, at) => (cand[i] & bit ? [at] : [])));
      if (lines.some((l) => !l.length)) continue;
      const across = [...new Set(lines.flat())];
      if (across.length === k && drop(across.flatMap((at) => cover[at].filter((_, j) => !g.includes(j))), bit)) return true;
    }
    return false;
  };
  const xyWing = () => {
    for (let p = 0; p < 81; p++) {
      if (bits(cand[p]) !== 2) continue;
      const wings = PEERS[p].filter((i) => bits(cand[i]) === 2 && bits(cand[i] & cand[p]) === 1);
      for (const [a, b] of combos(wings, 2)) {
        const z = cand[a] & cand[b];
        if (bits(z) !== 1 || z & cand[p] || (cand[a] | cand[b]) !== (cand[p] | z) || cand[a] === cand[b]) continue;
        if (drop(PEERS[a].filter((i) => PEERS[b].includes(i)), z)) return true;
      }
    }
    return false;
  };

  const step = () =>
    singles()
    || (max >= 2 && (locked() || subsets(PAIRS)))
    || (max >= 3 && (subsets(TRIPLES) || fish(PAIRS) || fish(TRIPLES) || xyWing()));
  while (step());
  return { values, solved: values.every(Boolean) };
}

/** The easiest level whose methods solve this puzzle, or null if it would need guessing. */
export const grade = (givens: readonly number[]): Level | null =>
  (["Easy", "Medium", "Hard"] as const).find((l) => solve(givens, TIER[l]).solved) ?? null;
