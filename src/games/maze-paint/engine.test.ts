/** Maze Paint rules and all 100 levels. Run with `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVEL_COUNT, NEW_PROGRESS, bestMoves, checkProgress, complete, hasStars, mazeOf, move, moveLimit, startLevel, starsFor, type Dir, type Play } from "./engine";

const DIRS: Dir[] = ["U", "D", "L", "R"];
const levels = Array.from({ length: LEVEL_COUNT }, (_, i) => i + 1);
const sizeOf = (l: number) => 6 + 2 * Math.floor((l - 1) / 20);

test("100 levels with the right sizes, ordered by moves within each group", () => {
  assert.equal(LEVEL_COUNT, 100);
  for (const l of levels) {
    const m = mazeOf(l);
    assert.equal(m.size, sizeOf(l));
    assert.equal(m.walls.length, m.size ** 2);
    assert.ok(m.start >= 0 && !m.walls[m.start]);
    if ((l - 1) % 20) assert.ok(bestMoves(l) >= bestMoves(l - 1), `level ${l}`);
  }
});

test("no layout is repeated, not even turned or mirrored", () => {
  const seen = new Set<string>();
  for (const l of levels) {
    const { size: n, walls } = mazeOf(l), at = (r: number, c: number) => (walls[r * n + c] ? "#" : ".");
    const all = [(r: number, c: number) => at(r, c), (r: number, c: number) => at(c, r)].flatMap((f) => [f, (r: number, c: number) => f(n - 1 - r, c), (r: number, c: number) => f(r, n - 1 - c), (r: number, c: number) => f(n - 1 - r, n - 1 - c)])
      .map((f) => walls.map((_, i) => f(Math.floor(i / n), i % n)).join(""));
    assert.ok(!seen.has(all[0]), `level ${l}`);
    all.forEach((a) => seen.add(a));
  }
});

test("the stored solution paints every level, within the move limit", () => {
  for (const l of levels) {
    const m = mazeOf(l);
    let p = startLevel(l);
    for (const [i, d] of [...m.solution].entries()) {
      assert.equal(p.phase, "play");
      const n = move(p, m, d as Dir);
      assert.equal(n.moves, i + 1, `level ${l}: every solution move moves the ball`);
      p = n;
    }
    assert.equal(p.phase, "done", `level ${l}`);
    assert.ok(p.painted.every((x, i) => x !== m.walls[i]));
  }
});

test("the ball can never get stuck: every stop can reach every other", () => {
  for (const l of levels) {
    const m = mazeOf(l), stop = (ball: number, d: Dir) => move({ ...startLevel(l), ball }, m, d).ball;
    const reach = (from: number) => { const s = new Set([from]); for (const b of s) DIRS.forEach((d) => s.add(stop(b, d))); return s; };
    const all = reach(m.start);
    for (const b of all) assert.ok(reach(b).has(m.start), `level ${l}`);
  }
});

test("the ball rolls to the wall, paints, and a blocked swipe is free", () => {
  const m = mazeOf(1);
  for (const d of DIRS) {
    const p = move(startLevel(1), m, d);
    if (p.roll.length === 1) { assert.equal(p.moves, 0); continue; }
    assert.equal(p.moves, 1);
    assert.ok(p.roll.every((i) => p.painted[i] && !m.walls[i]));
    assert.equal(move(p, m, d), p, "already against the wall");
  }
});

test("limits and stars follow the spec", () => {
  for (const l of levels) {
    const best = bestMoves(l), limit = moveLimit(l);
    assert.equal(limit, l <= 60 ? null : Math.ceil(Number((best * (l <= 80 ? 1.5 : 1.2)).toFixed(6))));
    assert.equal(hasStars(l), l > 40);
    assert.equal(starsFor(l, best), l > 40 ? 3 : 0);
    if (l > 40) {
      assert.equal(starsFor(l, best + 1), best + 1 <= best * 1.3 + 1e-9 ? 2 : 1);
      assert.equal(starsFor(l, best * 2), 1);
    }
  }
});

test("running out of moves ends the try, but the last allowed move may still win", () => {
  const l = 100, m = mazeOf(l), limit = moveLimit(l)!;
  let p: Play = startLevel(l);
  const back = { U: "D", D: "U", L: "R", R: "L" } as const;
  const d = m.solution[0] as Dir;
  p = move(p, m, d);
  for (let i = 0; p.phase === "play" && i < 500; i++) p = move(p, m, i % 2 ? d : back[d]);
  assert.deepEqual([p.phase, p.moves], ["out", limit]);
  assert.equal(move(p, m, d), p);
  const last = m.solution.at(-1) as Dir;
  let q = startLevel(l);
  for (const x of m.solution.slice(0, -1)) q = move(q, m, x as Dir);
  assert.equal(move({ ...q, moves: limit - 1 }, m, last).phase, "done");
});

test("progress unlocks one level at a time and keeps the best stars", () => {
  let p = complete(NEW_PROGRESS, 1, 9);
  assert.deepEqual(p, { unlocked: 2, stars: {} });
  p = complete({ unlocked: 50, stars: {} }, 41, 99);
  assert.deepEqual(p, { unlocked: 50, stars: { 41: 1 } });
  p = complete(complete(p, 41, bestMoves(41)), 41, 99);
  assert.equal(p.stars[41], 3);
  assert.equal(complete(p, 100, 60).unlocked, 101);
  assert.deepEqual(checkProgress(JSON.parse(JSON.stringify(p))), p);
  for (const bad of [null, {}, { unlocked: 0, stars: {} }, { unlocked: 200, stars: {} }, { unlocked: 3 }]) assert.equal(checkProgress(bad), null);
});
