/**
 * Makes src/games/maze-paint/levels.ts: 100 different mazes, each with the shortest solution the solver finds.
 *   node scripts/generate-maze-levels.mjs   (about a minute)
 * Every maze is also checked so that the ball can never get stuck: from any stop the whole maze can still be painted.
 */
import { writeFileSync } from "node:fs";
let seed = 4242;
const rnd = (n) => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; };
const DIRS = [["U", -1, 0], ["D", 1, 0], ["L", 0, -1], ["R", 0, 1]];

/** Rolls a ball about solid rock, carving as it goes. Whatever stops the ball becomes a wall for good. */
function carve(n, rolls) {
  const open = new Set(), wall = new Set(), key = (r, c) => r * n + c, inside = (r, c) => r >= 0 && c >= 0 && r < n && c < n;
  let r = rnd(n), c = rnd(n), axis = -1;
  const start = key(r, c); open.add(start);
  for (let k = 0; k < rolls; k++) {
    const opts = [];
    DIRS.forEach(([, dr, dc], d) => {
      if (axis === d >> 1) return;
      for (let len = 1; len < n; len++) {
        const rr = r + dr * len, cc = c + dc * len;
        if (!inside(rr, cc) || wall.has(key(rr, cc))) break;
        const br = rr + dr, bc = cc + dc;
        if (!inside(br, bc) || !open.has(key(br, bc))) opts.push([d, len]);
      }
    });
    if (!opts.length) break;
    const fresh = opts.filter(([d, len]) => !open.has(key(r + DIRS[d][1] * len, c + DIRS[d][2] * len)));
    const from = fresh.length && rnd(5) ? fresh : opts, [d, len] = from[rnd(from.length)], [, dr, dc] = DIRS[d];
    for (let s = 1; s <= len; s++) open.add(key(r + dr * s, c + dc * s));
    r += dr * len; c += dc * len; axis = d >> 1;
    if (inside(r + dr, c + dc)) wall.add(key(r + dr, c + dc));
  }
  return { n, open, start };
}

/** Where every roll from every reachable stop ends, and what it paints. */
function graph({ n, open, start }) {
  const cells = [...open], bit = new Map(cells.map((k, i) => [k, i])), words = Math.ceil(cells.length / 32);
  const stops = [start], at = new Map([[start, 0]]), moves = [];
  for (let i = 0; i < stops.length; i++) {
    const list = [];
    for (const [name, dr, dc] of DIRS) {
      let r = Math.floor(stops[i] / n), c = stops[i] % n; const mask = new Int32Array(words); let len = 0;
      while (r + dr >= 0 && r + dr < n && c + dc >= 0 && c + dc < n && open.has((r + dr) * n + c + dc)) { r += dr; c += dc; len++; const b = bit.get(r * n + c); mask[b >> 5] |= 1 << (b & 31); }
      if (!len) continue;
      const k = r * n + c;
      if (!at.has(k)) { at.set(k, stops.length); stops.push(k); }
      list.push({ to: at.get(k), mask, name });
    }
    moves.push(list);
  }
  // Can every stop get back to the start? Then the ball never gets stuck.
  const back = new Set([0]); let grew = true;
  while (grew) { grew = false; moves.forEach((l, i) => { if (!back.has(i) && l.some((m) => back.has(m.to))) { back.add(i); grew = true; } }); }
  const all = new Int32Array(words);
  for (const l of moves) for (const m of l) m.mask.forEach((w, i) => (all[i] |= w));
  const s = bit.get(start); all[s >> 5] |= 1 << (s & 31);
  const total = cells.length, count = (m) => { let t = 0; for (let w of m) { w -= (w >>> 1) & 0x55555555; w = (w & 0x33333333) + ((w >>> 2) & 0x33333333); t += (((w + (w >>> 4)) & 0xf0f0f0f) * 0x1010101) >>> 24; } return t; };
  return { moves, words, total, count, s, stops: stops.length, ok: back.size === stops.length && count(all) === total };
}

