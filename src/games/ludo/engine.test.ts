/** Rules tests for Ludo. Run with `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  COLOURS, YARD, armsFor, botChoice, finishPos, globalSquare, inDanger, isSafe, lastTrack, move, movable, newGame,
  onlyChoice, removePlayer, roll, startSquare, trackLen, type GameState,
} from "./engine";

/** A state with tokens placed by hand. `pos[p]` lists player p's four tokens. */
function place(s: GameState, pos: number[][], turn = 0): GameState {
  return { ...s, turn, players: s.players.map((pl, p) => ({ ...pl, tokens: pos[p] ?? pl.tokens })) };
}
/** Roll `face` and, if a move is due, move `token`. */
function play(s: GameState, face: number, token?: number) {
  const r = roll(s, face);
  if (r.kind !== "move") return r.state;
  return move(r.state, token ?? r.movable[0]).state;
}

test("board sizes match the spec", () => {
  const four = newGame(["red", "blue"]);
  assert.equal(four.board, 4);
  assert.equal(trackLen(4), 52);
  assert.equal(lastTrack(4), 50);
  assert.equal(finishPos(4), 56);
  assert.equal(newGame(["red", "blue", "green", "yellow", "purple"]).board, 6);
  assert.equal(trackLen(6), 78);
  assert.equal(lastTrack(6), 76);
  assert.equal(finishPos(6), 82);
  for (const b of [4, 6] as const) {
    const safe = Array.from({ length: trackLen(b) }, (_, i) => i).filter((i) => isSafe(b, i));
    assert.equal(safe.length, b * 2);
    for (let a = 0; a < b; a++) {
      assert.ok(isSafe(b, startSquare(b, a)));
      assert.ok(isSafe(b, (startSquare(b, a) + 8) % trackLen(b)), "star 8 steps after each start");
      assert.equal((startSquare(b, (a + 1) % b) - startSquare(b, a) + trackLen(b)) % trackLen(b), 13);
    }
  }
});

test("seats: two players sit opposite, others fill clockwise", () => {
  assert.deepEqual(armsFor(2), [0, 2]);
  assert.deepEqual(armsFor(3), [0, 1, 2]);
  assert.deepEqual(armsFor(5), [0, 1, 2, 3, 4]);
  assert.throws(() => armsFor(1));
  assert.throws(() => armsFor(7));
  assert.throws(() => newGame(["red", "red"]));
});

test("the last track square is the one just before the home column", () => {
  for (const b of [4, 6] as const) {
    for (let a = 0; a < b; a++) assert.equal(globalSquare(b, a, lastTrack(b)), a * 13 + 6);
  }
});

test("a 6 is needed to leave the yard, and a 6 rolls again even with no move", () => {
  let s = newGame(["red", "blue"]);
  let r = roll(s, 4);
  assert.equal(r.kind, "no-move");
  assert.equal(r.state.turn, 1);
  s = r.state;
  r = roll(s, 6);
  assert.equal(r.kind, "move");
  assert.deepEqual(r.movable, [0, 1, 2, 3]);
  const m = move(r.state, 2);
  assert.equal(m.state.players[1].tokens[2], 0);
  assert.deepEqual(m.event.path, [0]);
  assert.ok(m.event.again);
  assert.equal(m.state.turn, 1);
  assert.equal(m.state.phase, "roll");
  // No token out and a six: still rolls again.
  const blocked = place(newGame(["red", "blue"]), [[56, 56, 56, 53]]);
  const r6 = roll(blocked, 6);
  assert.equal(r6.kind, "no-move");
  assert.equal(r6.state.turn, 0);
  assert.equal(r6.state.sixes, 1);
});

test("three sixes in a row: the third is not played, earlier moves stay", () => {
  let s = place(newGame(["red", "blue"]), [[0, YARD, YARD, YARD]]);
  s = play(s, 6, 0); // 6
  s = play(s, 6, 0); // 12
  assert.equal(s.players[0].tokens[0], 12);
  const r = roll(s, 6);
  assert.equal(r.kind, "three-sixes");
  assert.equal(r.state.turn, 1);
  assert.equal(r.state.players[0].tokens[0], 12);
  assert.equal(r.state.sixes, 0);
});

