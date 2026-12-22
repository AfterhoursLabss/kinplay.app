/** Dots and Boxes rules and bots. Run with `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { nextRandom } from "../../lib/prng";
import type { Level } from "../../lib/levels";
import {
  SIZES, across, botLine, boxCount, boxesOf, chains, defaultSize, down, draw, initials, isAcross, lineCount, newGame, ranking, removePlayer, scores,
  sidesOf, sizeFor, winners, type GameState,
} from "./engine";

const seeded = (seed: number) => () => { const [v, s] = nextRandom(seed); seed = s; return v; };
/** A board where only `open` lines are left, all drawn by nobody in particular (seat 1). */
const withOpen = (size: number, open: number[], extra: Partial<GameState> = {}): GameState => {
  const s = newGame(size, 2, 0);
  const lines = s.lines.map((_, i) => (open.includes(i) ? null : 1));
  const boxes = s.boxes.map((_, b) => (sidesOf(size, b).every((l) => lines[l] !== null) ? 1 : null));
  return { ...s, lines, boxes, ...extra };
};
/** A chain of `len` squares along the top or bottom row: in from the left edge, out through the top or bottom one. */
const chain = (size: number, side: "top" | "bottom", len: number) => {
  const row = side === "top" ? 0 : size - 2;
  return [...Array.from({ length: len }, (_, c) => down(size, row, c)), across(size, side === "top" ? 0 : size - 1, len - 1)];
};

test("board sizes match the spec", () => {
  const spec: [number, number, number, number][] = [[2, 6, 25, 60], [3, 7, 36, 84], [4, 7, 36, 84], [5, 8, 49, 112], [6, 9, 64, 144]];
  for (const [players, dots, boxes, lines] of spec) {
    assert.equal(defaultSize(players), dots);
    assert.equal(boxCount(dots), boxes);
    assert.equal(lineCount(dots), lines);
  }
  assert.equal(sizeFor(4, 6), 4);
  assert.equal(sizeFor(10, 3), 7);
  assert.equal(sizeFor(NaN, 2), 6);
});

test("lines and squares agree with each other", () => {
  for (const n of SIZES) {
    for (let b = 0; b < boxCount(n); b++) for (const l of sidesOf(n, b)) assert.ok(boxesOf(n, l).includes(b));
    let touches = 0;
    for (let l = 0; l < lineCount(n); l++) { touches += boxesOf(n, l).length; for (const b of boxesOf(n, l)) assert.ok(sidesOf(n, b).includes(l)); }
    assert.equal(touches, boxCount(n) * 4);
    assert.ok(isAcross(n, across(n, n - 1, n - 2)) && !isAcross(n, down(n, 0, 0)));
  }
});

test("turns pass, and bad lines are refused", () => {
  const s = newGame(4, 3, 2);
  assert.equal(draw(s, 0, 0), null, "not their turn");
  for (const bad of [-1, 24, 1.5, NaN]) assert.equal(draw(s, 2, bad), null);
  const a = draw(s, 2, 0)!;
  assert.equal(a.turn, 0);
  assert.equal(draw(a, 0, 0), null, "already drawn");
  assert.equal(s.lines[0], null, "the old state is untouched");
});

test("the fourth side wins the square and another turn; one line can close two", () => {
  let s = newGame(4, 2, 0);
  const [top, bottom, left, right] = sidesOf(4, 0);
  for (const l of [top, bottom, left]) s = draw(s, s.turn, l)!;
  const seat = s.turn;
  s = draw(s, seat, right)!;
  assert.equal(s.boxes[0], seat);
  assert.equal(s.turn, seat);
  assert.equal(s.taken, 1);
  const two = withOpen(4, [down(4, 0, 1), down(4, 2, 0)]);
  const t = draw(two, 0, down(4, 0, 1))!;
  assert.deepEqual([t.boxes[0], t.boxes[1], t.turn, t.taken], [0, 0, 0, 2]);
});

test("most squares wins, ties share it, removed players can't win", () => {
  const s = { ...newGame(4, 3, 0), boxes: [0, 0, 0, 1, 1, 1, 2, 2, 2] };
  assert.deepEqual(winners(s), [0, 1, 2]);
  const r = { ...s, boxes: [0, 0, 0, 0, 0, 1, 1, 2, 2] };
  assert.deepEqual(winners(r), [0]);
  assert.deepEqual(ranking(r).map((x) => x.place), [1, 2, 2]);
  const out = removePlayer(r, 0);
  assert.deepEqual(winners(out), [1, 2]);
  assert.equal(ranking(out).at(-1)!.seat, 0);
  assert.equal(out.turn, 1);
  const last = removePlayer(out, 1);
  assert.ok(last.over);
  assert.deepEqual(winners(last), [2]);
});

