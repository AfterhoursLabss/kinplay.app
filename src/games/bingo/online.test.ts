/** Online Bingo rules: arranging, timers, who presses first, away players and Play again. Run with `npm test`. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { nextRandom } from "../../lib/prng";
import type { Ctx, Seat } from "../../lib/online/types";
import { emptyGrid, isFull, removePlayer } from "./engine";
import { AGAIN_MS, AWAY_BINGO_MS, AWAY_TURNS, CALL_MS, FIRST_MS, STRIKE_MS, bingoOnline as G, type BingoOnline } from "./online";

const seats: Seat[] = ["a", "b", "c"].map((uid) => ({ uid, name: uid }));
let seed = 1;
const rng = () => { const [v, s] = nextRandom(seed); seed = s; return v; };
const ctx = (now: number, away: number[] = []): Ctx => ({ now, rng, away: new Set(away) });
const inOrder = (size: number) => Array.from({ length: size * size }, (_, i) => i + 1);

/** Runs the next timer the way the host does. */
function tick(s: BingoOnline, now: number, away: number[] = []): [BingoOnline, number] {
  const t = G.timers(s, ctx(now, away)).sort((a, b) => a.at - b.at)[0];
  assert.ok(t, "something is scheduled");
  const at = Math.max(now, t.at);
  return [t.fire(s, ctx(at, away)) ?? s, at];
}
/** A game in play with everyone holding the same grid, so everybody completes together. */
function playing(n = 3): [BingoOnline, number] {
  let s = G.start(seats.slice(0, n), { players: n }, ctx(0));
  for (let i = 0; i < n; i++) s = G.move(s, i, { t: "ready", grid: inOrder(s.size) }, ctx(1000))!;
  assert.equal(s.phase, "first");
  assert.equal(G.move(s, s.game!.turn, { t: "call", n: 1 }, ctx(1001)), null, "no call while showing who starts");
  const [p, now] = tick(s, 1000);
  assert.equal(now, 1000 + FIRST_MS);
  assert.equal(p.deadline, now + CALL_MS);
  return [p, now];
}
function round(s: BingoOnline, n: number, now: number, skip: number[] = []): BingoOnline {
  let x = G.move(s, s.game!.turn, { t: "call", n }, ctx(now, skip))!;
  x.out.forEach((o, i) => { if (!o) x = G.move(x, i, { t: "strike", n }, ctx(now, skip)) ?? x; });
  return x;
}
/** Everyone has cut every letter. */
function complete(n = 2): [BingoOnline, number] {
  const [start, now] = playing(n);
  let s = start;
  for (let k = 1; k <= s.size * s.size - s.size + 1; k++) s = round(s, k, now);
  return [s, now];
}

test("the game starts once every grid is in; a full grid is needed before the time is up", () => {
  let s = G.start(seats, { players: 3 }, ctx(0));
  assert.equal(s.size, 6);
  assert.equal(s.deadline, 90_000);
  assert.equal(G.move(s, 0, { t: "ready", grid: emptyGrid(6) }, ctx(10)), null);
  assert.equal(G.move(s, 0, { t: "ready", grid: inOrder(5) }, ctx(10)), null);
  s = G.move(s, 0, { t: "ready", grid: inOrder(6) }, ctx(10))!;
  assert.equal(G.move(s, 0, { t: "ready", grid: inOrder(6) }, ctx(10)), null, "a ready grid can't change");
  s = G.move(s, 1, { t: "ready", grid: [36, ...Array(35).fill(0)] }, ctx(90_000))!;
  assert.equal(s.grids[1]![0], 36);
  assert.ok(isFull(s.grids[1]!), "gaps are filled when the time is up");
  const [b] = tick(s, 90_000, [2]);
  assert.equal(b.phase, "first");
  assert.ok(isFull(b.game!.grids[2]), "a missing grid is random");
});

test("nobody else's grid or progress is ever published", () => {
  const [s] = complete(2);
  const v = JSON.stringify(G.view(s));
  assert.ok(!v.includes("grid"));
  assert.equal(G.view(s).cut, null);
  assert.deepEqual(G.secret!(s, 1).grid, inOrder(5));
});

test("timers call and strike for people who run out of time, without removing them", () => {
  const [s, t0] = playing();
  const [c, t1] = tick(s, t0);
  assert.equal(t1, t0 + CALL_MS);
  assert.equal(c.game!.called.length, 1);
  assert.equal(c.game!.phase, "strike");
  const [d, t2] = tick(c, t1);
  assert.equal(t2, t1 + STRIKE_MS);
  assert.equal(d.game!.phase, "call");
  assert.deepEqual(d.awayTurns, [0, 0, 0]);
});

test("someone striking doesn't restart the strike clock", () => {
  const [s, t] = playing();
  const c = G.move(s, s.game!.turn, { t: "call", n: 5 }, ctx(t))!;
  const d = G.move(c, (s.game!.turn + 1) % 3, { t: "strike", n: 5 }, ctx(t + 4000))!;
  assert.equal(d.deadline, t + STRIKE_MS);
});

