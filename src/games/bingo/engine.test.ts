/** Bingo rules plus simulated games. Run with `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVELS, type Level } from "../../lib/levels";
import { nextRandom } from "../../lib/prng";
import {
  allCalled, bingo, botNumber, call, canBingo, emptyGrid, fillRest, fullLines, isFull, lettersCut, linesOf, newGame, nextNumber,
  place, randomGrid, removePlayer, setupFor, strike, struckBy, undo, validGrid, wordFor, type GameState,
} from "./engine";

const seeded = (seed: number) => () => { const [v, s] = nextRandom(seed); seed = s; return v; };
const inOrder = (size: number) => Array.from({ length: size * size }, (_, i) => i + 1);
/** Calls a number and has everyone strike it. */
function round(g: GameState, n: number): GameState {
  let s = call(g, g.turn, n)!;
  s.out.forEach((o, i) => { if (!o) s = strike(s, i, n) ?? s; });
  return s;
}

test("grid size and word follow the player count", () => {
  assert.deepEqual([2, 3, 4, 5].map((p) => [setupFor(p).size, setupFor(p).word, setupFor(p).arrangeSec]),
    [[5, "BINGO", 60], [6, "WINNER", 90], [7, "VICTORY", 120], [8, "CHAMPION", 150]]);
  for (const p of [2, 3, 4, 5]) assert.equal(setupFor(p).word.length, setupFor(p).size);
  assert.equal(wordFor(7), "VICTORY");
});

test("arranging: taps add numbers in order, undo removes the last, the rest fills randomly", () => {
  let g = emptyGrid(5);
  assert.equal(nextNumber(g), 1);
  g = place(place(g, 7), 3);
  assert.equal(g[7], 1);
  assert.equal(g[3], 2);
  assert.equal(place(g, 7), g, "a filled square can't be changed");
  g = undo(g);
  assert.equal(g[3], 0);
  assert.equal(nextNumber(g), 2);
  assert.deepEqual(undo(emptyGrid(5)), emptyGrid(5));
  const full = fillRest(g, seeded(1));
  assert.equal(full[7], 1);
  assert.ok(isFull(full) && validGrid(full, 5));
  assert.equal(nextNumber(full), null);
});

test("invalid grids are refused", () => {
  assert.ok(validGrid(emptyGrid(5), 5));
  assert.ok(!validGrid(inOrder(6), 5));
  assert.ok(!validGrid([1, 1, ...Array(23).fill(0)], 5));
  assert.ok(!validGrid([26, ...Array(24).fill(0)], 5));
  assert.ok(!validGrid(["1", ...Array(24).fill(0)], 5));
  assert.ok(!validGrid(null, 5));
});

test("lines are rows, columns and two diagonals; one number can complete several", () => {
  assert.equal(linesOf(5).length, 12);
  assert.equal(linesOf(8).length, 18);
  const grid = inOrder(5);
  assert.deepEqual(fullLines(5, grid, new Set([1, 7, 13, 19, 25])), [10]);
  assert.deepEqual(fullLines(5, grid, new Set([5, 9, 13, 17, 21])), [11]);
  let g = newGame(5, [grid, grid], 0);
  for (const n of [11, 12, 14, 15, 3, 8, 18, 23]) g = round(g, n);
  assert.equal(lettersCut(g, 0), 0);
  g = round(g, 13);
  assert.equal(lettersCut(g, 0), 2, "the middle finishes a row and a column");
});

test("only the player whose turn it is calls, and only numbers not called yet", () => {
  const g = newGame(5, [inOrder(5), inOrder(5)], 1);
  assert.equal(call(g, 0, 4), null);
  assert.equal(call(g, 1, 0), null);
  assert.equal(call(g, 1, 26), null);
  const s = call(g, 1, 4)!;
  assert.deepEqual(g.called, [], "no mutation");
  assert.equal(call(s, 1, 5), null, "one call a turn");
  const next = strike(s, 0, 4)!;
  assert.equal(next.turn, 0);
  assert.equal(call(next, 0, 4), null);
});

test("a called number is struck by each player, and the turn waits for everyone", () => {
  let g = newGame(6, [1, 2, 3].map(() => inOrder(6)), 0);
  g = call(g, 0, 9)!;
  assert.ok(struckBy(g, 0).has(9));
  assert.ok(!struckBy(g, 1).has(9));
  assert.equal(strike(g, 1, 8), null, "no other number can be struck");
  g = strike(g, 2, 9)!;
  assert.equal(g.phase, "strike");
  assert.equal(strike(g, 2, 9), null);
  g = strike(g, 1, 9)!;
  assert.equal(g.phase, "call");
  assert.equal(g.turn, 1);
});