test("capturing a single token sends it home and earns a roll", () => {
  // Red (arm 0) at 10 lands on 14 = global 22. Blue (arm 2) starts on 34, so global 22 is blue's 40.
  const s = place(newGame(["red", "blue"]), [[10, YARD, YARD, YARD], [40, YARD, YARD, YARD]]);
  assert.equal(globalSquare(4, 0, 14), globalSquare(4, 2, 40));
  assert.ok(!isSafe(4, 22));
  const r = roll(s, 4);
  const m = move(r.state, 0);
  assert.deepEqual(m.event.captured, [{ player: 1, token: 0, from: 40 }]);
  assert.equal(m.state.players[1].tokens[0], YARD);
  assert.ok(m.event.again);
  assert.equal(m.state.turn, 0);
});

test("no capture on safe squares, on pairs, or when passing over", () => {
  const base = newGame(["red", "blue"]);
  // Blue at red's star (red pos 8 = global 16, which is safe).
  assert.ok(isSafe(4, globalSquare(4, 0, 8)));
  const blueAtStar = (globalSquare(4, 0, 8) - startSquare(4, 2) + 52) % 52;
  let m = move(roll(place(base, [[5, YARD, YARD, YARD], [blueAtStar, YARD, YARD, YARD]]), 3).state, 0);
  assert.deepEqual(m.event.captured, []);
  assert.equal(m.state.players[1].tokens[0], blueAtStar);
  // Two blue tokens hold a square.
  m = move(roll(place(base, [[10, YARD, YARD, YARD], [40, 40, YARD, YARD]]), 4).state, 0);
  assert.deepEqual(m.event.captured, []);
  // Passing over does nothing.
  m = move(roll(place(base, [[10, YARD, YARD, YARD], [40, YARD, YARD, YARD]]), 5).state, 0);
  assert.deepEqual(m.event.captured, []);
  assert.equal(m.state.players[1].tokens[0], 40);
  assert.equal(m.state.turn, 1);
});

test("own tokens share squares and home columns are untouchable", () => {
  const s = place(newGame(["red", "blue"]), [[10, 12, YARD, YARD], [YARD, YARD, YARD, YARD]]);
  const m = move(roll(s, 2).state, 0);
  assert.equal(m.state.players[0].tokens[0], 12);
  assert.equal(m.state.players[0].tokens[1], 12);
  assert.ok(!inDanger(m.state, 0, 0), "a pair is not in danger");
});

test("exact roll to the centre; reaching it rolls again", () => {
  const s = place(newGame(["red", "blue"]), [[53, YARD, YARD, YARD]]);
  assert.deepEqual(movable(s, 0, 4), []);
  assert.deepEqual(movable(s, 0, 3), [0]);
  const m = move(roll(s, 3).state, 0);
  assert.ok(m.event.home);
  assert.ok(m.event.again);
  assert.equal(m.state.turn, 0);
  assert.equal(roll(s, 5).state.turn, 1, "too big: turn passes");
});

test("ranking: finishers in order, the last one left is placed last", () => {
  let s = place(newGame(["red", "blue", "green"]), [[56, 56, 56, 55], [56, 56, 56, 55], [YARD, YARD, YARD, YARD]]);
  s = play(s, 1, 3);
  assert.deepEqual(s.finished, [0]);
  assert.equal(s.turn, 1, "a finished player does not roll again");
  assert.equal(s.phase, "roll");
  s = play(s, 1, 3);
  assert.equal(s.phase, "over");
  assert.deepEqual(s.finished, [0, 1, 2]);
  assert.throws(() => roll(s, 3));
});