test("BINGO: the earlier press wins even if it arrives second; an exact tie follows turn order", () => {
  const [s, t] = complete();
  assert.equal(G.move(playing(2)[0], 0, { t: "bingo", at: 0 }, ctx(5000)), null, "needs every letter");
  const race = (at0: number, at1: number) => {
    let x = G.move(s, 0, { t: "bingo", at: t + at0 }, ctx(t + 100))!;
    x = G.move(x, 1, { t: "bingo", at: t + at1 }, ctx(t + 300))!;
    return tick(x, t + 300)[0];
  };
  assert.equal(race(100, 50).game!.winner, 1);
  assert.equal(race(50, 100).game!.winner, 0);
  assert.equal(race(60, 60).game!.winner, 0);
  assert.equal(race(60, 60).phase, "over");
  const cheat = G.move(s, 1, { t: "bingo", at: 0 }, ctx(t + 5000))!;
  assert.equal(cheat.presses[0].at, t + 3500, "a wrong clock can't claim an old press");
});

test("a disconnected player who has completed wins after 10 seconds, unless they return or someone presses", () => {
  const [s, t] = complete();
  let [w, now] = tick(s, t, [1]);
  assert.equal(w.awayBingo[1], t);
  const back = tick(w, now + 100)[0];
  assert.equal(back.awayBingo[1], null, "back in time");
  const pressed = tick(G.move(w, 0, { t: "bingo", at: now + 9000 }, ctx(now + 9000, [1]))!, now + 9000, [1])[0];
  assert.equal(pressed.game!.winner, 0);
  while (w.phase !== "over") [w, now] = tick(w, now, [1]);
  assert.equal(w.game!.winner, 1);
  assert.equal(now, t + AWAY_BINGO_MS);
});

test("an away player is removed after 5 of their turns; coming back restarts the count", () => {
  let [s, now] = playing();
  const away = 1;
  let wasBack = false;
  let turns = 0;
  for (let guard = 0; !s.out[away]; guard++) {
    assert.ok(guard < 500, "never removed");
    const before = s.awayTurns[away];
    [s, now] = tick(s, now, [away]);
    if (s.awayTurns[away] > before) turns++;
    if (s.awayTurns[away] === 2 && !wasBack) {
      s = tick(s, now)[0];
      assert.equal(s.awayTurns[away], 0);
      wasBack = true;
      turns = 0;
    }
  }
  assert.equal(turns, AWAY_TURNS);
  assert.equal(s.phase, "play");
  assert.notEqual(s.game!.turn, away);
  assert.equal(G.move(s, away, { t: "strike", n: 1 }, ctx(now)), null);
});

test("with two players, the one left wins when the other is removed", () => {
  let [s, now] = playing(2);
  for (let guard = 0; s.phase !== "over" && guard < 200; guard++) [s, now] = tick(s, now, [0]);
  assert.equal(s.game!.winner, 1);
});

test("Play again: at least two people, on the grid size for the new count", () => {
  const [s, t] = playing();
  let o: BingoOnline = { ...s, phase: "over", deadline: null, game: { ...removePlayer(s.game!, 0), phase: "over", winner: 1 } };
  assert.equal(G.timers(o, ctx(t)).length, 0);
  o = G.move(o, 0, { t: "again", on: true }, ctx(t))!;
  assert.equal(G.timers(o, ctx(t)).length, 0, "one isn't enough");
  o = G.move(o, 2, { t: "again", on: true }, ctx(t))!;
  const [w] = tick(o, t);
  assert.equal(w.againAt, t + AGAIN_MS, "waits for the third");
  const [n, at] = tick(w, t);
  assert.equal(at, t + AGAIN_MS);
  assert.deepEqual([n.phase, n.size, n.round], ["arrange", 5, 2]);
  assert.deepEqual(n.out, [false, true, false]);
  assert.equal(tick(o, t, [1])[0].phase, "arrange", "starts at once when everyone connected has chosen");
  const all = G.move(o, 1, { t: "again", on: true }, ctx(t))!;
  assert.equal(tick(all, t)[0].size, 6);
});

test("random games with drop-offs always finish", () => {
  for (let i = 0; i < 60; i++) {
    const n = 2 + (i % 2);
    let s = G.start(seats.slice(0, n), { players: n }, ctx(0));
    let now = 0;
    let away: number[] = [];
    for (let guard = 0; s.phase !== "over"; guard++) {
      assert.ok(guard < 3000, "never ends");
      if (rng() < 0.05) away = seats.slice(0, n).flatMap((_, k) => (rng() < 0.3 ? [k] : []));
      if (s.phase === "play") {
        const k = Math.floor(rng() * n);
        const m = G.move(s, k, { t: "bingo", at: now }, ctx(now, away));
        if (m && !away.includes(k) && rng() < 0.3) s = m;
      }
      if (!G.timers(s, ctx(now, away)).length) { away = [0]; continue; } // every number called and nobody pressed yet
      [s, now] = tick(s, now, away);
    }
    assert.ok(s.game!.winner !== null && !s.out[s.game!.winner!]);
  }
});
