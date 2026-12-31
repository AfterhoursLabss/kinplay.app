/**
 * Makes src/games/maze-paint/levels.ts: 100 different mazes that can each be painted in one line, never crossing
 * a painted tile, together with one way to do it.
 *   node scripts/generate-maze-levels.mjs   (under half a minute)
 */
import { writeFileSync } from "node:fs";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
let seed = 4242 + (workerData ?? 0);
const rnd = (n) => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };

const beside = (n) => Array.from({ length: n * n }, (_, i) => [i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1, i - n, i + n].filter((j) => j >= 0 && j < n * n));

/** Starts with one random line through every tile, then cuts off small detours: the tiles they used become walls. */
function carve(n, near, size) {
  let path = Array.from({ length: n * n }, (_, i) => { const r = Math.floor(i / n), c = i % n; return r * n + (r % 2 ? n - 1 - c : c); });
  // Shuffle: join an end to an earlier tile beside it and turn the loose piece round, which gives a new end.
  for (let k = 0; k < n * n * 12; k++) {
    if (!rnd(3)) path.reverse();
    const joins = near[path.at(-1)].filter((j) => j !== path.at(-2)), at = path.indexOf(joins[rnd(joins.length)]);
    path = [...path.slice(0, at + 1), ...path.slice(at + 1).reverse()];
  }
  while (path.length > size) {
    const cuts = []; for (let i = 0; i + 3 < path.length; i++) if (near[path[i]].includes(path[i + 3])) cuts.push(i);
    if (cuts.length) path.splice(cuts[rnd(cuts.length)] + 1, 2); else path.pop();
  }
  return { n, open: new Set(path), path };
}

/**
 * How hard a maze is: the average number of wrong turns made by a player who looks a little ahead (never cuts the
 * unpainted part in two, never leaves two dead ends) and guesses the rest.
 */
function effort({ open, path }, near, runs, cap) {
  let wrong = 0;
  const left = new Set(open);
  const sensible = (at) => {
    if (!left.size) return true;
    const from = near[at].find((j) => left.has(j)); if (from === undefined) return false;
    const seen = new Set([from]); for (const i of seen) for (const j of near[i]) if (left.has(j)) seen.add(j);
    if (seen.size < left.size) return false;
    let ends = 0;
    for (const i of left) if (near[i].filter((j) => left.has(j) || j === at).length < 2 && ++ends > 1) return false;
    return true;
  };
  const go = (at) => {
    left.delete(at);
    if (!left.size) { left.add(at); return true; }
    const next = near[at].filter((j) => left.has(j)); for (let i = next.length - 1; i > 0; i--) { const j = rnd(i + 1); [next[i], next[j]] = [next[j], next[i]]; }
    for (const j of next) {
      left.delete(j); const fine = sensible(j); left.add(j);
      if (!fine) continue;
      if (go(j)) { left.add(at); return true; }
      if (++wrong > cap * runs) break;
    }
    left.add(at); return false;
  };
  for (let r = 0; r < runs; r++) { go(path[0]); if (wrong > cap * runs) return Infinity; }
  return wrong / runs;
}
/** Places on the line where there was more than one way to go. */
function choices({ path }, near) {
  const left = new Set(path); let c = 0;
  for (const i of path) { left.delete(i); if (near[i].filter((j) => left.has(j)).length > 1) c++; }
  return c;
}

/** The same picture however the maze is turned or mirrored. */
function shape({ n, open }) {
  const maps = [(r, c) => [r, c], (r, c) => [c, r], (r, c) => [n - 1 - r, c], (r, c) => [r, n - 1 - c], (r, c) => [n - 1 - r, n - 1 - c], (r, c) => [n - 1 - c, r], (r, c) => [c, n - 1 - r], (r, c) => [n - 1 - c, n - 1 - r]];
  return maps.map((f) => [...open].map((k) => { const [r, c] = f(Math.floor(k / n), k % n); return r * n + c; }).sort((a, b) => a - b).join()).sort()[0];
}

const GROUPS = [
  // size, share of open tiles (from, to), most choices, most wrong turns
  { n: 6, fill: [0.4, 0.8], most: 13, cap: 3 },
  { n: 8, fill: [0.45, 0.75], most: 24, cap: 5 },
  { n: 10, fill: [0.48, 0.72], most: 36, cap: 10 },
  { n: 12, fill: [0.48, 0.7], most: 50, cap: 16 },
  { n: 14, fill: [0.48, 0.68], most: 64, cap: 24 },
];
const POOL = 80, MOST_MS = 20000;

/** Twenty different mazes of one size, easiest first. */
function group(G) {
  const t0 = Date.now(), near = beside(G.n), pool = [], seen = new Set();
  while (pool.length < POOL && Date.now() - t0 < MOST_MS) {
    const maze = carve(G.n, near, Math.round(G.n ** 2 * (G.fill[0] + ((G.fill[1] - G.fill[0]) * rnd(100)) / 99)));
    const rows = new Set([...maze.open].map((k) => Math.floor(k / G.n))), cols = new Set([...maze.open].map((k) => k % G.n));
    if (rows.size < G.n || cols.size < G.n) continue;
    const c = choices(maze, near); if (c < G.n / 2 || c > G.most) continue;
    const id = shape(maze); if (seen.has(id)) continue;
    const wrong = effort(maze, near, 8, G.cap); if (wrong > G.cap) continue;
    seen.add(id); pool.push({ maze, c, wrong, hard: c / G.most + wrong / G.cap });
  }
  if (pool.length < 20) throw new Error(`${G.n}x${G.n}: only ${pool.length} mazes found`);
  pool.sort((a, b) => a.hard - b.hard);
  const picked = Array.from({ length: 20 }, (_, i) => pool[Math.round((i * (pool.length - 1)) / 19)]);
  const lines = picked.map(({ maze: { n, open, path } }) => {
    const rows = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => (r * n + c === path[0] ? "o" : open.has(r * n + c) ? "." : "#")).join(""));
    const way = path.slice(1).map((k, i) => ({ [-n]: "U", [n]: "D", [-1]: "L", 1: "R" })[k - path[i]]).join("");
    return `${rows.join("/")} ${way}`;
  });
  return { lines, log: `${G.n}x${G.n}: pool ${pool.length}, tiles ${picked.map((p) => p.maze.open.size).join(" ")}, choices ${picked.map((p) => p.c).join(" ")}, wrong turns ${picked.map((p) => p.wrong.toFixed(1)).join(" ")}, ${((Date.now() - t0) / 1000).toFixed(0)}s` };
}

if (!isMainThread) parentPort.postMessage(group(GROUPS[workerData]));
else {
  // One worker per size, so they are made side by side.
  const done = await Promise.all(GROUPS.map((_, i) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: i }).once("message", ok).once("error", no))));
  done.forEach((d) => console.log(d.log));
  writeFileSync(new URL("../src/games/maze-paint/levels.ts", import.meta.url), `/**
 * Made by scripts/generate-maze-levels.mjs; don't edit by hand. One line per level: the rows from top to bottom
 * ("#" wall, "." open, "o" where the line starts), then one way to paint every tile without crossing the line.
 */
export const LEVEL_DATA: readonly string[] = [
${done.flatMap((d) => d.lines).map((l) => `  "${l}",`).join("\n")}
];
`);
}