test("finished and removed players are skipped", () => {
  let s = place(newGame(["red", "blue", "green", "yellow"]), [[56, 56, 56, 56]], 3);
  s = { ...s, finished: [0] };
  s = roll(s, 2).state;
  assert.equal(s.turn, 1);
  s = removePlayer(s, 2);
  assert.ok(s.players[2].out);
  s = roll(s, 2).state;
  assert.equal(s.turn, 3);
  s = removePlayer(s, 1);
  assert.equal(s.phase, "over", "one racer left");
  assert.deepEqual(s.finished, [0, 3]);
});

test("removing the player whose turn it is passes the turn; their tokens leave", () => {
  let s = place(newGame(["red", "blue", "green"]), [[5, 9, YARD, YARD]]);
  s = removePlayer(s, 0);
  assert.equal(s.turn, 1);
  assert.deepEqual(s.players[0].tokens, [YARD, YARD, YARD, YARD]);
  // A removed player's tokens cannot be captured or block.
  const m = move(roll(s, 6).state, 0);
  assert.deepEqual(m.event.captured, []);
});

test("danger: alone on a normal square with an opponent 1-6 behind that can reach", () => {
  // Red at 14 (global 22); blue at 38 (global 20): 2 behind.
  let s = place(newGame(["red", "blue"]), [[14, YARD, YARD, YARD], [38, YARD, YARD, YARD]]);
  assert.ok(inDanger(s, 0, 0));
  // Blue 7 behind: fine.
  s = place(s, [[14, YARD, YARD, YARD], [33, YARD, YARD, YARD]]);
  assert.ok(!inDanger(s, 0, 0));
  // On a safe square: fine.
  s = place(s, [[13, YARD, YARD, YARD], [37, YARD, YARD, YARD]]);
  assert.ok(!inDanger(s, 0, 0));
  // Blue would turn into its home column first.
  s = place(s, [[25, YARD, YARD, YARD], [49, YARD, YARD, YARD]]);
  assert.equal(globalSquare(4, 0, 25), 33);
  assert.equal(globalSquare(4, 2, 49), 31); // 2 behind, but 49 + 2 > 50
  assert.ok(!inDanger(s, 0, 0));
});

test("bot priorities", () => {
  const base = newGame(["red", "blue"]);
  const choose = (pos: number[][], face: number) => botChoice(roll(place(base, pos), face).state);
  // 1. Reach the centre beats a capture.
  assert.equal(choose([[53, 11, YARD, YARD], [40, YARD, YARD, YARD]], 3), 0);
  // 2. Capture.
  assert.equal(choose([[20, 10, YARD, YARD], [40, YARD, YARD, YARD]], 4), 1);
  // 3. Escape danger: blue is 2 behind red's token 0; a 5 takes it 7 clear.
  assert.equal(choose([[14, 30, YARD, YARD], [38, YARD, YARD, YARD]], 5), 0);
  // 4. Into the home column beats leaving the yard.
  assert.equal(choose([[48, YARD, YARD, YARD]], 6), 0);
  // 5. Leave the yard with a 6 beats a plain move.
  assert.equal(choose([[20, YARD, YARD, YARD]], 6), 1);
  // 6. A safe square.
  assert.equal(choose([[5, 20, YARD, YARD]], 3), 0); // 5+3 = 8, the star
  // 8. Otherwise the front token.
  assert.equal(choose([[2, 20, YARD, YARD]], 2), 1);
});

test("onlyChoice when all movable tokens sit together", () => {
  const s = roll(place(newGame(["red", "blue"]), [[YARD, YARD, YARD, YARD]]), 6).state;
  assert.equal(onlyChoice(s), 0);
  const t = roll(place(newGame(["red", "blue"]), [[3, YARD, YARD, YARD]]), 6).state;
  assert.equal(onlyChoice(t), null);
});

test("illegal input is rejected and states are not mutated", () => {
  const s = newGame(["red", "blue"]);
  const frozen = JSON.stringify(s);
  assert.throws(() => roll(s, 0));
  assert.throws(() => roll(s, 7));
  assert.throws(() => move(s, 0));
  const r = roll(s, 6);
  assert.throws(() => move(r.state, 9));
  move(r.state, 1);
  assert.equal(JSON.stringify(s), frozen);
});

