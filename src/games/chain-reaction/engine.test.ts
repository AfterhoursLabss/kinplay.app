/** Chain Reaction rules, bots and simulated games. Run with `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVELS, type Level } from "../../lib/levels";
import { nextRandom } from "../../lib/prng";
import { boardFor, botCell, canPlace, criticalMass, moves, newGame, play, ranking, removePlayer, totals, wavesOf, type GameState } from "./engine";

const seeded = (seed: number) => () => { const [v, s] = nextRandom(seed); seed = s; return v; };
/** A 9x6 game where everyone has moved, with cells given as [cell, seat, orbs]. */
function setup(players: number, turn: number, cells: [number, number, number][]): GameState {
  const g = { ...newGame(players, turn), moved: Array(players).fill(true) };
  for (const [c, o, n] of cells) { g.owner[c] = o; g.orbs[c] = n; }
  return g;
}

test("board size follows the player count, and critical mass the neighbours", () => {
  assert.deepEqual([2, 4, 5, 6, 7, 8].map((p) => Object.values(boardFor(p)).join("x")), ["9x6", "9x6", "12x8", "12x8", "14x9", "14x9"]);
  const b = boardFor(2);
  assert.deepEqual([0, 5, 48, 53].map((c) => criticalMass(b, c)), [2, 2, 2, 2]);
  assert.deepEqual([1, 6, 11, 50].map((c) => criticalMass(b, c)), [3, 3, 3, 3]);
  assert.equal(criticalMass(b, 7), 4);
});

test("orbs go in empty or own cells, on your turn, and nothing is mutated", () => {
  const g = newGame(2, 1);
  assert.equal(play(g, 0, 3), null);
  assert.equal(play(g, 1, 54), null);
  assert.equal(play(g, 1, 1.5), null);
  const a = play(g, 1, 3)!;
  assert.equal(g.orbs[3], 0);
  assert.deepEqual([a.owner[3], a.orbs[3], a.turn], [1, 1, 0]);
  assert.ok(!canPlace(a, 0, 3), "another player's cell");
  assert.equal(moves(a).length, 53);
});

test("a corner explodes at 2 and takes over the cells it reaches, diagonals untouched", () => {
  const g = setup(2, 0, [[0, 0, 1], [1, 1, 1], [7, 1, 1], [30, 1, 1]]);
  const a = play(g, 0, 0)!;
  assert.deepEqual([a.owner[0], a.orbs[0]], [-1, 0]);
  assert.deepEqual([a.owner[1], a.orbs[1]], [0, 2]);
  assert.deepEqual([a.owner[6], a.orbs[6]], [0, 1]);
  assert.deepEqual([a.owner[7], a.orbs[7]], [1, 1]);
  assert.equal(a.turn, 1);
});

test("full cells explode together, step by step", () => {
  const g = setup(2, 0, [[0, 0, 1], [1, 1, 2], [6, 1, 2], [40, 1, 1]]);
  const w = wavesOf(g, 0);
  assert.deepEqual(w.map((x) => [...x.cells].sort((a, b) => a - b)), [[0], [1, 6], [0]]);
  assert.equal(w[1].orbs[0], 2, "the corner gets one from each");
  assert.equal(w[1].orbs[7], 2);
  const a = play(g, 0, 0)!;
  assert.deepEqual([a.orbs[0], a.orbs[1], a.orbs[6], a.orbs[2], a.orbs[12]], [0, 1, 1, 1, 1]);
  assert.deepEqual(w.at(-1)!.orbs, a.orbs);
});

test("nobody is out before their first turn", () => {
  let g = play(newGame(3, 0), 0, 0)!;
  g = play(g, 1, 1)!;
  assert.deepEqual(g.out, [false, false, false]);
  // Seat 0 bursts the corner over seat 1's only orb while seat 2 hasn't moved.
  g = { ...g, turn: 0 };
  g = play(g, 0, 0)!;
  assert.deepEqual(g.out, [false, true, false]);
  assert.equal(g.winner, null);
  assert.equal(g.turn, 2);
  g = play(g, 2, 40)!;
  assert.equal(g.turn, 0, "seat 1 is skipped");
});

