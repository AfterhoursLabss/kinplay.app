/** Sudoku rules, puzzle bank and grading. Run with `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVELS } from "../../lib/levels";
import { checkSaved, cellsLeft, erase, hint, hintCell, isWrong, newPuzzle, numberLeft, place, retry, shufflePuzzle, toggleNote, turnsAway, undo, type Sudoku } from "./engine";
import { PUZZLES } from "./puzzles";
import { PEERS, TIER, grade, solve } from "./solver";

/** Counts solutions by plain trial and error, written separately from the game's solver. Stops at 2. */
function countSolutions(g: number[]): number {
  let best = -1, opts: number[] = [];
  for (let i = 0; i < 81; i++) if (!g[i]) {
    const o = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !PEERS[i].some((p) => g[p] === d));
    if (best < 0 || o.length < opts.length) { best = i; opts = o; }
  }
  if (best < 0) return 1;
  let n = 0;
  for (const d of opts) { g[best] = d; n += countSolutions(g); g[best] = 0; if (n > 1) break; }
  return n;
}
const legal = (v: number[]) => v.every((d, i) => d >= 1 && d <= 9 && !PEERS[i].some((p) => v[p] === d));
const wrongFor = (s: Sudoku, i: number) => (s.solution[i] % 9) + 1;
const firstEmpty = (s: Sudoku) => s.values.indexOf(0);

for (const level of LEVELS) test(`${level}: every stored puzzle has one solution and needs exactly this level`, () => {
  assert.equal(new Set(PUZZLES[level]).size, 60);
  for (const p of PUZZLES[level]) {
    const g = [...p].map(Number);
    assert.equal(countSolutions([...g]), 1);
    assert.equal(grade(g), level);
    if (level !== "Easy") assert.equal(solve(g, (TIER[level] - 1) as 1 | 2).solved, false);
    assert.ok(legal(solve(g).values));
  }
});

test("shuffling a puzzle keeps its level and its single solution", () => {
  for (let k = 0; k < 45; k++) {
    const level = LEVELS[k % 3], g = shufflePuzzle(PUZZLES[level][k], k * 977 + 1);
    assert.equal(grade(g), level);
    assert.equal(countSolutions([...g]), 1);
  }
  assert.notDeepEqual(newPuzzle("Easy", 1).givens, newPuzzle("Easy", 2).givens);
});

test("starting numbers are fixed; the right numbers solve it", () => {
  let s = newPuzzle("Medium", 9);
  const given = s.givens.findIndex(Boolean);
  assert.equal(place(s, given, wrongFor(s, given)), s);
  assert.equal(erase(s, given), s);
  for (let i = 0; i < 81; i++) s = place(s, i, s.solution[i]);
  assert.equal(s.phase, "solved");
  assert.equal(s.mistakes, 0);
  assert.ok(legal(s.values));
  assert.equal(numberLeft(s, 5), 0);
});

test("Easy never keeps a wrong number and has no mistakes", () => {
  let s = newPuzzle("Easy", 3);
  const i = firstEmpty(s), bad = wrongFor(s, i);
  s = toggleNote(s, i, 1);
  assert.ok(turnsAway(s, i, bad));
  for (let k = 0; k < 9; k++) assert.equal(place(s, i, bad), s, "nothing changes, notes included");
  assert.ok(!turnsAway(s, i, s.solution[i]) && !turnsAway(s, s.givens.findIndex(Boolean), bad));
  s = place(s, i, s.solution[i]);
  assert.equal(place(s, i, bad), s, "a right number is not replaced by a wrong one");
  for (let k = 0; k < 81; k++) s = place(s, k, s.solution[k]);
  assert.deepEqual([s.phase, s.mistakes], ["solved", 0]);
});

test("Medium ends at the 5th mistake", () => {
  let s = newPuzzle("Medium", 3);
  const empty = s.values.flatMap((v, i) => (v ? [] : [i]));
  for (let k = 0; k < 5; k++) {
    assert.equal(s.phase, "play");
    assert.ok(!turnsAway(s, empty[k], wrongFor(s, empty[k])));
    s = place(s, empty[k], wrongFor(s, empty[k]));
  }
  assert.deepEqual([s.mistakes, s.phase], [5, "over"]);
});

test("Hard ends at the third mistake; undo and erase give none back", () => {
  let s = newPuzzle("Hard", 3);
  const i = firstEmpty(s), bad = wrongFor(s, i);
  s = place(s, i, bad);
  assert.ok(isWrong(s, i));
  assert.equal(place(s, i, bad), s, "the same number again is not a new mistake");
  s = undo(s);
  assert.deepEqual([s.values[i], s.mistakes, s.phase], [0, 1, "play"]);
  s = erase(place(s, i, bad), i);
  assert.equal(s.mistakes, 2);
  s = place(s, i, bad);
  assert.equal(s.phase, "over");
  assert.equal(place(s, i, s.solution[i]), s);
  assert.equal(undo(s), s);
  const again = retry(s);
  assert.deepEqual([again.givens, again.values, again.mistakes, again.phase], [s.givens, s.givens, 0, "play"]);
});

test("notes toggle, never count as mistakes, and tidy up after a right number", () => {
  let s = newPuzzle("Hard", 4);
  const i = firstEmpty(s), d = s.solution[i], p = PEERS[i].find((x) => !s.values[x])!;
  for (let n = 1; n <= 9; n++) s = toggleNote(s, p, n);
  assert.equal(s.notes[p], 511);
  assert.equal(s.mistakes, 0);
  s = place(s, i, d);
  assert.equal(s.notes[p] & (1 << (d - 1)), 0);
  assert.equal(toggleNote(s, i, 1), s, "a filled cell takes no notes");
  s = undo(s);
  assert.deepEqual([s.values[i], s.notes[p]], [0, 511], "one undo brings back the number and the notes");
  assert.equal(erase(s, p).notes[p], 0);
});

test("hints: the selected empty cell, else another; three per puzzle and undo gives none back", () => {
  let s = newPuzzle("Hard", 8);
  const i = firstEmpty(s);
  s = hint(s, i);
  assert.equal(s.values[i], s.solution[i]);
  s = undo(s);
  assert.deepEqual([s.values[i], s.hints], [0, 1]);
  const given = s.givens.findIndex(Boolean), other = hintCell(s, given)!;
  assert.equal(s.values[other], 0);
  s = hint(hint(s, null), given);
  assert.equal(s.hints, 3);
  assert.equal(hint(s, null), s);
});

test("a saved puzzle loads; a damaged or finished one does not", () => {
  const s = place(newPuzzle("Easy", 5), firstEmpty(newPuzzle("Easy", 5)), 1);
  if (s.phase === "play") assert.deepEqual(checkSaved(JSON.parse(JSON.stringify(s))), s);
  for (const bad of [null, 3, {}, { ...s, values: [1] }, { ...s, phase: "over" }, { ...s, level: "Extreme" }]) assert.equal(checkSaved(bad), null);
  assert.ok(cellsLeft(s) > 0);
  // Saved before Easy stopped keeping wrong numbers.
  const e = newPuzzle("Easy", 6), i = firstEmpty(e), old = { ...e, mistakes: 1, values: e.values.map((v, k) => (k === i ? wrongFor(e, i) : v)), history: [[{ i, value: 0, notes: 0 }]] };
  assert.deepEqual(checkSaved(old), e);
});