/** Small seeded generator so the simulation is repeatable. */
function rng(seed: number) {
  return () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x80000000; };
}

test("simulation: bots finish games for 2-6 players with invariants intact", () => {
  for (let n = 2; n <= 6; n++) {
    for (let g = 0; g < 40; g++) {
      const r = rng(n * 1000 + g);
      let s = newGame(COLOURS.slice(0, n) as unknown as (typeof COLOURS)[number][]);
      let steps = 0;
      while (s.phase !== "over") {
        if (++steps > 20000) assert.fail("game did not end");
        const face = 1 + Math.floor(r() * 6);
        const out = roll(s, face);
        s = out.state;
        if (out.kind === "move") s = move(s, botChoice(s)).state;
        // A random removal now and then, as online play can do.
        if (r() < 0.0005 && s.phase !== "over") s = removePlayer(s, Math.floor(r() * n));
        const fin = finishPos(s.board);
        for (const pl of s.players) {
          for (const t of pl.tokens) assert.ok(t >= YARD && t <= fin);
          if (pl.out) assert.ok(pl.tokens.every((t) => t === YARD));
        }
        // Two colours never both have a lone token on the same normal square after a move... unless both were already there.
        if (s.phase !== "over") assert.ok(!s.players[s.turn].out && !s.finished.includes(s.turn));
      }
      assert.equal(new Set(s.finished).size, s.finished.length);
      assert.equal(s.finished.length + s.players.filter((pl, i) => pl.out && !s.finished.includes(i)).length, n);
    }
  }
});

test("bot levels: Easy is random, Medium follows the spec, Hard weighs danger", () => {
  const base = newGame(["red", "blue"]);
  // Medium and Hard both take the capture.
  const cap = roll(place(base, [[20, 10, YARD, YARD], [40, YARD, YARD, YARD]]), 4).state;
  assert.equal(botChoice(cap, "Medium"), 1);
  assert.equal(botChoice(cap, "Hard"), 1);
  // Easy below 0.7 picks by r; above it plays like Medium.
  const easy = roll(place(base, [[2, 20, 30, YARD]]), 2).state;
  assert.equal(botChoice(easy, "Easy", 0), 0);
  assert.equal(botChoice(easy, "Easy", 0.69), 2);
  assert.equal(botChoice(easy, "Easy", 0.9), botChoice(easy, "Medium"));
  // Hard takes a token home over a plain move.
  assert.equal(botChoice(roll(place(base, [[53, 10, YARD, YARD]]), 3).state, "Hard"), 0);
});

/** Plays one 2-player game between two levels; returns the winner's index. */
function duel(levels: ("Easy" | "Medium" | "Hard")[], seed: number) {
  const r = rng(seed);
  let s = newGame(["red", "blue"]);
  s = { ...s, turn: seed % 2 };
  while (s.phase !== "over") {
    const out = roll(s, 1 + Math.floor(r() * 6));
    s = out.state;
    if (out.kind === "move") s = move(s, botChoice(s, levels[s.turn], r())).state;
  }
  return s.finished[0];
}

test("Hard beats Medium, and Medium beats Easy, over many games", () => {
  const rate = (a: "Easy" | "Medium" | "Hard", b: "Easy" | "Medium" | "Hard") => {
    let wins = 0;
    const games = 2000;
    for (let g = 0; g < games; g++) if (duel([a, b], 9000 + g) === 0) wins++;
    return wins / games;
  };
  const hm = rate("Hard", "Medium");
  const me = rate("Medium", "Easy");
  console.log(`Hard vs Medium ${hm}, Medium vs Easy ${me}`);
  assert.ok(hm > 0.52, `Hard won ${hm}`); // Ludo is mostly luck: a few points is a real edge
  assert.ok(me > 0.55, `Medium won ${me}`);
});
