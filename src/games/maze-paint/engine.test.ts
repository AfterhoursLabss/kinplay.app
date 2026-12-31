/** Maze Paint rules and all 100 levels. Run with `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVEL_COUNT, NEW_PROGRESS, ballOf, checkProgress, complete, hasStars, isStuck, mazeOf, startLevel, starsFor, step, undo, undoLimit, type Dir, type Maze, type Play } from "./engine";

const DIRS: Dir[] = ["U", "D", "L", "R"], BACK: Record<Dir, Dir> = { U: "D", D: "U", L: "R", R: "L" };
const levels = Array.from({ length: LEVEL_COUNT }, (_, i) => i + 1);
const sizeOf = (l: number) => 6 + 2 * Math.floor((l - 1) / 20);
/** A 3 by 3 maze with no walls, starting in the top left corner. */
const OPEN: Maze = { size: 3, walls: Array(9).fill(false), start: 0, open: 9, solution: "RRDDLLUR" };
const onOpen = (level = 1): Play => ({ ...startLevel(level), path: [0] });
const draw = (p: Play, m: Maze, dirs: string) => [...dirs].reduce((q, d) => step(q, m, d as Dir), p);

test("100 levels with the right sizes", () => {
  assert.equal(LEVEL_COUNT, 100);
  for (const l of levels) {
    const m = mazeOf(l);
    assert.equal(m.size, sizeOf(l));
    assert.equal(m.walls.length, m.size ** 2);
    assert.ok(m.start >= 0 && !m.walls[m.start]);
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

test("every level can be painted in one line, one tile per step, no tile twice", () => {
  for (const l of levels) {
    const m = mazeOf(l);
    let p = startLevel(l);
    for (const d of m.solution) {
      assert.equal(p.phase, "play");
      const n = step(p, m, d as Dir);
      assert.equal(n.path.length, p.path.length + 1, `level ${l}: a step paints exactly one tile`);
      p = n;
    }
    assert.equal(p.phase, "done", `level ${l}`);
    assert.equal(new Set(p.path).size, m.open);
    assert.ok(p.path.every((i) => !m.walls[i]));
  }
});

test("the line can't go back over itself, through a wall or off the edge", () => {
  for (const l of levels) {
    const m = mazeOf(l);
    let p = startLevel(l);
    for (const d of [...m.solution].slice(0, -1) as Dir[]) {
      p = step(p, m, d);
      assert.equal(step(p, m, BACK[d]), p, `level ${l}`);
      for (const e of DIRS) { const n = step(p, m, e); assert.equal(new Set(n.path).size, n.path.length); }
    }
  }
  const p = onOpen();
  assert.equal(step(p, OPEN, "U"), p);
  assert.equal(step(p, OPEN, "L"), p);
  const loop = draw(p, OPEN, "RDL");
  assert.equal(step(loop, OPEN, "U"), loop, "the start tile is painted too");
});

test("undo goes back to the last tile with another way on", () => {
  const start = onOpen();
  assert.equal(undo(start, OPEN), start);
  // Round the edge to the middle of the left side: the last fork was the middle of the bottom row.
  const p = draw(start, OPEN, "RRDDLL"), u = undo(p, OPEN);
  assert.equal(ballOf(u), 7);
  assert.equal(u.undos, 1);
  assert.deepEqual(u.path, p.path.slice(0, -1));
  // One undo skips tiles where there was only one way on.
  const forced = draw(start, OPEN, "DDRUUR");
  assert.equal(isStuck(forced, OPEN), false);
  assert.equal(ballOf(undo(forced, OPEN)), 4);
  assert.equal(isStuck(draw(start, OPEN, "RDDLU"), OPEN), true, "the right column can't be reached any more");
  assert.equal(isStuck(draw(start, OPEN, "RRDLLDRR"), OPEN), false, "finished, not stuck");
});

test("undo limits, stars and running out", () => {
  for (const l of levels) {
    assert.equal(undoLimit(l), l <= 60 ? null : l <= 80 ? 20 : 10);
    assert.equal(hasStars(l), l > 40);
    assert.deepEqual([0, 1, 5, 6].map((u) => starsFor(l, u)), l > 40 ? [3, 2, 2, 1] : [0, 0, 0, 0]);
  }
  // DRRUL ends in the top middle with the bottom row unpainted.
  const dead = "DRRUL", used = { ...onOpen(81), undos: 10 };
  assert.equal(draw(used, OPEN, dead).phase, "out");
  assert.equal(draw({ ...used, undos: 9 }, OPEN, dead).phase, "play");
  assert.ok(isStuck(draw({ ...used, undos: 9 }, OPEN, dead), OPEN));
  assert.equal(draw({ ...used, level: 1 }, OPEN, dead).phase, "play", "no limit, so never out");
  const p = draw(used, OPEN, "R");
  assert.equal(undo(p, OPEN), p, "no undos left");
  assert.equal(draw(used, OPEN, OPEN.solution).phase, "done", "the last tile still wins");
});

test("progress unlocks one level at a time and keeps the best stars", () => {
  let p = complete(NEW_PROGRESS, 1, 9);
  assert.deepEqual(p, { unlocked: 2, stars: {} });
  p = complete({ unlocked: 50, stars: {} }, 41, 99);
  assert.deepEqual(p, { unlocked: 50, stars: { 41: 1 } });
  p = complete(complete(p, 41, 0), 41, 99);
  assert.equal(p.stars[41], 3);
  assert.equal(complete(p, 100, 9).unlocked, 101);
  assert.deepEqual(checkProgress(JSON.parse(JSON.stringify(p))), p);
  for (const bad of [null, {}, { unlocked: 0, stars: {} }, { unlocked: 200, stars: {} }, { unlocked: 3 }]) assert.equal(checkProgress(bad), null);
});