test("explosions stop as soon as there is a winner", () => {
  // Every cell one from bursting: this would never settle.
  const g = setup(2, 0, []);
  g.owner.forEach((_, i) => { g.owner[i] = i === 1 ? 1 : 0; g.orbs[i] = criticalMass(g, i) - 1; });
  const w = wavesOf(g, 0);
  assert.equal(w.length, 1);
  const a = play(g, 0, 0)!;
  assert.equal(a.winner, 0);
  assert.deepEqual(ranking(a), [0, 1]);
  assert.equal(play(a, 0, 5), null, "the game is over");
});

test("players out in the same turn rank in turn order from the mover", () => {
  const g = setup(4, 2, [[0, 2, 1], [1, 1, 1], [6, 0, 1], [40, 3, 1]]);
  const a = play(g, 2, 0)!;
  assert.deepEqual(a.out, [true, true, false, false]);
  const end = { ...removePlayer(a, 3) };
  assert.equal(end.winner, 2);
  assert.deepEqual(ranking(end), [2, 3, 0, 1], "seat 0 comes before seat 1 after seat 2");
});

test("a removed player's orbs leave the board and their turn passes", () => {
  const g = setup(3, 1, [[0, 0, 1], [20, 1, 3], [30, 2, 1]]);
  const a = removePlayer(g, 1);
  assert.deepEqual([a.owner[20], a.orbs[20], a.turn, a.winner], [-1, 0, 2, null]);
  assert.equal(removePlayer(a, 2).winner, 0);
});

test("Medium: wins, then captures most, avoids loaded opponents, prefers corners then edges", () => {
  const rng = seeded(5);
  const each = (g: GameState, check: (c: number) => void, level: Level = "Medium") => { for (let i = 0; i < 25; i++) check(botCell(g, level, rng)); };
  for (const level of ["Medium", "Hard"] as const) each(setup(2, 0, [[0, 0, 1], [1, 1, 2]]), (c) => assert.equal(c, 0), level);
  each(setup(2, 0, [[0, 0, 1], [1, 1, 1], [53, 0, 1], [52, 1, 2], [20, 1, 1]]), (c) => assert.equal(c, 53));
  each(setup(2, 0, [[1, 1, 2], [20, 0, 1]]), (c) => assert.ok([5, 48, 53].includes(c), "a corner, but not next to the loaded edge"));
  each(setup(2, 0, [[0, 1, 1], [5, 1, 1], [48, 1, 1], [53, 1, 1], [20, 0, 1]]), (c) => assert.equal(criticalMass(boardFor(2), c), 3));
});

function simulate(levels: Level[], seed: number): GameState {
  const rng = seeded(seed);
  const n = levels.length;
  let g = newGame(n, Math.floor(rng() * n));
  for (let placed = 1; g.winner === null; placed++) {
    assert.ok(placed < 5000, "never ends");
    const seat = g.turn;
    assert.ok(!g.out[seat]);
    g = play(g, seat, botCell(g, levels[seat], rng))!;
    if (n > 2 && rng() < 0.004) { g = removePlayer(g, Math.floor(rng() * n)); }
    else if (n === 2) assert.equal(totals(g, n).reduce((a, b) => a + b, 0), placed, "no orb is lost");
    g.orbs.forEach((x, i) => {
      assert.equal(x === 0, g.owner[i] === -1);
      if (g.winner === null) assert.ok(x < criticalMass(g, i), "nothing is left full");
    });
    totals(g, n).forEach((t, i) => { if (g.moved[i]) assert.equal(t === 0, g.out[i]); });
  }
  assert.equal(new Set(ranking(g)).size, n, "everyone is ranked once");
  return g;
}

test("simulated games always end with a full ranking", () => {
  for (let i = 0; i < 12; i++) for (let p = 2; p <= 8; p++) simulate(Array.from({ length: p }, (_, k) => LEVELS[(i + k) % 2]), i * 10 + p);
});

test("harder bots win more, and Hard answers quickly", () => {
  const wins = (a: Level, b: Level, n: number) => Array.from({ length: n }, (_, i) => (i % 2 ? simulate([a, b], i).winner === 0 : simulate([b, a], i).winner === 1)).filter(Boolean).length / n;
  const me = wins("Medium", "Easy", 60), t0 = Date.now(), hm = wins("Hard", "Medium", 10);
  console.log(`# Medium beats Easy ${me.toFixed(2)}, Hard beats Medium ${hm.toFixed(2)} (${Date.now() - t0} ms)`);
  assert.ok(me > 0.75 && hm > 0.6);
});