/** Widest-first search that keeps the `width` most painted states at each depth. Exact if nothing was cut. */
function solve(g, width) {
  const first = new Int32Array(g.words); first[g.s >> 5] |= 1 << (g.s & 31);
  let layer = [{ at: 0, m: first, n: 1, from: null, name: "" }], exact = true;
  const seen = new Set();
  for (let depth = 1; depth < 200; depth++) {
    const next = [];
    for (const st of layer) for (const mv of g.moves[st.at]) {
      const m = new Int32Array(g.words); for (let i = 0; i < g.words; i++) m[i] = st.m[i] | mv.mask[i];
      const k = mv.to + ":" + m.join(); if (seen.has(k)) continue; seen.add(k);
      const node = { at: mv.to, m, n: g.count(m), from: st, name: mv.name };
      if (node.n === g.total) { let s = "", x = node; while (x.from) { s = x.name + s; x = x.from; } return { path: s, exact }; }
      next.push(node);
    }
    if (next.length > width) { exact = false; next.sort((a, b) => b.n - a.n); next.length = width; }
    if (!next.length) return null;
    layer = next;
  }
  return null;
}

/** The same picture however the maze is turned or mirrored. */
function shape({ n, open }) {
  const maps = [(r, c) => [r, c], (r, c) => [c, r], (r, c) => [n - 1 - r, c], (r, c) => [r, n - 1 - c], (r, c) => [n - 1 - r, n - 1 - c], (r, c) => [n - 1 - c, r], (r, c) => [c, n - 1 - r], (r, c) => [n - 1 - c, n - 1 - r]];
  return maps.map((f) => [...open].map((k) => { const [r, c] = f(Math.floor(k / n), k % n); return r * n + c; }).sort((a, b) => a - b).join()).sort()[0];
}

const GROUPS = [
  // size, rolls to carve, shortest solution wanted (from, to), how many candidates to make
  { n: 6, rolls: [5, 16], want: [3, 14], pool: 400, quick: 20000, width: 60000 },
  { n: 8, rolls: [12, 26], want: [9, 21], pool: 300, quick: 1500, width: 40000 },
  { n: 10, rolls: [20, 38], want: [15, 29], pool: 220, quick: 600, width: 20000 },
  { n: 12, rolls: [28, 54], want: [21, 39], pool: 180, quick: 500, width: 12000 },
  { n: 14, rolls: [38, 74], want: [28, 52], pool: 150, quick: 400, width: 10000 },
];
const seen = new Set(), levels = [];
for (const G of GROUPS) {
  const t0 = Date.now(), pool = [];
  for (let tries = 0; pool.length < G.pool && tries < 60000; tries++) {
    const maze = carve(G.n, G.rolls[0] + rnd(G.rolls[1] - G.rolls[0]));
    const rows = new Set([...maze.open].map((k) => Math.floor(k / G.n))), cols = new Set([...maze.open].map((k) => k % G.n));
    if (rows.size < G.n || cols.size < G.n || maze.open.size < G.n * G.n * 0.36 || maze.open.size > G.n * G.n * 0.72) continue;
    const g = graph(maze); if (!g.ok) continue;
    const id = shape(maze); if (seen.has(id)) continue;
    const s = solve(g, G.quick); if (!s || s.path.length < G.want[0] || s.path.length > G.want[1]) continue;
    seen.add(id); pool.push({ maze, g, len: s.path.length });
  }
  // Twenty mazes spread evenly from the easiest to the hardest wanted.
  const picked = [];
  for (let i = 0; i < 20; i++) {
    const aim = G.want[0] + ((G.want[1] - G.want[0]) * i) / 19;
    pool.sort((a, b) => Math.abs(a.len - aim) - Math.abs(b.len - aim));
    picked.push(pool.shift());
  }
  let exact = 0;
  const done = picked.map(({ maze, g }) => {
    let s = solve(g, G.width); const q = solve(g, G.quick); if (q.path.length < s.path.length) s = { ...q, exact: false };
    if (s.exact) exact++;
    const rows = Array.from({ length: maze.n }, (_, r) => Array.from({ length: maze.n }, (_, c) => (r * maze.n + c === maze.start ? "o" : maze.open.has(r * maze.n + c) ? "." : "#")).join(""));
    return { rows, path: s.path };
  }).sort((a, b) => a.path.length - b.path.length);
  levels.push(...done);
  console.log(`${G.n}x${G.n}: pool ${pool.length + 20}, moves ${done.map((d) => d.path.length).join(" ")}, proven shortest ${exact}/20, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
writeFileSync(new URL("../src/games/maze-paint/levels.ts", import.meta.url), `/**
 * Made by scripts/generate-maze-levels.mjs; don't edit by hand. One line per level: the rows from top to bottom
 * ("#" wall, "." open, "o" where the ball starts), then the shortest solution the solver found.
 */
export const LEVEL_DATA: readonly string[] = [
${levels.map((l) => `  "${l.rows.join("/")} ${l.path}",`).join("\n")}
];
`);
