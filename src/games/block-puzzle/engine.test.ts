/** Block Puzzle rules. Run with `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { nextRandom } from "../../lib/prng";
import { PIECES, SIZE, checkSaved, deal, fits, fitsSomewhere, fullLines, newGame, place, points, snap, type Game } from "./engine";

const id = (name: string, rows: number, cols: number) => PIECES.findIndex((p) => p.name === name && p.rows === rows && p.cols === cols);
const at = (r: number, c: number) => r * SIZE + c;
const withBoard = (filled: number[], tray: (number | null)[], extra: Partial<Game> = {}): Game =>
  ({ ...newGame(1), board: Array.from({ length: 64 }, (_, i) => (filled.includes(i) ? 1 : 0)), tray, ...extra });
const row = (r: number, from = 0, to = 7) => Array.from({ length: to - from + 1 }, (_, i) => at(r, from + i));
const col = (c: number, from = 0, to = 7) => Array.from({ length: to - from + 1 }, (_, i) => at(from + i, c));
const DOT = id("Single square", 1, 1);

test("the pieces match the spec, each direction once", () => {
  const n = (name: string) => PIECES.filter((p) => p.name === name).map((p) => p.cells.length);
  assert.deepEqual(n("Single square"), [1]);
  for (const k of [2, 3, 4, 5]) assert.deepEqual(n(`Line of ${k}`), [k, k]);
  assert.deepEqual(n("Square"), [4, 9]);
  assert.deepEqual(n("Rectangle"), [6, 6]);
  assert.deepEqual(n("Small L"), [3, 3, 3, 3]);
  assert.deepEqual(n("Large L"), [5, 5, 5, 5]);
  assert.deepEqual(n("T shape"), [4, 4, 4, 4]);
  assert.deepEqual([...n("S shape"), ...n("Z shape")], [4, 4, 4, 4]);
  assert.equal(new Set(PIECES.map((p) => JSON.stringify(p.cells))).size, PIECES.length);
});

test("pieces only go on empty squares inside the board", () => {
  const g = withBoard([at(0, 0)], [id("Line of 2", 1, 2), null, null]);
  assert.equal(place(g, 0, 0, 0), g);
  assert.equal(place(g, 0, 0, 7), g);
  assert.equal(place(g, 0, -1, 3), g);
  assert.equal(place(g, 1, 3, 3), g, "an empty slot");
  assert.equal(place(g, 0, 0, 1).score, 2);
});

test("a row and a column clear together, with the shared square counted once", () => {
  const g = withBoard([...row(3, 1), ...col(0).filter((i) => i !== at(3, 0)), at(6, 6)], [DOT, DOT, DOT]);
  const n = place(g, 0, 3, 0);
  assert.equal(n.last!.lines, 2);
  assert.equal(n.last!.cleared.length, 15);
  assert.deepEqual(n.board.flatMap((v, i) => (v ? [i] : [])), [at(6, 6)]);
  assert.equal(n.score, 1 + 20 + 10);
});

test("scoring: lines, extra lines and clearing on moves in a row", () => {
  assert.equal(points(4, 0, 0), 4);
  assert.equal(points(4, 1, 1), 14);
  assert.equal(points(4, 3, 1), 4 + 30 + 20);
  assert.equal(points(1, 1, 2), 16);
  assert.equal(points(1, 1, 3), 21);
  let g = withBoard([...row(0, 1), ...row(1, 1), ...row(2, 1), at(5, 5)], [DOT, DOT, DOT]);
  g = place(place(g, 0, 0, 0), 1, 1, 0);
  assert.deepEqual([g.score, g.combo], [11 + 16, 2]);
  assert.equal(place(g, 2, 7, 7).combo, 0, "a move that clears nothing ends the run");
});

test("three new pieces come only after all three are placed", () => {
  let g = withBoard([], [DOT, DOT, DOT]);
  g = place(place(g, 1, 0, 0), 0, 2, 2);
  assert.deepEqual(g.tray, [null, null, DOT]);
  g = place(g, 2, 4, 4);
  assert.ok(g.tray.every((p) => p !== null));
});

test("a deal always has a piece that fits", () => {
  // A checkerboard leaves room only for single squares.
  const board = Array.from({ length: 64 }, (_, i) => ((Math.floor(i / 8) + i) % 2));
  for (let s = 0; s < 200; s++) assert.ok(deal(board, s).tray.some((p) => fitsSomewhere(board, PIECES[p])));
});

test("the game ends when nothing left fits", () => {
  const checker = Array.from({ length: 64 }, (_, i) => i).filter((i) => (Math.floor(i / 8) + i) % 2 && i !== at(0, 1));
  const g = withBoard(checker, [DOT, id("Square", 3, 3), null]);
  assert.equal(place(g, 0, 0, 1).over, true);
  assert.equal(place(withBoard(checker, [DOT, DOT, null]), 0, 0, 1).over, false);
});

test("dragging snaps to the nearest place that fits", () => {
  const board = withBoard([at(2, 2)], []).board, dot = PIECES[DOT];
  assert.deepEqual(snap(board, dot, 4.3, 4.4), [4, 4]);
  assert.deepEqual(snap(board, dot, 2.1, 2.4), [2, 3], "the nearest square is taken");
  assert.equal(snap(board, dot, -3, 4), null);
});

test("saved games load only if whole and unfinished", () => {
  const g = newGame(5);
  assert.deepEqual(checkSaved(JSON.parse(JSON.stringify(g))), g);
  for (const bad of [null, {}, { ...g, over: true }, { ...g, board: [1] }, { ...g, tray: [99, 0, 0] }, { ...g, tray: [null, null, null] }]) assert.equal(checkSaved(bad), null);
});

test("300 random games keep to the rules", () => {
  let seed = 77; const rnd = (n: number) => { const [v, s] = nextRandom(seed); seed = s; return Math.floor(v * n); };
  for (let k = 0; k < 300; k++) {
    let g = newGame(k);
    for (let m = 0; !g.over && m < 400; m++) {
      const moves = g.tray.flatMap((p, slot) => (p === null ? [] : g.board.flatMap((_, i) => (fits(g.board, PIECES[p], Math.floor(i / 8), i % 8) ? [[slot, Math.floor(i / 8), i % 8]] : []))));
      assert.ok(moves.length, "a game that isn't over has a move");
      const [slot, r, c] = moves[rnd(moves.length)], before = g.board.filter(Boolean).length, squares = PIECES[g.tray[slot]!].cells.length;
      const n = place(g, slot, r, c);
      assert.equal(fullLines(n.board).length, 0);
      assert.equal(n.board.filter(Boolean).length, before + squares - n.last!.cleared.length);
      assert.equal(n.score, g.score + n.last!.points);
      g = n;
    }
  }
});