test("initials", () => {
  assert.deepEqual(initials(["Asha", "Ravi"]), ["A", "R"]);
  assert.deepEqual(initials(["Ravi", "riya", "Asha"]), ["Ra", "Ri", "A"]);
  assert.deepEqual(initials(["Ravi", "Raju", "Riya"]), ["Ra1", "Ra2", "Ri"]);
  assert.deepEqual(initials(["R", "Ravi", "R"]), ["R1", "Ra", "R2"]);
});

test("Medium closes squares, then avoids third sides, then gives away the least", () => {
  const rng = seeded(3);
  const close = withOpen(6, [down(6, 0, 1), down(6, 0, 2), ...chain(6, "bottom", 3)]);
  assert.ok([down(6, 0, 1), down(6, 0, 2)].includes(botLine(close, "Medium", rng)));
  // Squares 0-1-2 form a chain of 3, one at the bottom a chain of 1.
  const forced = withOpen(6, [...chain(6, "top", 3), ...chain(6, "bottom", 1)]);
  assert.deepEqual(chains(6, forced.lines.map((l) => l !== null)).map((c) => c.length).sort(), [1, 3]);
  for (let i = 0; i < 20; i++) for (const level of ["Medium", "Hard"] as const) assert.ok(chain(6, "bottom", 1).includes(botLine(forced, level, rng)));
  let s = newGame(6, 2, 0);
  for (let i = 0; i < 12; i++) {
    s = draw(s, s.turn, botLine(s, "Medium", rng))!;
    for (let b = 0; b < boxCount(6); b++) assert.ok(sidesOf(6, b).filter((l) => s.lines[l] !== null).length < 3);
  }
});

test("Hard leaves the last two squares of a long chain while another long one remains", () => {
  const rng = seeded(4);
  const long = chain(6, "top", 4), other = chain(6, "bottom", 4);
  // The first two squares of the chain are taken; two are left, open from the left.
  const s = withOpen(6, [long[3], long[4], ...other], { taken: 1 });
  assert.equal(botLine(s, "Hard", rng), long[4], "gives up two to keep the four");
  assert.equal(botLine(s, "Medium", rng), long[3]);
  assert.equal(botLine({ ...s, taken: 0 }, "Hard", rng), long[3], "only while taking a long chain");
  const alone = withOpen(6, [long[3], long[4]], { taken: 1 });
  assert.equal(botLine(alone, "Hard", rng), long[3], "takes both when nothing else is left");
});

test("loops are recognised", () => {
  const n = 6, inner = [across(n, 1, 0), across(n, 1, 1), down(n, 0, 1), down(n, 1, 1)];
  assert.deepEqual(chains(n, Array.from({ length: lineCount(n) }, (_, l) => !inner.includes(l))), [{ length: 4, loop: true }]);
});

function playOut(size: number, players: number, levels: Level[], rng: () => number, first = 0): GameState {
  let s = newGame(size, players, first);
  for (let i = 0; i < lineCount(size); i++) {
    const before = scores(s), seat = s.turn;
    const next = draw(s, seat, botLine(s, levels[seat % levels.length], rng));
    assert.ok(next, "bots always draw a legal line");
    const gained = scores(next)[seat] - before[seat];
    if (!next.over) assert.equal(next.turn, gained ? seat : (seat + 1) % players);
    s = next;
  }
  assert.ok(s.over);
  assert.equal(scores(s).reduce((a, b) => a + b, 0), boxCount(size));
  return s;
}

test("simulated games finish for every size, player count and level", () => {
  const rng = seeded(11);
  for (const size of SIZES) for (let players = 2; players <= 6; players++) playOut(size, players, ["Easy", "Medium", "Hard"], rng, players - 1);
});

test("each level beats the one below", () => {
  const rng = seeded(21);
  const wins = (a: Level, b: Level, games: number) => {
    let w = 0;
    for (let g = 0; g < games; g++) { const [x, y] = scores(playOut(6, 2, [a, b], rng, g % 2)); w += x > y ? 1 : 0; }
    return w / games;
  };
  const medium = wins("Medium", "Easy", 60), hard = wins("Hard", "Medium", 200);
  console.log(`Medium beats Easy ${medium}, Hard beats Medium ${hard}`);
  assert.ok(medium > 0.9);
  assert.ok(hard > 0.55);
});
