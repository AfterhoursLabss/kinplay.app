/**
 * Makes src/games/sudoku/puzzles.ts: puzzles graded by the game's own solver.
 *   npx tsc -p tsconfig.test.json   (compiles the solver)
 *   node scripts/generate-sudoku.mjs
 */
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const { solve, grade, PEERS, TIER } = createRequire(import.meta.url)("../.test-build/games/sudoku/solver.js");

const EACH = 60, MIN_CLUES = { Easy: 36, Medium: 26, Hard: 0 };
let seed = 20261223;
const rnd = (n) => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function fullGrid() {
  const g = Array(81).fill(0);
  const fill = () => {
    let best = -1, opts = null;
    for (let i = 0; i < 81; i++) if (!g[i]) {
      const o = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !PEERS[i].some((p) => g[p] === d));
      if (!opts || o.length < opts.length) { best = i; opts = o; }
    }
    if (best < 0) return true;
    for (const d of shuffle(opts)) { g[best] = d; if (fill()) return true; }
    g[best] = 0;
    return false;
  };
  fill();
  return g;
}

const out = {};
for (const level of ["Easy", "Medium", "Hard"]) {
  const found = new Set(); let tries = 0;
  while (found.size < EACH) {
    tries++;
    const g = fullGrid(); let clues = 81;
    // Take numbers away in opposite pairs for as long as the level's methods still solve it.
    for (const i of shuffle([...Array(41).keys()])) {
      const pair = i === 40 ? [40] : [i, 80 - i];
      if (clues - pair.length < MIN_CLUES[level]) continue;
      const keep = pair.map((p) => g[p]);
      pair.forEach((p) => (g[p] = 0));
      if (solve(g, TIER[level]).solved) clues -= pair.length; else pair.forEach((p, k) => (g[p] = keep[k]));
    }
    if (grade(g) === level) found.add(g.join(""));
  }
  out[level] = [...found];
  const n = out[level].map((p) => [...p].filter((c) => c !== "0").length);
  console.log(level, "from", tries, "tries; numbers given", Math.min(...n), "to", Math.max(...n));
}
writeFileSync(new URL("../src/games/sudoku/puzzles.ts", import.meta.url), `import type { Level } from "../../lib/levels";

/** Made by scripts/generate-sudoku.mjs; don't edit by hand. 0 is an empty cell. */
export const PUZZLES: Record<Level, readonly string[]> = {
${Object.entries(out).map(([l, ps]) => `  ${l}: [\n${ps.map((p) => `    "${p}",`).join("\n")}\n  ],`).join("\n")}
};
`);