test("BINGO needs all letters cut, and the first press wins", () => {
  let g = newGame(5, [inOrder(5), inOrder(5)], 0);
  for (let n = 1; n <= 20; n++) g = round(g, n);
  assert.equal(lettersCut(g, 0), 4);
  assert.equal(bingo(g, 0), null);
  g = call(g, g.turn, 21)!; // finishes the first column and a diagonal
  const caller = g.callers.at(-1)!;
  assert.ok(canBingo(g, caller));
  assert.ok(!canBingo(g, 1 - caller), "the other player hasn't struck it yet");
  g = strike(g, 1 - caller, 21)!;
  assert.ok(canBingo(g, 0) && canBingo(g, 1));
  assert.equal(lettersCut(g, 0), 5, "extra lines have no effect");
  const won = bingo(g, 1 - caller)!;
  assert.equal(won.winner, 1 - caller);
  assert.equal(bingo(won, caller), null);
});

test("removing players: turns skip them, a waiting strike settles, the last one left wins", () => {
  let g = newGame(6, [1, 2, 3].map(() => inOrder(6)), 0);
  assert.equal(removePlayer(g, 0).turn, 1);
  g = strike(call(g, 0, 9)!, 1, 9)!;
  g = removePlayer(g, 2);
  assert.equal(g.phase, "call");
  assert.equal(g.turn, 1);
  g = round(g, 10);
  assert.equal(g.turn, 0, "seat 2 is skipped");
  g = removePlayer(g, 0);
  assert.equal(g.phase, "over");
  assert.equal(g.winner, 1);
});

test("bot: Medium plays on the line closest to completion, Hard on the most near-complete lines", () => {
  let g = newGame(5, [inOrder(5), randomGrid(5, seeded(3))], 0);
  for (const n of [1, 2, 3, 4]) g = round(g, n);
  for (let i = 0; i < 20; i++) assert.equal(botNumber(g, 0, "Medium", seeded(i)), 5);
  g = newGame(5, [inOrder(5), randomGrid(5, seeded(3))], 0);
  for (const n of [11, 12, 14, 15, 3, 8, 18, 23, 1, 2, 4]) g = round(g, n); // 5 finishes one line, 13 finishes two
  for (let i = 0; i < 20; i++) assert.equal(botNumber(g, 0, "Hard", seeded(i)), 13);
});

/** Plays a whole game between bots; the first to complete presses straight away. */
function simulate(levels: Level[], seed: number): GameState {
  const rng = seeded(seed);
  const { size } = setupFor(levels.length);
  let g = newGame(size, levels.map(() => randomGrid(size, rng)), Math.floor(rng() * levels.length));
  let guard = 0;
  while (g.phase !== "over") {
    if (++guard > 1000) assert.fail("never ends");
    if (g.phase === "call") {
      const n = botNumber(g, g.turn, levels[g.turn], rng);
      assert.ok(n !== null && !g.called.includes(n));
      g = call(g, g.turn, n)!;
    } else {
      const seat = g.struck.findIndex((s, i) => !s && !g.out[i]);
      g = strike(g, seat, g.called.at(-1)!)!;
    }
    assert.equal(new Set(g.called).size, g.called.length);
    if (levels.length > 2 && rng() < 0.01) g = removePlayer(g, Math.floor(rng() * levels.length));
    const done = levels.findIndex((_, i) => canBingo(g, i));
    if (done >= 0) g = bingo(g, done)!;
    assert.ok(!allCalled(g) || g.phase === "over", "someone completes before the numbers run out");
  }
  assert.ok(g.winner !== null && !g.out[g.winner]);
  return g;
}

test("simulated games always end with a winner, and harder bots win more", () => {
  for (let i = 0; i < 200; i++) for (const p of [2, 3, 4, 5]) simulate(Array.from({ length: p }, (_, k) => LEVELS[(i + k) % 3]), i * 10 + p);
  const wins = (a: Level, b: Level) => Array.from({ length: 600 }, (_, i) => (i % 2 ? simulate([a, b], i).winner === 0 : simulate([b, a], i).winner === 1)).filter(Boolean).length / 600;
  const [me, hm, he] = [wins("Medium", "Easy"), wins("Hard", "Medium"), wins("Hard", "Easy")];
  console.log(`# Medium beats Easy ${me.toFixed(2)}, Hard beats Medium ${hm.toFixed(2)}, Hard beats Easy ${he.toFixed(2)}`);
  assert.ok(me > 0.55 && hm > 0.5 && he > 0.6);
});
